import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './Header.css';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useComparison } from '../contexts/ComparisonContext';
import CurrencySelector from './CurrencySelector';
import Icon from './Icon';
import { PATHS } from '../paths';

export const Mark = () => (
  <svg viewBox="180 355 665 240" className="logo-mark" aria-hidden="true">
    <path d="M203 566c-8-24-12-52-12-76 60-42 130-46 190-48 40-22 70-44 108-62 90-26 180-6 246 46h76c10 50 24 88-24 130" fill="none" stroke="currentColor" strokeWidth="24" strokeLinejoin="round" />
    <path d="M262 565c-6-48 20-79 62-79h264c-52 56-104 66-190 79z" fill="currentColor" />
    <circle cx="705" cy="522" r="52" fill="none" stroke="currentColor" strokeWidth="24" />
  </svg>
);

const Header = ({ currentPage }) => {
  const { isAuthenticated, canSeeAdmin, loading, logout } = useAuth();
  const { ids } = useComparison();
  const { count } = useCart();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight * 0.7);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);

  const link = (page, label, count) => (
    <Link className="nav-link" to={PATHS[page]} aria-current={currentPage === page ? 'page' : undefined} onClick={() => setOpen(false)}>
      {label}{count > 0 && <span className="nav-count">{count}</span>}
    </Link>
  );

  return (
    <header className={`header ${currentPage === 'home' && !scrolled ? 'on-stage' : ''} ${open ? 'is-open' : ''}`}>
      <div className="header-container">
        <Link className="logo" to="/" onClick={() => setOpen(false)}><Mark /><span>AutoMatch</span></Link>
        <button className="menu-toggle" aria-expanded={open} aria-controls="main-nav" aria-label={t('home.menu')} onClick={() => setOpen(!open)}>
          <Icon name={open ? 'close' : 'menu'} size={24} />
        </button>
        <nav className="nav" id="main-nav">
          {link('search', t('nav.vehicles'))}
          {link('comparison', t('nav.compare'), ids.length)}
          {link('features', t('nav.features'))}
          {link('cart', t('nav.cart'), count)}
          {canSeeAdmin && link('admin', t('nav.admin'))}
          {isAuthenticated ? (
            <button className="nav-link" onClick={() => { logout(); setOpen(false); navigate('/'); }}>{t('nav.logout')}</button>
          ) : !loading && (
            <>{link('signup', t('nav.signup'))}{link('login', t('nav.login'))}</>
          )}
          <div className="header-controls">
            <CurrencySelector />
            <div className="language-selector" role="group" aria-label={t('language.selectLanguage')}>
              {['es', 'en'].map((l) => (
                <button key={l} aria-pressed={i18n.language?.startsWith(l)} onClick={() => i18n.changeLanguage(l)}>{l.toUpperCase()}</button>
              ))}
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
};

export default Header;
