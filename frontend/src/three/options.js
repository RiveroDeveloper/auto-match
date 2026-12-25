/** Colores del catálogo: `value` es lo que guarda el backend. */
export const PAINTS = [
  { value: 'Rojo', label: 'colors.red', hex: '#9c1019', metal: 0.4, stage: '#7d1a22' },
  { value: 'Azul', label: 'colors.blue', hex: '#1b3557', metal: 0.55, stage: '#263f5e' },
  { value: 'Verde', label: 'colors.green', hex: '#1d3d31', metal: 0.5, stage: '#29473c' },
  { value: 'Blanco', label: 'colors.white', hex: '#eceeef', metal: 0.05, stage: '#66707a' },
  { value: 'Plateado', label: 'colors.silver', hex: '#aeb5bb', metal: 0.85, stage: '#5c6670' },
  { value: 'Gris', label: 'colors.gray', hex: '#454c54', metal: 0.7, stage: '#525a63' },
  { value: 'Negro', label: 'colors.black', hex: '#0d0f12', metal: 0.4, stage: '#393f46' },
];
export const DEFAULT_PAINT = PAINTS[0];
/** El auto de la portada mientras no se elige carrocería. */
export const DEFAULT_BODY = 'sport';

const BODIES = [
  [/suv/i, 'suv'], [/hatch/i, 'hatchback'], [/pick/i, 'pickup'], [/coup/i, 'coupe'],
  [/conver/i, 'convertible'], [/van/i, 'van'], [/deport|sport/i, 'sport'],
];
export const bodyForCategory = (name = '') => BODIES.find(([re]) => re.test(name))?.[1] || 'sedan';
