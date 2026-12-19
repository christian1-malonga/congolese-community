"""TL, dollar, euro and pound.

Dues are counted in TL (MONTHLY_FEE).  A member may pay in another currency: the amount is turned into TL
with the day's rate, and both are kept.  The rates come each day from the European Central Bank
(frankfurter.dev, free, no account); the bureau can also fix a rate by hand."""

import json
import logging
from decimal import ROUND_HALF_UP, Decimal, InvalidOperation
from urllib.request import Request, urlopen

from django.utils import timezone

from .models import CURRENCY_CHOICES, CURRENCY_SYMBOLS, ExchangeRate

logger = logging.getLogger(__name__)

CURRENCIES = [code for code, _ in CURRENCY_CHOICES]
FOREIGN = CURRENCIES[1:]
RATES_URL = 'https://api.frankfurter.dev/v1/latest?base=TRY&symbols=' + ','.join(FOREIGN)
CENT = Decimal('0.01')


def clean_currency(value, default='TRY'):
    value = str(value or '').strip().upper()
    return value if value in CURRENCIES else default


def symbol(code):
    return CURRENCY_SYMBOLS.get(code, code)


def rate(code):
    """TL for one unit of the currency, or None when no rate is known yet."""
    if code == 'TRY':
        return Decimal('1')
    row = ExchangeRate.objects.filter(currency=code).first()
    return row.rate if row else None


def to_try(amount, code):
    value = rate(code)
    return None if value is None else (Decimal(amount) * value).quantize(CENT, ROUND_HALF_UP)


def from_try(amount_try, code):
    value = rate(code)
    return None if not value else (Decimal(amount_try) / value).quantize(CENT, ROUND_HALF_UP)


def parse_amount(raw):
    """A positive amount below one million, or None.  Accepts a comma: « 12,50 »."""
    try:
        value = Decimal(str(raw).replace(' ', '').replace(',', '.'))
    except (InvalidOperation, TypeError):
        return None
    return value.quantize(CENT, ROUND_HALF_UP) if value.is_finite() and Decimal('0') < value < Decimal('1000000') else None


def rates_data():
    rows = {row.currency: row for row in ExchangeRate.objects.all()}
    return {
        code: {
            'symbol': symbol(code), 'rate': rows[code].rate if code in rows else None,
            'rate_date': rows[code].rate_date if code in rows else None, 'is_manual': rows[code].is_manual if code in rows else False,
        }
        for code in FOREIGN
    }


def update_rates(dry_run=False):
    """Fetch today's rates.  Returns how many rates were updated (a rate fixed by hand is left alone)."""
    stale = [code for code in FOREIGN if not ExchangeRate.objects.filter(currency=code, is_manual=True).exists()]
    if dry_run:
        return len(stale)
    if not stale:
        return 0
    with urlopen(Request(RATES_URL, headers={'User-Agent': 'neuca-site'}), timeout=15) as response:
        data = json.loads(response.read().decode('utf-8'))
    day = data.get('date') or timezone.localdate().isoformat()
    updated = 0
    for code in stale:
        per_try = Decimal(str(data['rates'][code]))
        if per_try <= 0:
            continue
        ExchangeRate.objects.update_or_create(
            currency=code, defaults={'rate': (Decimal('1') / per_try).quantize(Decimal('0.0001')), 'rate_date': day, 'is_manual': False},
        )
        updated += 1
    return updated
