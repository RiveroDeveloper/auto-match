import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './VehicleComparison.css';
import CarPhoto from '../../components/CarPhoto';
import Icon from '../../components/Icon';
import { LoadError, Loading } from '../../components/Status';
import { MAX_COMPARISON, useComparison } from '../../contexts/ComparisonContext';
import { useCatalog } from '../../contexts/useCatalog';
import { useCurrency } from '../../contexts/CurrencyContext';
import { SPECS, translateCategory } from '../../i18n/translateVehicleData';
import { decimal, SCORES, scoreCatalog } from '../../utils/score';
import { PATHS, vehiclePath } from '../../paths';

const SHOWN = 9;

/** Los que tienen el mejor valor de la fila; si empatan todos no se destaca ninguno. */
const winners = (values, best) => {
  const known = values.filter((v) => v != null).map(Number);
  if (!best || known.length < 2) return [];
  const target = best === 'max' ? Math.max(...known) : Math.min(...known);
  return known.every((v) => v === target) ? [] : values.map((v) => v != null && Number(v) === target);
};

const VehicleComparison = () => {
  const { t } = useTranslation();
  const { formatPrice } = useCurrency();
  const { ids, comparisonVehicles: chosen, addToComparison, removeFromComparison, clearComparison, setComparison, isInComparison, canAddMore } = useComparison();
  const { vehicles, status, reload } = useCatalog();
  const scores = useMemo(() => scoreCatalog(vehicles), [vehicles]);
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState('');
  const [limit, setLimit] = useState(SHOWN);

  // un enlace compartido (?cars=1,2) define la comparación; después la dirección sigue lo elegido
  const [opened] = useState(() => (params.get('cars') || '').split(',').map(Number).filter(Number.isInteger).filter(Boolean));
  const [synced, setSynced] = useState(!opened.length);
  useEffect(() => { if (!synced) { setComparison(opened); setSynced(true); } }, [synced, opened, setComparison]);
  useEffect(() => {
    if (!synced) return;
    setParams(ids.length ? { cars: ids.join(',') } : {}, { replace: true });
  }, [ids, synced, setParams]);

  const options = useMemo(() => {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    return vehicles
      .filter((v) => v.isAvailable && words.every((w) => `${v.name} ${v.year} ${v.category}`.toLowerCase().includes(w)))
      .sort((a, b) => (scores.get(b.id).overall || 0) - (scores.get(a.id).overall || 0));
  }, [vehicles, text, scores]);

  const title = (v) => `${v.name} ${v.year}`;
  const rows = [
    { key: 'price', label: t('vehicle.price'), best: 'min', values: chosen.map((v) => v.price), show: chosen.map((v) => formatPrice(v.price)) },
    { key: 'category', label: t('vehicle.category'), values: [], show: chosen.map((v) => translateCategory(v.category, t)) },
    ...SPECS.map((s) => ({
      key: s.key, label: t(`specs.${s.key}`), best: s.best,
      values: chosen.map((v) => v.specs?.[s.key] ?? null),
      show: chosen.map((v) => (v.specs && s.show(v.specs[s.key], t)) || t('comparison.notAvailable')),
    })),
  ];

  return (
    <div className="vehicle-comparison">
      <div className="comparison-container">
        <div className="comparison-header">
          <div>
            <h1 className="comparison-title">{t('comparison.title')}</h1>
            <p className="comparison-subtitle">{t('comparison.subtitle')}</p>
          </div>
          <button className="btn-secondary" onClick={clearComparison} disabled={!ids.length}><Icon name="close" size={18} />{t('comparison.clearAll')}</button>
        </div>

        <div className="vehicles-row">
          {chosen.map((v) => (
            <div key={v.id} className="vehicle-card">
              <button className="remove-vehicle" aria-label={`${t('vehicle.removeCompare')}: ${title(v)}`} onClick={() => removeFromComparison(v.id)}><Icon name="close" size={18} /></button>
              <Link to={vehiclePath(v.id)}>
                <div className="vehicle-image"><CarPhoto vehicle={v} decorative /></div>
                <h2 className="vehicle-name">{title(v)}</h2>
              </Link>
              <span className="price-value">{formatPrice(v.price)}</span>
            </div>
          ))}
          {Array.from({ length: MAX_COMPARISON - chosen.length }, (_, i) => (
            <a key={i} className="empty-slot-card" href="#compare-options" onClick={(e) => { e.preventDefault(); document.getElementById('compare-search')?.focus(); }}>
              <Icon name="plus" size={32} /><span>{t('comparison.addVehicle')}</span>
            </a>
          ))}
        </div>

        {chosen.length > 0 && (
          <>
            <section className="comparison-section">
              <h2 className="section-title">{t('comparison.technicalSpecs')}</h2>
              <div className="comparison-table" role="table" aria-label={t('comparison.technicalSpecs')} style={{ '--cars': chosen.length }}>
                <div className="table-header" role="row">
                  <div role="columnheader">{t('comparison.specification')}</div>
                  {chosen.map((v) => <div key={v.id} role="columnheader">{title(v)}</div>)}
                </div>
                {rows.map((r) => {
                  const win = winners(r.values, r.best);
                  return (
                    <div key={r.key} className="table-row" role="row">
                      <div className="spec-label" role="rowheader">{r.label}</div>
                      {r.show.map((value, i) => (
                        <div key={chosen[i].id} role="cell" className={`spec-value ${win[i] ? 'is-best' : ''}`}>
                          {value}{win[i] && <span className="best-mark">{t('comparison.best')}</span>}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
              <p className="score-note">{t('details.specsNote')}</p>
            </section>

            <section className="comparison-section">
              <h2 className="section-title">{t('analysis.scoreTitle')}</h2>
              <div className="ratings-comparison">
                {['overall', ...SCORES].map((k) => (
                  <div key={k} className="rating-row">
                    <div className="rating-label">{t(`analysis.scores.${k}`)}</div>
                    <div className="rating-bars">
                      {chosen.map((v) => {
                        const n = scores.get(v.id)?.[k];
                        return (
                          <div key={v.id} className="rating-bar-container">
                            <div className="rating-bar"><div className="rating-fill" style={{ width: `${(n || 0) * 10}%` }} /></div>
                            <span className="rating-value" aria-label={title(v)}>{n == null ? '-' : decimal(n)}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              <p className="score-note">{t('analysis.howScored', { count: vehicles.length })}</p>
            </section>
          </>
        )}

        <section className="available-vehicles-section" id="compare-options">
          <div className="options-head">
            <h2 className="section-title">{t('comparison.availableVehicles')}</h2>
            <input id="compare-search" type="search" value={text} placeholder={t('search.searchPlaceholder')} aria-label={t('search.searchPlaceholder')} onChange={(e) => { setText(e.target.value); setLimit(SHOWN); }} />
          </div>
          {status === 'loading' && <Loading text={t('common.loadingVehicles')} />}
          {status === 'error' && <LoadError onRetry={reload} />}
          {status === 'ready' && !options.length && <p>{t('search.noResults')}</p>}
          <div className="vehicles-grid">
            {options.slice(0, limit).map((v) => {
              const on = isInComparison(v.id);
              return (
                <div key={v.id} className={`vehicle-option ${on ? 'in-comparison' : ''}`}>
                  <div className="vehicle-image"><CarPhoto vehicle={v} decorative /></div>
                  <div className="vehicle-info">
                    <h3 className="vehicle-name">{title(v)}</h3>
                    <p className="vehicle-score">{t('comparison.overallScore')} <span className="overall-score">{scores.get(v.id).overall == null ? '-' : decimal(scores.get(v.id).overall)}</span></p>
                    <button className="btn-primary" aria-pressed={on} disabled={!on && !canAddMore} onClick={() => (on ? removeFromComparison : addToComparison)(v.id)}>
                      {t(on ? 'vehicle.removeCompare' : 'comparison.addToComparison')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {options.length > limit && <button className="btn-secondary show-more" onClick={() => setLimit(limit + SHOWN)}>{t('common.showMore')}</button>}
          {options.length > 0 && <p className="more-link"><Link to={PATHS.search}>{t('comparison.goToCatalog')}</Link></p>}
        </section>
      </div>
    </div>
  );
};

export default VehicleComparison;
