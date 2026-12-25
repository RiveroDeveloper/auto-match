import { PATHS } from '../paths';

export const EMPTY = { search: '', brands: [], category: '', color: '', yearFrom: '', yearTo: '', priceMin: '', priceMax: '' };
const NAMES = { search: 'q', category: 'category', color: 'color', yearFrom: 'from', yearTo: 'to', priceMin: 'min', priceMax: 'max' };

/** Los filtros viven en la dirección: se comparten, sobreviven a recargar y Atrás los recupera. */
export const readFilters = (params) => ({
  ...Object.fromEntries(Object.entries(NAMES).map(([k, name]) => [k, params.get(name) || ''])),
  brands: params.getAll('brand'),
});

export const writeFilters = (filters, { currency, sort, page } = {}) => {
  const params = new URLSearchParams();
  Object.entries(NAMES).forEach(([k, name]) => { if (filters[k]) params.set(name, filters[k]); });
  (filters.brands || []).forEach((b) => params.append('brand', b));
  if (filters.priceMin || filters.priceMax) params.set('currency', currency);
  if (sort) params.set('sort', sort);
  if (page > 1) params.set('page', page);
  return params;
};

export const searchPath = ({ currency, ...filters }) => {
  const query = writeFilters(filters, { currency }).toString();
  return query ? `${PATHS.search}?${query}` : PATHS.search;
};
