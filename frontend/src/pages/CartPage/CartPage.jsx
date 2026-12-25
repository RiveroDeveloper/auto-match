import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import CarPhoto from '../../components/CarPhoto';
import Icon from '../../components/Icon';
import { LoadError, Loading } from '../../components/Status';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { MAX_COMPARISON, useComparison } from '../../contexts/ComparisonContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import { downloadQuote } from '../../services/vehicleService';
import { translateCategory, translateColor } from '../../i18n/translateVehicleData';
import apiError from '../../utils/apiError';
import notify from '../../utils/notify';
import { PATHS, vehiclePath } from '../../paths';
import './CartPage.css';

const CartPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { formatPrice, currency } = useCurrency();
  const { isAuthenticated } = useAuth();
  const { items, status, remove, reload } = useCart();
  const { setComparison } = useComparison();
  const [busy, setBusy] = useState(false);
  const available = items.filter((v) => v.isAvailable);

  const run = async (action, done) => {
    setBusy(true);
    try {
      await action();
      if (done) notify(done);
    } catch (error) {
      notify(apiError(error, t), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="cart-page">
      <div className="cart-container">
        <h1>{t('cart.title')}</h1>
        {status === 'loading' && <Loading />}
        {status === 'error' && <LoadError onRetry={reload} />}
        {status === 'ready' && !items.length && (
          <div className="empty-cart">
            <h2>{t('cart.empty')}</h2>
            <p>{t('cart.emptyHint')}</p>
            <Link className="btn-primary" to={PATHS.search}>{t('home.goCatalog')}</Link>
          </div>
        )}
        {status === 'ready' && items.length > 0 && (
          <>
            {items.map((v) => (
              <article key={v.id} className={`cart-item ${v.isAvailable ? '' : 'is-sold'}`}>
                <div className="item-image"><CarPhoto vehicle={v} decorative /></div>
                <div className="item-details">
                  <h2>{v.name} {v.year}</h2>
                  <p>{translateCategory(v.category, t)}, {translateColor(v.color, t)}</p>
                  <p className="price">{v.isAvailable ? formatPrice(v.price) : t('vehicle.notAvailable')}</p>
                </div>
                <div className="item-actions">
                  <Link className="btn-secondary" to={vehiclePath(v.id)}>{t('vehicle.viewDetails')}</Link>
                  <button className="btn-danger" disabled={busy} aria-label={`${t('cart.remove')}: ${v.name} ${v.year}`} onClick={() => run(() => remove(v.id), t('cart.itemRemoved'))}>{t('cart.remove')}</button>
                </div>
              </article>
            ))}
            <div className="cart-summary">
              <p>{t('cart.itemsCount', { count: items.length })}</p>
              <p className="cart-total">{t('cart.total')}: {formatPrice(available.reduce((sum, v) => sum + v.price, 0))}</p>
              {currency !== 'USD' && <p className="score-note">{t('cart.rateNote')}</p>}
              <div className="cart-buttons">
                {available.length > 1 && (
                  <button className="btn-secondary" onClick={() => { setComparison(available.map((v) => v.id)); navigate(PATHS.comparison); }}>
                    <Icon name="compare" />{t('cart.compare', { count: Math.min(available.length, MAX_COMPARISON) })}
                  </button>
                )}
                <button className="btn-primary" disabled={busy || !available.length} onClick={() => run(() => downloadQuote(available.map((v) => v.id)))}>
                  <Icon name="download" />{t('cart.quote')}
                </button>
              </div>
            </div>
          </>
        )}
        {status === 'ready' && !isAuthenticated && <p className="cart-guest">{t('cart.guest')} <Link to={PATHS.login} state={{ from: PATHS.cart }}>{t('auth.login')}</Link></p>}
      </div>
    </div>
  );
};

export default CartPage;
