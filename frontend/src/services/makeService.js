import api from '../api/axiosGlobalInstance';
import { once } from '../utils/once';

export const getMakes = once(() => api.get('makes/', { params: { page_size: 200 } }).then((r) => r.data.results));
