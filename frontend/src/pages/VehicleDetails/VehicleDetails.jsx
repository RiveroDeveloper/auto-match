import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './VehicleDetails.css';
import CarPhoto from '../../components/CarPhoto';
import Icon from '../../components/Icon';
import ScoreBars from '../../components/ScoreBars';
import VehicleCard from '../../components/VehicleCard';
import { LoadError, Loading } from '../../components/Status';
import { CartButton, CompareButton } from '../../components/VehicleActions';
import { useCatalog } from '../../contexts/useCatalog';
import { useCurrency } from '../../contexts/CurrencyContext';
import { getReviews, getVehicle } from '../../services/vehicleService';
import { SPECS, translateCategory, translateColor } from '../../i18n/translateVehicleData';
import { decimal, describe, scoreCatalog } from '../../utils/score';
import toCardVehicle from '../../utils/toCardVehicle';
import { PATHS } from '../../paths';

const Stars = ({ rating }) => (
  <span className="rating-stars" aria-hidden="true">
    {[1, 2, 3, 4, 5].map((n) => <span key={n} className={`star ${rating >= n ? 'filled' : rating >= n - 0.5 ? 'half' : 'empty'}`}>★</span>)}
  </span>
);

const VehicleDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { key } = useLocation();
  const { t, i18n } = useTranslation();
  const { formatPrice } = useCurrency();
  const { vehicles } = useCatalog();
  const [loaded, setLoaded] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [reviews, setReviews] = useState([]);
  const [tab, setTab] = useState('specs');

  useEffect(() => {
    let alive = true;
    getVehicle(id)
      .then((v) => {
        if (!alive) return;
        setLoaded(toCardVehicle(v));
        if (v.review_count) getReviews(v.id).then((r) => alive && setReviews(r)).catch(() => {});
      })
      .catch((e) => alive && setError(e.response?.status === 404 ? 'missing' : 'network'));
    return () => { alive = false; };
  }, [id, attempt]);

  // si ya está en el catálogo se muestra de inmediato mientras llega la versión fresca
  const vehicle = loaded || (error !== 'missing' && vehicles.find((v) => String(v.id) === id));
  const title = vehicle ? `${vehicle.name} ${vehicle.year}` : '';
  useEffect(() => { if (title) document.title = `${title} | AutoMatch`; }, [title]);

  const back = (
    <button className="back-button" onClick={() => (key === 'default' ? navigate(PATHS.search) : navigate(-1))}>
      <Icon name="back" />{t(key === 'default' ? 'home.goCatalog' : 'common.back')}
    </button>
  );

  if (!vehicle) {
    return (
      <div className="vehicle-details"><div className="vehicle-details-container">
        {error === 'missing' && <div className="no-results"><h1>{t('vehicle.notFound')}</h1><Link className="btn-primary" to={PATHS.search}>{t('home.goCatalog')}</Link></div>}
        {error === 'network' && <LoadError onRetry={() => { setError(null); setAttempt((n) => n + 1); }} />}
        {!error && <Loading text={t('details.loadingDetails')} />}
      </div></div>
    );
  }

  const inCatalog = vehicles.some((v) => v.id === vehicle.id);
  const score = inCatalog ? scoreCatalog(vehicles).get(vehicle.id) : null;
  const { facts, uses } = score ? describe(vehicle, score, vehicles) : { facts: [], uses: [] };
  const similar = vehicles
    .filter((v) => v.id !== vehicle.id && v.isAvailable && v.category === vehicle.category)
    .sort((a, b) => Math.abs(a.price - vehicle.price) - Math.abs(b.price - vehicle.price))
    .slice(0, 3);
  const specs = SPECS.map((s) => [s.key, vehicle.specs && s.show(vehicle.specs[s.key], t)]).filter(([, v]) => v != null);

  return (
    <div className="vehicle-details">
      <div className="vehicle-details-container">
        {back}
        <div className="vehicle-header">
          <div className="main-image"><CarPhoto vehicle={vehicle} eager /></div>
          <div className="vehicle-info">
            <h1 className="vehicle-title">{title}</h1>
            <p className="vehicle-subtitle">
              <span>{translateCategory(vehicle.category, t)}</span>
              <span>{translateColor(vehicle.color, t)}</span>
              <span>{t(vehicle.isAvailable ? 'vehicle.available' : 'vehicle.notAvailable')}</span>
            </p>
            {vehicle.rating != null && (
              <p className="vehicle-rating">
                <Stars rating={vehicle.rating} /><span className="rating-value">{decimal(vehicle.rating)}</span>
                <span>{t('details.reviewCount', { count: vehicle.reviewCount })}</span>
              </p>
            )}
            <div className="price-section">
              <span className="price-value">{formatPrice(vehicle.price)}</span>
              <p className="price-details">{t('details.cashPrice')}</p>
            </div>
            <div className="action-buttons">
              <CartButton vehicle={vehicle} className="btn-primary" />
              <CompareButton vehicle={vehicle} className="btn-secondary" />
            </div>
            {vehicle.illustrated && <p className="photo-note">{t('details.illustration')}</p>}
          </div>
        </div>

        {score && (
          <section className="dashboard-section">
            <h2 className="section-title">{t('details.visualDashboard')}</h2>
            <div className="dashboard-grid">
              <div className="dashboard-card">
                <h3>{t('details.idealFor')}</h3>
                <div className="tags">{uses.map((u) => <span key={u}>{t(`analysis.uses.${u}`)}</span>)}</div>
              </div>
              <div className="dashboard-card ratings">
                <h3>{t('analysis.scoreTitle')}</h3>
                <ScoreBars score={score} />
                <p className="score-note">{t('analysis.howScored', { count: vehicles.length })}</p>
              </div>
              <div className="dashboard-card">
                <h3>{t('analysis.keyInsights')}</h3>
                <ul className="facts">{facts.map(([k, values]) => <li key={k}>{t(`analysis.facts.${k}`, values)}</li>)}</ul>
              </div>
            </div>
          </section>
        )}

        <section className="tabs-section">
          <div className="tabs-header" role="tablist">
            {['specs', 'reviews'].map((k) => (
              <button key={k} role="tab" id={`tab-${k}`} aria-controls="tab-panel" aria-selected={tab === k} className="tab-button" onClick={() => setTab(k)}>
                {t(`details.tabs.${k}`)}
              </button>
            ))}
          </div>
          <div className="tab-content" role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`}>
            {tab === 'specs' && (specs.length ? (
              <>
                <dl className="specs-table">
                  {specs.map(([k, v]) => <div key={k} className="spec-row"><dt className="spec-key">{t(`specs.${k}`)}</dt><dd className="spec-value">{v}</dd></div>)}
                </dl>
                <p className="score-note">{t('details.specsNote')}</p>
              </>
            ) : <p>{t('details.noSpecs')}</p>)}
            {tab === 'reviews' && (reviews.length ? reviews.map((r) => (
              <article key={r.id} className="review-card">
                <div className="review-header">
                  <div><h3>{r.title}</h3><p className="review-rating"><Stars rating={r.rating} /><span className="rating-value">{r.rating}</span></p></div>
                  <p className="review-meta"><span>{r.author_name}, {r.author_specialty}</span><span>{new Date(r.created_at).toLocaleDateString(i18n.resolvedLanguage)}</span></p>
                </div>
                <p>{r.content}</p>
              </article>
            )) : <p>{t('details.noReviews')}</p>)}
          </div>
        </section>

        {similar.length > 0 && (
          <section className="dashboard-section">
            <h2 className="section-title">{t('details.similar')}</h2>
            <div className="similar-grid">{similar.map((v) => <VehicleCard key={v.id} vehicle={v} />)}</div>
          </section>
        )}
      </div>
    </div>
  );
};

export default VehicleDetails;
