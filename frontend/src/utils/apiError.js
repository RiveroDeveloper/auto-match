/** Mensaje claro para el usuario a partir del error de la API. */
export default function apiError(error, t) {
  const { response } = error;
  if (!response) return t('errors.network');
  if (response.status === 401) return t('errors.sessionExpired');
  if (response.status === 403) return t('errors.unauthorized');
  const { data } = response;
  if (data?.code === 'unavailable') return t('errors.vehicleSold');
  if (response.status === 404) return t('vehicle.notFound');
  if (response.status === 400 && data && typeof data === 'object') {
    const first = Object.values(data).flat()[0];
    if (typeof first === 'string') return first;
  }
  return t('errors.generic');
}
