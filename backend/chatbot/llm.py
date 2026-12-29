"""Talks to the language models.

Each model has its own limit of words per minute and of questions per day. When one is busy
the next one answers at once, so that nobody waits; a model that said « too many » is left
alone for the time it asked for.
"""
import logging
import os
import time
from functools import lru_cache

import httpx
from django.core.cache import cache
from groq import APIConnectionError, APIStatusError, APITimeoutError, DefaultHttpxClient, Groq, RateLimitError

logger = logging.getLogger(__name__)

# Tried on the same questions: the first one speaks the most naturally and invents the least,
# the second one reasons better. GROQ_MODEL, when it is set, goes before them.
MODELS = ('qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b')
THINKING_MODELS = ('openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b')  # For an exercise, a calculation, code.
PHOTO_MODELS = ('qwen/qwen3.8-27b',)  # The only one that sees.
SMALL_MODELS = ('openai/gpt-oss-20b',)  # Quick, to understand a question; its limit is its own.
# Used by the first chatbot; a stale deployment variable must not break every question.
LEGACY_MODELS = {'llama-3.3-70b-versatile', 'llama-3.1-70b-versatile'}
LONGEST_WAIT = 15  # Seconds: beyond that, it is better to say that Nika is busy.
SLOW_PAUSE = 60  # Seconds without a model that did not answer in time.
KEEP_OPEN = 120  # Seconds: the time to read an answer and write the next question.


class Busy(Exception):
    """Every model has reached its limit."""


def is_ready():
    return bool(os.environ.get('GROQ_API_KEY'))


@lru_cache(maxsize=1)
def _client(key):
    """One client for all the questions: the connection stays open, which saves up to a second each time."""
    limits = httpx.Limits(max_connections=20, max_keepalive_connections=10, keepalive_expiry=KEEP_OPEN)
    return Groq(api_key=key, max_retries=0, http_client=DefaultHttpxClient(limits=limits))


def warm_up():
    """Opens the connection before the first question. Asking for the list of the models uses no question of the day."""
    try:
        _client(os.environ['GROQ_API_KEY']).models.list(timeout=5)
    except Exception as error:  # noqa: BLE001 - only a help: the question itself will tell what is wrong
        logger.info('The connection was not opened in advance: %s', error)


def answer_models(think=False):
    chosen = os.environ.get('GROQ_MODEL', '').strip()
    models = THINKING_MODELS if think else MODELS
    return tuple(dict.fromkeys([chosen, *models] if chosen and chosen not in LEGACY_MODELS else models))


def _pause_key(model):
    return f'chatbot-pause-{model.replace("/", "-")}'


def _seconds_to_wait(error):
    try:
        return min(max(float(error.response.headers.get('retry-after')), 1), 3600)
    except (TypeError, ValueError):
        return 30


def _thinking(model, think):
    """These models can think before they answer: a little for a chat, more for a problem to solve, not at all (None) to read a photo."""
    if 'gpt-oss' in model:
        return {'reasoning_effort': 'medium' if think else 'low'}
    if 'qwen3' in model:
        return {'reasoning_effort': 'none'} if think is None else {'reasoning_effort': 'medium' if think else 'low', 'reasoning_format': 'hidden'}
    return {}


def complete(messages, models=None, think=None, max_tokens=1000, temperature=0.6, timeout=None, wait=True, **options):
    """The text written by the first model that can answer. Raises Busy when all of them are at their limit."""
    client = _client(os.environ['GROQ_API_KEY'])
    models = models or answer_models(think)
    timeout = timeout or (25 if think else 10)  # An answer takes 1 to 3 seconds: past that, the next model is quicker.
    problem = None
    for model in models:
        if cache.get(_pause_key(model)):
            continue
        try:
            completion = client.chat.completions.create(
                model=model, messages=messages, temperature=temperature, max_tokens=max_tokens, timeout=timeout, **_thinking(model, think), **options,
            )
        except RateLimitError as error:
            seconds = _seconds_to_wait(error)
            cache.set(_pause_key(model), time.time() + seconds, seconds)
            logger.warning('%s is at its limit for %.0f s', model, seconds)
        except APITimeoutError as error:
            cache.set(_pause_key(model), time.time() + SLOW_PAUSE, SLOW_PAUSE)  # The next questions do not wait for it either.
            logger.warning('%s took too long', model)
            problem = error
        except APIConnectionError:
            raise  # No internet: the other models cannot be reached either.
        except APIStatusError as error:
            logger.warning('%s refused the question: %s', model, error)
            problem = error
        else:
            text = (completion.choices[0].message.content or '').strip()
            if text:
                return text
            problem = RuntimeError(f'Empty answer from {model}')
            logger.warning('%s', problem)
    if problem:
        raise problem
    soonest = min((until - time.time() for until in map(cache.get, map(_pause_key, models)) if until), default=0)
    if not wait or soonest > LONGEST_WAIT:
        raise Busy
    time.sleep(max(soonest, 0) + 0.3)
    return complete(messages, models, think, max_tokens, temperature, timeout, wait=False, **options)
