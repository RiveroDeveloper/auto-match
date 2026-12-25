import api from '../api/axiosGlobalInstance';
import { once } from '../utils/once';

/** Todo el catálogo. Casi siempre cabe en una petición; si crece, trae el resto en paralelo. */
export const getAllVehicles = once(async () => {
  const page = (n) => api.get('vehicles/', { params: { page_size: 200, page: n } }).then((r) => r.data);
  const first = await page(1);
  const pages = Math.ceil(first.count / 200);
  const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => page(i + 2)));
  return first.results.concat(...rest.map((r) => r.results));
}, 60);

const changed = (request) => request.then((r) => {
  getAllVehicles.reset();
  window.dispatchEvent(new Event('catalog-changed'));
  return r.data;
});

export const getVehicle = (id) => api.get(`vehicles/${id}/`).then((r) => r.data);
export const createVehicle = (form) => changed(api.post('vehicles/', form));
export const updateVehicle = (id, data) => changed(api.patch(`vehicles/${id}/`, data));
export const deleteVehicle = (id) => changed(api.delete(`vehicles/${id}/`));

export const searchVehicles = (params, signal) =>
  // brands viaja repetido (?brands=Kia&brands=Ford), como lo espera Django
  api.get('vehicles/search/', { params, signal, paramsSerializer: { indexes: null } }).then((r) => r.data);

export const getReviews = (id) => api.get('reviews/by_vehicle/', { params: { vehicle_id: id } }).then((r) => r.data);

const download = async (url, params, filename) => {
  const { data } = await api.get(url, { params, responseType: 'blob' });
  const href = URL.createObjectURL(data);
  const a = Object.assign(document.createElement('a'), { href, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 10000);
};

export const downloadReport = (v) => download(`vehicles/${v.id}/download_report/`, {}, `${v.brand}_${v.model}_${v.year}.pdf`.replace(/\s+/g, '_'));
export const downloadQuote = (ids) => download('vehicles/quote/', { ids: ids.join(',') }, 'cotizacion_automatch.pdf');
