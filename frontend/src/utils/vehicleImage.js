import { bodyForCategory, PAINTS } from '../three/options';

/** Foto propia o, si no hay, el auto 3D con la carrocería y el color del vehículo. */
export const carIllustration = (category, color) => {
  const paint = PAINTS.find((p) => p.value.toLowerCase() === (color || '').trim().toLowerCase());
  return `${import.meta.env.BASE_URL}cars/${bodyForCategory(category)}-${(paint?.value || 'Gris').toLowerCase()}.webp`;
};
