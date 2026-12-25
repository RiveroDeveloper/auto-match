from datetime import datetime, timezone
from typing import Dict

import requests
from django.core.cache import cache


class ExchangeRateService:
    """Tasas de cambio. Los precios del catálogo están guardados en USD."""

    API_URL = "https://api.exchangerate-api.com/v4/latest/"
    CACHE_TIMEOUT = 86400  # 24 horas en segundos
    STALE_TIMEOUT = 30 * 86400  # copia de respaldo si la API externa no responde
    CACHE_KEY_PREFIX = "exchange_rates_"
    REQUEST_TIMEOUT = 5  # segundos

    @classmethod
    def get_exchange_rates(cls, base_currency='USD') -> Dict:
        """
        Tasas para una moneda base: primero el caché, luego la API externa y,
        si falla, la última copia conocida marcada con stale=True.
        """
        base_currency = str(base_currency).strip().upper()
        if len(base_currency) != 3 or not (base_currency.isascii() and base_currency.isalpha()):
            return {"error": "Invalid currency", "details": "Currency must be a 3-letter code"}

        cache_key = f"{cls.CACHE_KEY_PREFIX}{base_currency}"
        cached_data = cache.get(cache_key)
        if cached_data:
            return cached_data

        try:
            response = requests.get(f"{cls.API_URL}{base_currency}", timeout=cls.REQUEST_TIMEOUT)
            response.raise_for_status()
            data = response.json()
            data['last_updated'] = datetime.now(timezone.utc).isoformat()
            data['base_currency'] = base_currency
            cache.set(cache_key, data, cls.CACHE_TIMEOUT)
            cache.set(f"{cache_key}_stale", data, cls.STALE_TIMEOUT)
            return data
        except (requests.RequestException, ValueError):
            stale_data = cache.get(f"{cache_key}_stale")
            if stale_data:
                return {**stale_data, 'stale': True}
            return {
                "error": "Could not fetch exchange rates",
                "details": "The exchange rate provider is not available",
                "base_currency": base_currency,
            }

    @classmethod
    def convert_price(cls, amount: float, from_currency: str, to_currency: str) -> Dict:
        """Convierte un precio usando USD como moneda común."""
        if not 0 <= amount < float('inf'):
            return {"error": "Invalid amount", "details": "Amount must be a positive number"}

        from_currency, to_currency = str(from_currency).upper(), str(to_currency).upper()
        last_updated = None
        if from_currency == to_currency:
            rate = 1.0
        else:
            rates_data = cls.get_exchange_rates('USD')
            if "error" in rates_data:
                return rates_data
            rates = {**rates_data.get('rates', {}), 'USD': 1}
            missing = [c for c in (from_currency, to_currency) if not rates.get(c)]
            if missing:
                return {
                    "error": "Currency not supported",
                    "details": f"{', '.join(missing)} not found in exchange rates",
                }
            rate = rates[to_currency] / rates[from_currency]
            last_updated = rates_data.get('last_updated')

        return {
            "original_amount": amount,
            "converted_amount": round(amount * rate, 2),
            "from_currency": from_currency,
            "to_currency": to_currency,
            "rate": rate,
            "last_updated": last_updated,
        }
