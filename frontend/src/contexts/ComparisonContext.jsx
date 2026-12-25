import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useCatalog } from './useCatalog';
import { readIds } from '../utils/storedIds';

const ComparisonContext = createContext();
export const MAX_COMPARISON = 3;
const KEY = 'comparison';

export const useComparison = () => {
  const context = useContext(ComparisonContext);
  if (!context) throw new Error('useComparison must be used within a ComparisonProvider');
  return context;
};

/** Guarda solo los identificadores: así sobrevive a recargar y los datos nunca quedan viejos. */
export const ComparisonProvider = ({ children }) => {
  const [ids, setIds] = useState(() => readIds(KEY).slice(0, MAX_COMPARISON));
  const { vehicles, status } = useCatalog(ids.length > 0);

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(ids)); }, [ids]);

  // un auto borrado del catálogo no debe seguir ocupando un puesto
  useEffect(() => {
    if (status !== 'ready' || !vehicles.length) return;
    setIds((prev) => {
      const next = prev.filter((id) => vehicles.some((v) => v.id === id));
      return next.length === prev.length ? prev : next;
    });
  }, [vehicles, status]);

  const addToComparison = useCallback((id) => {
    setIds((prev) => (prev.length >= MAX_COMPARISON || prev.includes(id) ? prev : [...prev, id]));
  }, []);
  const removeFromComparison = useCallback((id) => setIds((prev) => prev.filter((x) => x !== id)), []);
  const setComparison = useCallback((list) => setIds([...new Set(list)].slice(0, MAX_COMPARISON)), []);

  const value = useMemo(() => ({
    ids,
    comparisonVehicles: ids.map((id) => vehicles.find((v) => v.id === id)).filter(Boolean),
    addToComparison, removeFromComparison, setComparison,
    clearComparison: () => setComparison([]),
    isInComparison: (id) => ids.includes(id),
    canAddMore: ids.length < MAX_COMPARISON,
  }), [ids, vehicles, addToComparison, removeFromComparison, setComparison]);

  return <ComparisonContext.Provider value={value}>{children}</ComparisonContext.Provider>;
};
