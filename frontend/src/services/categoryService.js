import api from '../api/axiosGlobalInstance';
import { once } from '../utils/once';

export const getCategories = once(() => api.get('categories/', { params: { page_size: 200 } }).then((r) => r.data.results));
