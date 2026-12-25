import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getUsdRates } from '../services/exchangeRateService';

const CurrencyContext = createContext();

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error('useCurrency must be used within a CurrencyProvider');
  return context;
};

export const CURRENCIES = ['COP', 'USD', 'EUR'];
const LOCALE = { USD: 'en-US', EUR: 'de-DE', COP: 'es-CO' };
// Los pesos se redondean a decenas de mil: el cambio del día no da para más precisión
const STEP = { COP: 10000, USD: 1, EUR: 1 };
const FORMAT = Object.fromEntries(CURRENCIES.map((currency) => [currency, new Intl.NumberFormat(LOCALE[currency], {
  style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0,
})]));

const saved = () => {
  try { return JSON.parse(localStorage.getItem('usdRates')); } catch { return null; }
};

/** Los precios llegan en USD y se convierten a la moneda elegida. */
export const CurrencyProvider = ({ children }) => {
  const [wanted, setWanted] = useState(() => {
    const c = localStorage.getItem('selectedCurrency');
    return CURRENCIES.includes(c) ? c : 'COP';
  });
  const [rates, setRates] = useState(saved);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getUsdRates()
      .then((all) => {
        const next = { USD: 1 };
        CURRENCIES.forEach((c) => { if (all?.[c] > 0) next[c] = all[c]; });
        setRates(next);
        setFailed(CURRENCIES.some((c) => !next[c]));
        localStorage.setItem('usdRates', JSON.stringify(next));
      })
      .catch(() => setFailed(true)); // se siguen usando las últimas tasas guardadas
  }, []);

  const waiting = wanted !== 'USD' && !rates?.[wanted] && !failed;
  // sin tasa se muestra el precio real en dólares, nunca un número con la moneda equivocada
  const currency = rates?.[wanted] || waiting ? wanted : 'USD';

  const changeCurrency = useCallback((c) => {
    if (!CURRENCIES.includes(c)) return;
    setWanted(c);
    localStorage.setItem('selectedCurrency', c);
  }, []);

  const value = useMemo(() => {
    const rate = (c) => (c === 'USD' ? 1 : rates?.[c]);
    const format = (amount, c = currency) => FORMAT[c].format(Math.round(amount / STEP[c]) * STEP[c]);
    return {
      currency, changeCurrency, waiting, format,
      unavailable: wanted !== currency && !waiting,
      formatPrice: (usd) => (waiting ? '\u00a0' : format(usd * rate(currency))),
      toUsd: (amount, from = currency) => (rate(from) ? amount / rate(from) : null),
      convert: (amount, from, to = currency) => {
        const value = (amount / rate(from)) * rate(to);
        return Math.round(value / STEP[to]) * STEP[to];
      },
      canConvert: (c) => Boolean(rate(c)),
    };
  }, [currency, wanted, waiting, rates, changeCurrency]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
};
