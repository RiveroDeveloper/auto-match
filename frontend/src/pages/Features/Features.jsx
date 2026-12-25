import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import VehicleAnalysis from '../../components/VehicleAnalysis';
import Icon from '../../components/Icon';
import { LoadError, Loading } from '../../components/Status';
import { useCatalog } from '../../contexts/useCatalog';
import { PATHS } from '../../paths';
import './Features.css';

const CARDS = ['intelligentSearch', 'dataAnalysis', 'advancedComparison', 'personalizedRecommendations', 'reliableData', 'intuitiveInterface'];

const Features = () => {
  const { t } = useTranslation();
  const { vehicles, status, reload } = useCatalog();
  const [params, setParams] = useSearchParams();

  return (
    <div className="features-page">
      <div className="features-container">
        <div className="features-header">
          <h1 className="features-title">{t('featuresPage.title')}</h1>
          <p className="features-subtitle">{t('featuresPage.subtitle')}</p>
        </div>
        <div className="features-grid">
          {CARDS.map((k) => (
            <div key={k} className="feature-card">
              <h3 className="feature-title">{t(`featuresPage.${k}.title`)}</h3>
              <p className="feature-description">{t(`featuresPage.${k}.description`)}</p>
            </div>
          ))}
        </div>
        <div className="analysis-section">
          {status === 'loading' && <Loading text={t('common.loadingVehicles')} />}
          {status === 'error' && <LoadError onRetry={reload} />}
          {status === 'ready' && <VehicleAnalysis vehicles={vehicles} selectedId={Number(params.get('car'))} onSelect={(id) => setParams({ car: id }, { replace: true })} />}
        </div>
        <div className="features-cta">
          <div className="cta-content">
            <h2 className="cta-title">{t('featuresPage.cta.title')}</h2>
            <p className="cta-subtitle">{t('featuresPage.cta.subtitle')}</p>
            <div className="cta-buttons">
              <Link className="btn-primary" to={PATHS.search}><Icon name="search" />{t('featuresPage.cta.startSearch')}</Link>
              <Link className="btn-secondary" to={PATHS.comparison}><Icon name="compare" />{t('featuresPage.cta.compareVehicles')}</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Features;
