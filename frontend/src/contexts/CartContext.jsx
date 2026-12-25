import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { useCatalog } from './useCatalog';
import * as cartService from '../services/cartService';
import toCardVehicle from '../utils/toCardVehicle';
import { readIds } from '../utils/storedIds';

const CartContext = createContext();
const KEY = 'guestCart';

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
};

/** Sin cuenta el carrito vive en este navegador; al iniciar sesión pasa a la cuenta. */
export const CartProvider = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const [guest, setGuest] = useState(() => readIds(KEY));
  const [account, setAccount] = useState(null);
  const [failed, setFailed] = useState(false);
  const catalog = useCatalog(!user && guest.length > 0);
  const userId = user?.id;

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(guest)); }, [guest]);

  const load = useCallback(async () => {
    setFailed(false);
    if (!userId) { setAccount(null); return; }
    try {
      for (const id of readIds(KEY)) {
        // vendido o borrado mientras tanto: se descarta y se sigue con los demás
        await cartService.addToCart(id).catch((e) => { if (!e.response) throw e; });
        setGuest((prev) => prev.filter((x) => x !== id));
      }
      setAccount((await cartService.getCart()).map(toCardVehicle));
    } catch {
      setFailed(true);
    }
  }, [userId]);
  useEffect(() => { load(); }, [load]);

  const add = useCallback(async (id) => {
    if (userId) setAccount((await cartService.addToCart(id)).map(toCardVehicle));
    else setGuest((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, [userId]);
  const remove = useCallback(async (id) => {
    if (userId) setAccount((await cartService.removeFromCart(id)).map(toCardVehicle));
    else setGuest((prev) => prev.filter((x) => x !== id));
  }, [userId]);

  const value = useMemo(() => {
    const items = userId ? account || [] : guest.map((id) => catalog.vehicles.find((v) => v.id === id)).filter(Boolean);
    const ids = userId ? items.map((v) => v.id) : guest;
    const broken = userId ? failed : guest.length > 0 && catalog.status === 'error';
    return {
      items, add, remove, count: ids.length,
      has: (id) => ids.includes(id),
      status: broken ? 'error' : authLoading || (userId ? !account : guest.length > 0 && catalog.status === 'loading') ? 'loading' : 'ready',
      reload: userId ? load : catalog.reload,
    };
  }, [userId, account, guest, catalog.vehicles, catalog.status, catalog.reload, failed, authLoading, add, remove, load]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
