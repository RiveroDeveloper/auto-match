import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from './Icon';
import notify from '../utils/notify';
import apiError from '../utils/apiError';
import { useCart } from '../contexts/CartContext';
import { useComparison, MAX_COMPARISON } from '../contexts/ComparisonContext';

export const CartButton = ({ vehicle, className }) => {
  const { t } = useTranslation();
  const { has, add, remove } = useCart();
  const [busy, setBusy] = useState(false);
  const inCart = has(vehicle.id);

  const toggle = async () => {
    setBusy(true);
    try {
      await (inCart ? remove : add)(vehicle.id);
      notify(t(inCart ? 'cart.itemRemoved' : 'vehicle.addedToCart'));
    } catch (error) {
      notify(apiError(error, t), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button className={className} onClick={toggle} disabled={busy || (!vehicle.isAvailable && !inCart)} aria-pressed={inCart}>
      <Icon name={inCart ? 'check' : 'cart'} size={18} />
      {t(inCart ? 'cart.inCart' : vehicle.isAvailable ? 'vehicle.addToCart' : 'vehicle.notAvailable')}
    </button>
  );
};

export const CompareButton = ({ vehicle, className }) => {
  const { t } = useTranslation();
  const { isInComparison, addToComparison, removeFromComparison, canAddMore } = useComparison();
  const compared = isInComparison(vehicle.id);

  const toggle = () => {
    if (compared) removeFromComparison(vehicle.id);
    else if (canAddMore) addToComparison(vehicle.id);
    else notify(t('comparison.full', { count: MAX_COMPARISON }), 'error');
  };

  return (
    <button className={className} aria-pressed={compared} onClick={toggle}>
      <Icon name={compared ? 'check' : 'compare'} size={18} />{t(compared ? 'comparison.added' : 'vehicle.compare')}
    </button>
  );
};
