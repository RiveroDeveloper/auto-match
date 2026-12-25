/*
 * Puntuaciones calculadas con los datos del propio catálogo: qué lugar ocupa cada
 * auto frente a los demás, de 1 (el último) a 10 (el mejor). Sin dato no hay nota.
 */
export const SCORES = ['value', 'efficiency', 'performance', 'newness'];

const consumption = (v) => {
  const { fuel_consumption_city: city, fuel_consumption_highway: road } = v.specs || {};
  return city && road ? Number(city) * 0.55 + Number(road) * 0.45 : null;
};
const powerToWeight = (v) => (v.specs?.power_hp && v.specs?.curb_weight_kg ? (v.specs.power_hp / v.specs.curb_weight_kg) * 1000 : null);

/** Un decimal, con coma o punto según el idioma. */
export const decimal = (n) => n.toLocaleString(document.documentElement.lang || 'es', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const rank = (value, all, higherIsBetter) => {
  if (value == null) return null;
  const others = all.filter((x) => x != null);
  if (others.length < 2) return null;
  const below = others.filter((x) => (higherIsBetter ? x < value : x > value)).length;
  const equal = others.filter((x) => x === value).length - 1;
  return 1 + 9 * ((below + equal / 2) / (others.length - 1));
};
const mean = (list) => (list.length ? list.reduce((s, x) => s + x, 0) / list.length : null);

export const scoreCatalog = (vehicles) => {
  const fuel = vehicles.map(consumption), power = vehicles.map(powerToWeight), years = vehicles.map((v) => v.year);
  const prices = {};
  vehicles.forEach((v) => { (prices[v.category] ??= []).push(v.price); });
  return new Map(vehicles.map((v, i) => {
    const s = {
      value: rank(v.price, prices[v.category], false), // frente a los de su misma categoría
      efficiency: rank(fuel[i], fuel, false),
      performance: rank(power[i], power, true),
      newness: rank(v.year, years, true),
    };
    return [v.id, { ...s, overall: mean(SCORES.map((k) => s[k]).filter((x) => x != null)) }];
  }));
};

/** Frases con el dato que las sostiene; cada una es [clave de traducción, valores]. */
export const describe = (v, score, vehicles) => {
  const facts = [], uses = [];
  const peers = vehicles.filter((o) => o.category === v.category);
  if (peers.length > 2) {
    const diff = Math.round((v.price / mean(peers.map((o) => o.price)) - 1) * 100);
    facts.push([diff < -2 ? 'priceBelow' : diff > 2 ? 'priceAbove' : 'priceAverage', { percent: Math.abs(diff) }]);
  }
  const mine = consumption(v), average = mean(vehicles.map(consumption).filter(Boolean));
  if (mine) facts.push([mine <= average ? 'fuelBelow' : 'fuelAbove', { value: decimal(mine), average: decimal(average) }]);
  if (v.specs?.power_hp) facts.push(['power', { hp: v.specs.power_hp }]);
  if (v.specs?.seats) facts.push(['seats', { count: v.specs.seats }]);
  facts.push(['age', { count: Math.max(0, new Date().getFullYear() - v.year) }]);

  if (score.efficiency >= 7) uses.push('city');
  if (v.specs?.seats >= 7) uses.push('bigFamily');
  else if (v.category === 'SUV') uses.push('family');
  if (score.performance >= 7) uses.push('highway');
  if (score.value >= 7) uses.push('budget');
  if (v.category === 'Pickup') uses.push('cargo');
  if (v.specs?.seats <= 2) uses.push('weekend');
  if (score.newness >= 8) uses.push('newest');
  if (!uses.length) uses.push('balanced');
  return { facts, uses };
};
