// Los datos llegan del backend en español; si no hay traducción se muestra el original
const translate = (group) => (value, t) => (value ? t(`${group}.${value}`, { defaultValue: value, keySeparator: '.', nsSeparator: false }) : value);

export const translateColor = translate('colors');
export const translateCategory = translate('vehicleData.categories');
const fuel = translate('vehicleData.fuelTypes');
const transmission = translate('vehicleData.transmissions');
const drivetrain = translate('vehicleData.drivetrains');

const unit = (value, suffix) => (value == null ? null : `${Number(value).toLocaleString(document.documentElement.lang || 'es')} ${suffix}`);

/** Filas de la ficha técnica. `best` dice si gana el mayor o el menor al comparar. */
export const SPECS = [
  { key: 'engine_type', show: (v) => v || null },
  { key: 'power_hp', best: 'max', show: (v) => unit(v, 'hp') },
  { key: 'torque_nm', best: 'max', show: (v) => unit(v, 'Nm') },
  { key: 'transmission', show: (v, t) => transmission(v, t) || null },
  { key: 'fuel_type', show: (v, t) => fuel(v, t) || null },
  { key: 'drivetrain', show: (v, t) => drivetrain(v, t) || null },
  { key: 'fuel_consumption_city', best: 'min', show: (v) => unit(v, 'L/100 km') },
  { key: 'fuel_consumption_highway', best: 'min', show: (v) => unit(v, 'L/100 km') },
  { key: 'seats', best: 'max', show: (v) => v },
  { key: 'curb_weight_kg', show: (v) => unit(v, 'kg') },
  { key: 'length_mm', show: (v) => unit(v, 'mm') },
  { key: 'width_mm', show: (v) => unit(v, 'mm') },
  { key: 'height_mm', show: (v) => unit(v, 'mm') },
];
