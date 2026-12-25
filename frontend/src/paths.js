/** Dirección de cada pantalla: se pueden compartir, recargar y usar Atrás. */
export const PATHS = {
  home: '/',
  search: '/vehicles',
  comparison: '/compare',
  features: '/features',
  cart: '/cart',
  admin: '/panel', // /admin/ es el administrador de Django
  login: '/login',
  signup: '/signup',
};
export const vehiclePath = (id) => `/vehicles/${id}`;
