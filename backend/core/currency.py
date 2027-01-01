"""TL, dollar, euro and pound.

An amount always stays in the currency it was paid in: nothing is turned into another currency.
A total is therefore a list, one amount for each currency: 13 000 TL and 300 $ stay 13 000 TL and 300 $."""

from decimal import ROUND_HALF_UP, Decimal, InvalidOperation

from .models import CURRENCY_CHOICES, CURRENCY_SYMBOLS

CURRENCIES = [code for code, _ in CURRENCY_CHOICES]
CENT = Decimal('0.01')


def clean_currency(value, default='TRY'):
    value = str(value or '').strip().upper()
    return value if value in CURRENCIES else default


def symbol(code):
    return CURRENCY_SYMBOLS.get(code, code)


def paid_in(rows):
    """The (currency, amount) pairs of some dues or movements."""
    return [(row.currency, row.amount) for row in rows]


def totals(money):
    """Add up (currency, amount) pairs, each currency apart.  A currency that comes to zero is left out."""
    held = dict.fromkeys(CURRENCIES, Decimal('0'))
    for code, amount in money:
        held[code] += amount
    return [{'currency': code, 'symbol': symbol(code), 'amount': held[code]} for code in CURRENCIES if held[code]]


def parse_amount(raw):
    """A positive amount below one million, or None.  Accepts a comma: « 12,50 »."""
    try:
        value = Decimal(str(raw).replace(' ', '').replace(',', '.'))
    except (InvalidOperation, TypeError):
        return None
    return value.quantize(CENT, ROUND_HALF_UP) if value.is_finite() and Decimal('0') < value < Decimal('1000000') else None
