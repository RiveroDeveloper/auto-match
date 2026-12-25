import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { createVehicle, updateVehicle } from '../services/vehicleService';
import { getMakes } from '../services/makeService';
import { getCategories } from '../services/categoryService';
import { translateCategory } from '../i18n/translateVehicleData';
import { PAINTS } from '../three/options';
import notify from '../utils/notify';
import apiError from '../utils/apiError';
import './VehicleForm.css';

const NEWEST = new Date().getFullYear() + 1;

/** Crea un vehículo o, si recibe uno, lo edita. */
export default function VehicleForm({ vehicle, onDone }) {
  const { t } = useTranslation();
  const [data, setData] = useState({
    model: vehicle?.model || '', year: vehicle?.year || '', color: vehicle?.color || '', price: vehicle?.price || '',
    make: vehicle?.makeId || '', category: vehicle?.categoryId || '', is_available: vehicle?.isAvailable ?? true,
  });
  const [image, setImage] = useState(null);
  const [makes, setMakes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getMakes().then(setMakes).catch(() => notify(t('errors.network'), 'error'));
    getCategories().then(setCategories).catch(() => {});
  }, [t]);

  const set = (e) => setData((d) => ({ ...d, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const form = new FormData();
    Object.entries(data).forEach(([k, v]) => form.append(k, typeof v === 'string' ? v.trim() : v));
    if (image) form.append('image', image);
    setSaving(true);
    try {
      await (vehicle ? updateVehicle(vehicle.id, form) : createVehicle(form));
      notify(t(vehicle ? 'vehicle.updated' : 'vehicle.created'));
      onDone();
    } catch (error) {
      notify(apiError(error, t), 'error');
      setSaving(false);
    }
  };

  const colors = PAINTS.map((p) => [p.value, t(p.label)]);
  if (data.color && !colors.some(([v]) => v === data.color)) colors.push([data.color, data.color]);
  const select = (name, label, options) => (
    <label>
      <span>{label}</span>
      <select name={name} value={data[name]} onChange={set} required>
        <option value="" disabled>{t('common.select')}</option>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </label>
  );

  return (
    <form onSubmit={submit} className="vehicle-form">
      {select('make', t('admin.brand'), makes.map((m) => [m.id, m.name]))}
      <label><span>{t('admin.model')}</span><input name="model" value={data.model} onChange={set} required maxLength={100} /></label>
      <label><span>{t('admin.year')}</span><input name="year" type="number" min="1950" max={NEWEST} value={data.year} onChange={set} required /></label>
      <label><span>{t('admin.priceUsd')}</span><input name="price" type="number" min="1" max="99999999" step="0.01" value={data.price} onChange={set} required /></label>
      {select('color', t('admin.color'), colors)}
      {select('category', t('vehicle.category'), categories.map((c) => [c.id, translateCategory(c.name, t)]))}
      <div className="file-field">
        <input type="file" id="image-input" accept="image/*" onChange={(e) => setImage(e.target.files[0] || null)} className="file-input-hidden" />
        <label htmlFor="image-input" className="file-input-label">{image ? image.name : t(vehicle && !vehicle.illustrated ? 'admin.changeFile' : 'admin.selectFile')}</label>
      </div>
      <label className="check-field"><input type="checkbox" name="is_available" checked={data.is_available} onChange={set} /><span>{t('vehicle.available')}</span></label>
      <div className="form-buttons">
        <button type="submit" className="btn-primary" disabled={saving}>{t(saving ? 'common.saving' : vehicle ? 'common.save' : 'admin.register')}</button>
        <button type="button" className="btn-secondary" onClick={onDone}>{t('common.cancel')}</button>
      </div>
    </form>
  );
}
