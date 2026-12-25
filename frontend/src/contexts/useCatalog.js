import { useCallback, useEffect, useState } from 'react';
import { getAllVehicles } from '../services/vehicleService';
import toCardVehicle from '../utils/toCardVehicle';

let last = null; // lo último que se vio, para no parpadear al cambiar de pantalla
let source = null;

/** Catálogo completo, compartido entre pantallas. Con enabled=false no pide nada. */
export const useCatalog = (enabled = true) => {
  const [vehicles, setVehicles] = useState(last);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    getAllVehicles().then((data) => {
      if (data !== source) { source = data; last = data.map(toCardVehicle); }
      setVehicles(last);
    }).catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    load();
    window.addEventListener('catalog-changed', load);
    return () => window.removeEventListener('catalog-changed', load);
  }, [enabled, load]);

  const status = vehicles ? 'ready' : failed ? 'error' : 'loading';
  return { vehicles: vehicles || [], status, reload: load };
};
