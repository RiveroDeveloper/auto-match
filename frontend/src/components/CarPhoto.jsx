import React, { useState } from 'react';
import { carIllustration } from '../utils/vehicleImage';

/** Foto del vehículo; si no tiene o no carga, su ilustración. */
const CarPhoto = ({ vehicle, eager = false, decorative = false }) => {
  const [broken, setBroken] = useState(null);
  const drawn = vehicle.illustrated || broken === vehicle.image;
  return (
    <img
      src={drawn ? carIllustration(vehicle.category, vehicle.color) : vehicle.image}
      className={drawn ? 'is-drawn' : undefined}
      alt={decorative ? '' : vehicle.name}
      width="800" height="500" decoding="async" loading={eager ? 'eager' : 'lazy'}
      onError={() => setBroken(vehicle.image)}
    />
  );
};

export default CarPhoto;
