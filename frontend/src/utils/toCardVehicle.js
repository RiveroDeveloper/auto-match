import { carIllustration } from './vehicleImage';

/** Forma común que usan todas las pantallas. El precio está en USD. */
const toCardVehicle = (v) => ({
  id: v.id,
  image: v.image_url || carIllustration(v.category_name, v.color),
  illustrated: !v.image_url,
  brand: v.make_name,
  model: v.model,
  name: `${v.make_name} ${v.model}`,
  year: v.year,
  price: Number(v.price),
  color: v.color,
  category: v.category_name,
  makeId: v.make,
  categoryId: v.category,
  seller: v.seller_name,
  specs: v.specifications,
  rating: v.rating,
  reviewCount: v.review_count,
  isAvailable: v.is_available,
});

export default toCardVehicle;
