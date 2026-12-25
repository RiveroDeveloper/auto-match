import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import CarPhoto from './CarPhoto';
import { LoadError, Loading } from './Status';
import { useCatalog } from '../contexts/useCatalog';
import { useCurrency } from '../contexts/CurrencyContext';
import { deleteVehicle, updateVehicle } from '../services/vehicleService';
import { translateCategory, translateColor } from '../i18n/translateVehicleData';
import apiError from '../utils/apiError';
import notify from '../utils/notify';
import { vehiclePath } from '../paths';
import './VehicleList.css';

const STEP = 20;

/** Inventario del panel: buscar, marcar como vendido, editar y eliminar. */
export default function VehicleList({ canEdit, onEdit }) {
  const { t } = useTranslation();
  const { formatPrice } = useCurrency();
  const { vehicles, status, reload } = useCatalog();
  const [text, setText] = useState('');
  const [limit, setLimit] = useState(STEP);
  const [busy, setBusy] = useState(null);

  if (status === 'loading') return <Loading text={t('admin.loadingVehicles')} />;
  if (status === 'error') return <LoadError onRetry={reload} />;

  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const found = vehicles.filter((v) => words.every((w) => `${v.name} ${v.year} ${v.color} ${v.category}`.toLowerCase().includes(w)));

  const run = async (v, action, message) => {
    setBusy(v.id);
    try {
      await action();
      notify(t(message));
    } catch (error) {
      notify(apiError(error, t), 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="inventory-head">
        <input type="search" value={text} placeholder={t('search.searchPlaceholder')} aria-label={t('search.searchPlaceholder')} onChange={(e) => { setText(e.target.value); setLimit(STEP); }} />
        <p>{t('search.showing', { count: found.length })}</p>
      </div>
      {!found.length && <p>{t('admin.noVehiclesFound')}</p>}
      <ul className="inventory">
        {found.slice(0, limit).map((v) => (
          <li key={v.id}>
            <div className="inventory-photo"><CarPhoto vehicle={v} decorative /></div>
            <div className="inventory-info">
              <Link to={vehiclePath(v.id)}>{v.name} {v.year}</Link>
              <p>{translateCategory(v.category, t)}, {translateColor(v.color, t)}{!v.isAvailable && <b> {t('vehicle.notAvailable')}</b>}</p>
            </div>
            <p className="inventory-price">{formatPrice(v.price)}</p>
            {canEdit && (
              <div className="inventory-actions">
                <button className="btn-secondary" disabled={busy === v.id} onClick={() => run(v, () => updateVehicle(v.id, { is_available: !v.isAvailable }), 'vehicle.updated')}>{t(v.isAvailable ? 'admin.markSold' : 'admin.markAvailable')}</button>
                <button className="btn-secondary" onClick={() => onEdit(v)}>{t('common.edit')}</button>
                <button className="btn-danger" disabled={busy === v.id} onClick={() => window.confirm(`${t('admin.confirmDelete')}\n${v.name} ${v.year}`) && run(v, () => deleteVehicle(v.id), 'vehicle.deleted')}>{t('common.delete')}</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {found.length > limit && <button className="btn-secondary show-more" onClick={() => setLimit(limit + STEP)}>{t('common.showMore')}</button>}
    </>
  );
}
