import React, { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Header from './components/Header';
import Hero from './components/Hero';
import Differentiator from './components/Differentiator';
import Footer from './components/Footer';
import ErrorBoundary from './components/ErrorBoundary';
import { Loading } from './components/Status';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { ComparisonProvider } from './contexts/ComparisonContext';
import { ServicesProvider } from './contexts/ServicesContext';
import { CurrencyProvider } from './contexts/CurrencyContext';
import { PATHS } from './paths';
import './App.css';

// Cada pantalla se descarga cuando se visita
const SearchResults = lazy(() => import('./pages/SearchResults/SearchResults'));
const VehicleDetails = lazy(() => import('./pages/VehicleDetails/VehicleDetails'));
const VehicleComparison = lazy(() => import('./pages/VehicleComparison/VehicleComparison'));
const Features = lazy(() => import('./pages/Features/Features'));
const Signup = lazy(() => import('./pages/AuthPages/Signup/Signup'));
const Login = lazy(() => import('./pages/AuthPages/Login/Login'));
const CartPage = lazy(() => import('./pages/CartPage/CartPage'));
const Admin = lazy(() => import('./pages/Admin/Admin'));

const TITLES = { home: 'hero.title', search: 'nav.vehicles', comparison: 'comparison.title', features: 'nav.features', cart: 'cart.title', admin: 'admin.title', login: 'auth.login', signup: 'auth.createAccount' };

/** Al entrar a una pantalla se empieza arriba; al volver Atrás, donde se estaba. */
const useScroll = () => {
  const { key, pathname } = useLocation();
  const type = useNavigationType();
  useEffect(() => {
    window.history.scrollRestoration = 'manual';
  }, []);
  useEffect(() => {
    const y = type === 'POP' ? Number(sessionStorage.getItem(`scroll:${key}`)) || 0 : 0;
    let raf = 0;
    const start = performance.now();
    // el contenido puede tardar un instante en tener su alto definitivo
    const settle = () => {
      window.scrollTo({ top: y, behavior: 'instant' });
      if (Math.abs(window.scrollY - y) > 2 && performance.now() - start < 1200) raf = requestAnimationFrame(settle);
    };
    settle();
    const stop = () => cancelAnimationFrame(raf);
    window.addEventListener('wheel', stop, { passive: true, once: true });
    window.addEventListener('touchstart', stop, { passive: true, once: true });
    return () => { stop(); window.removeEventListener('wheel', stop); window.removeEventListener('touchstart', stop); };
  // cambiar filtros en la misma pantalla no debe mover la página
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  useEffect(() => {
    let timer;
    const save = () => { clearTimeout(timer); timer = setTimeout(() => sessionStorage.setItem(`scroll:${key}`, window.scrollY), 100); };
    window.addEventListener('scroll', save, { passive: true });
    return () => { clearTimeout(timer); window.removeEventListener('scroll', save); };
  }, [key]);
};

const Home = () => (
  <>
    <Hero />
    <Differentiator />
  </>
);

const NotFound = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <div className="wrap no-results">
      <h1>{t('errors.pageNotFound')}</h1>
      <button className="btn-primary" onClick={() => navigate(PATHS.search)}>{t('home.goCatalog')}</button>
    </div>
  );
};

function AppContent() {
  const { pathname } = useLocation();
  const { t, i18n } = useTranslation();
  const page = Object.keys(PATHS).find((p) => PATHS[p] === pathname.replace(/(.)\/$/, '$1')) || (pathname.startsWith(`${PATHS.search}/`) ? 'details' : 'missing');
  useScroll();

  useEffect(() => {
    document.documentElement.lang = i18n.resolvedLanguage || 'es';
    if (TITLES[page]) document.title = `${t(TITLES[page])} | AutoMatch`;
  }, [page, t, i18n.resolvedLanguage]);

  return (
    <div className={`App page-${page}`}>
      <Header currentPage={page} />
      <div className="page" key={pathname}>
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<div className="wrap page-loading"><Loading /></div>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path={PATHS.search} element={<SearchResults />} />
              <Route path={`${PATHS.search}/:id`} element={<VehicleDetails />} />
              <Route path={PATHS.comparison} element={<VehicleComparison />} />
              <Route path={PATHS.features} element={<Features />} />
              <Route path={PATHS.cart} element={<CartPage />} />
              <Route path={PATHS.login} element={<Login />} />
              <Route path={PATHS.signup} element={<Signup />} />
              <Route path={PATHS.admin} element={<Admin />} />
              <Route path="/index.html" element={<Navigate to="/" replace />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </div>
      <Footer />
    </div>
  );
}

const App = () => (
  <ErrorBoundary>
    <ServicesProvider>
      <AuthProvider>
        <CurrencyProvider>
          <CartProvider>
            <ComparisonProvider>
              <AppContent />
            </ComparisonProvider>
          </CartProvider>
        </CurrencyProvider>
      </AuthProvider>
    </ServicesProvider>
  </ErrorBoundary>
);

export default App;
