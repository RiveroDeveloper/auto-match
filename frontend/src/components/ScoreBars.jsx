import React from 'react';
import { useTranslation } from 'react-i18next';
import { decimal, SCORES } from '../utils/score';

const ScoreBars = ({ score }) => {
  const { t } = useTranslation();
  return SCORES.map((k) => (
    <div key={k} className="rating-item">
      <span className="rating-label">{t(`analysis.scores.${k}`)}</span>
      <div className="rating-bar"><div className="rating-fill" style={{ width: `${(score[k] || 0) * 10}%` }} /></div>
      <span className="rating-value">{score[k] == null ? '-' : decimal(score[k])}</span>
    </div>
  ));
};

export default ScoreBars;
