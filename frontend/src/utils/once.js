/** Guarda en memoria la respuesta para no pedir lo mismo en cada pantalla; si falla, se reintenta. */
export const once = (load, seconds = 300) => {
  let pending = null, at = 0;
  const get = () => {
    if (!pending || Date.now() - at > seconds * 1000) {
      at = Date.now();
      const mine = load();
      pending = mine;
      mine.catch(() => { if (pending === mine) pending = null; });
    }
    return pending;
  };
  get.reset = () => { pending = null; };
  return get;
};
