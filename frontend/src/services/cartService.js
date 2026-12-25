import api from '../api/axiosGlobalInstance';

/** Carrito del usuario con sesión; el de los visitantes vive en CartContext. */
const items = (r) => r.data.items.map((i) => i.vehicle);

export const getCart = () => api.get('cart/').then(items);
export const addToCart = (vehicleId) => api.post('cart/add_item/', { vehicle_id: vehicleId }).then(items);
export const removeFromCart = (vehicleId) => api.post('cart/remove_item/', { vehicle_id: vehicleId }).then(items);
