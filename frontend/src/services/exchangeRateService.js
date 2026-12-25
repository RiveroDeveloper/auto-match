import api from '../api/axiosGlobalInstance';

/** Unidades de cada moneda por 1 USD, la moneda en que se guardan los precios. */
export const getUsdRates = () => api.get('exchange-rates/', { params: { base: 'USD' } }).then((r) => r.data.rates);
