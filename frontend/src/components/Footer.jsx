import React from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { PATHS } from '../paths';
import { Mark } from './Header';
import './Footer.css';

const Footer = () => {
  const { t } = useTranslation();
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-brand"><Mark /><p>{t('home.footer')}</p></div>
        <nav aria-label="AutoMatch">
          {[['search', 'nav.vehicles'], ['comparison', 'nav.compare'], ['features', 'nav.features'], ['cart', 'nav.cart']].map(([p, k]) => (
            <Link key={p} to={PATHS[p]}>{t(k)}</Link>
          ))}
        </nav>
        <p className="footer-credit">
          <Trans i18nKey="home.models">
            Autos 3D de <a href="https://vinish.dev/free-3d-models/" target="_blank" rel="noreferrer">vinish.dev</a>, recoloreados y simplificados (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>).
          </Trans>
        </p>
      </div>
    </footer>
  );
};

export default Footer;
