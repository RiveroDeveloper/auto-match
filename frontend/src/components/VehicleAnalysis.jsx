import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './VehicleAnalysis.css';
import CarPhoto from './CarPhoto';
import Icon from './Icon';
import ScoreBars from './ScoreBars';
import { CompareButton } from './VehicleActions';
import notify from '../utils/notify';
import apiError from '../utils/apiError';
import { useCurrency } from '../contexts/CurrencyContext';
import { downloadReport } from '../services/vehicleService';
import { decimal, describe, scoreCatalog } from '../utils/score';
import { vehiclePath } from '../paths';

const VehicleAnalysis = ({ vehicles, selectedId, onSelect }) => {
  const { t } = useTranslation();
  const { formatPrice } = useCurrency();
  const [downloading, setDownloading] = useState(false);
  const scores = useMemo(() => scoreCatalog(vehicles), [vehicles]);
  const best = useMemo(() => {
    const seen = new Set();
    return vehicles
      .filter((v) => v.isAvailable && scores.get(v.id).overall != null)
      .sort((a, b) => scores.get(b.id).overall - scores.get(a.id).overall)
      .filter((v) => !seen.has(v.name) && seen.add(v.name))
      .slice(0, 8);
  }, [vehicles, scores]);
  const byName = useMemo(() => [...vehicles].sort((a, b) => a.name.localeCompare(b.name) || b.year - a.year), [vehicles]);
  const vehicle = vehicles.find((v) => v.id === selectedId) || best[0] || vehicles[0];
  if (!vehicle) return null;
  const score = scores.get(vehicle.id);
  const { facts, uses } = describe(vehicle, score, vehicles);

  const save = async () => {
    setDownloading(true);
    try {
      await downloadReport(vehicle);
    } catch (error) {
      notify(apiError(error, t), 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section className="vehicle-analysis">
      <h2 className="analysis-title">{t('analysis.title')}</h2>
      <p className="analysis-subtitle">{t('analysis.subtitle')}</p>
      <label className="analysis-pick">
        <span>{t('analysis.selectVehicle')}</span>
        <select value={vehicle.id} onChange={(e) => onSelect(Number(e.target.value))}>
          {byName.map((v) => <option key={v.id} value={v.id}>{v.name} {v.year}, {formatPrice(v.price)}</option>)}
        </select>
      </label>
      <h3 className="selection-title">{t('analysis.best')}</h3>
      <div className="analysis-vehicles-grid">
        {best.map((v) => (
          <button key={v.id} aria-pressed={vehicle.id === v.id} className="analysis-vehicle-card-compact" onClick={() => onSelect(v.id)}>
            <span className="compact-image-wrapper"><CarPhoto vehicle={v} decorative /></span>
            <span className="compact-info-wrapper">
              <strong className="compact-vehicle-name">{v.name} {v.year}</strong>
              <span>{t('analysis.overallScore')}</span><span className="compact-overall-score">{decimal(scores.get(v.id).overall)}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="analysis-results">
        <div className="selected-vehicle-info">
          <div className="selected-photo"><CarPhoto vehicle={vehicle} /></div>
          <div className="analysis-header-info">
            <h3><Link to={vehiclePath(vehicle.id)}>{vehicle.name} {vehicle.year}</Link></h3>
            <p>{formatPrice(vehicle.price)}</p>
          </div>
          {score.overall != null && <p className="analysis-overall"><b>{decimal(score.overall)}</b><span>{t('analysis.scores.overall')}</span></p>}
        </div>
        <div className="analysis-scores"><ScoreBars score={score} /></div>
        <p className="score-note">{t('analysis.howScored', { count: vehicles.length })}</p>
        <div className="insights-grid">
          <div>
            <h4 className="card-title">{t('analysis.keyInsights')}</h4>
            <ul>{facts.map(([k, values]) => <li key={k} className="insight-item">{t(`analysis.facts.${k}`, values)}</li>)}</ul>
          </div>
          <div>
            <h4 className="card-title">{t('details.idealFor')}</h4>
            <ul>{uses.map((u) => <li key={u} className="insight-item">{t(`analysis.uses.${u}`)}</li>)}</ul>
          </div>
        </div>
        <div className="analysis-actions">
          <CompareButton vehicle={vehicle} className="btn-primary" />
          <button className="btn-secondary" onClick={save} disabled={downloading}><Icon name="download" />{t(downloading ? 'common.loading' : 'analysis.saveAnalysis')}</button>
        </div>
      </div>
    </section>
  );
};

export default VehicleAnalysis;
