export const readIds = (key) => {
  try {
    const list = JSON.parse(localStorage.getItem(key));
    return Array.isArray(list) ? [...new Set(list.filter(Number.isInteger))] : [];
  } catch {
    return [];
  }
};
