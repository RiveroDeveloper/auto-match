import React from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrency } from '../contexts/CurrencyContext';
import './CurrencySelector.css';

const CurrencySelector = () => {
  const { t } = useTranslation();
  const { currency: selectedCurrency, changeCurrency, waiting, unavailable } = useCurrency();

  const currencies = [
    { code: 'COP', name: t('currency.cop'), symbol: '$' },
    { code: 'USD', name: t('currency.usd'), symbol: '$' },
    { code: 'EUR', name: t('currency.eur'), symbol: '€' }
  ];

  const handleCurrencyChange = (e) => {
    changeCurrency(e.target.value);
  };

  return (
    <div className="currency-selector">
      <div className="currency-selector-wrapper">
        <select
          id="currency-select"
          aria-label={t("currency.selectCurrency")}
          className="currency-select"
          value={selectedCurrency}
          onChange={handleCurrencyChange}
          disabled={waiting}
        >
          {currencies.map((currency) => (
            <option key={currency.code} value={currency.code}>
              {currency.symbol} {currency.code}
            </option>
          ))}
        </select>
        {unavailable && (
          <span className="currency-selector-error" role="img" aria-label={t('currency.error')} title={t('currency.error')}>
            !
          </span>
        )}
      </div>
    </div>
  );
};

export default CurrencySelector;

