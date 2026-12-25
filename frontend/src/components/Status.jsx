import React from 'react';
import { useTranslation } from 'react-i18next';

export const Loading = ({ text }) => {
  const { t } = useTranslation();
  return <div className="loading-spinner" role="status"><div className="spinner" /><p>{text || t('common.loading')}</p></div>;
};

export const LoadError = ({ onRetry }) => {
  const { t } = useTranslation();
  return (
    <div className="no-results" role="alert">
      <h2>{t('errors.network')}</h2>
      <button className="btn-primary" onClick={onRetry}>{t('common.retry')}</button>
    </div>
  );
};
