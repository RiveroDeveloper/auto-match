import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import SearchFilters from '../../components/SearchFilters';
import VehicleCard from '../../components/VehicleCard';
import Icon from '../../components/Icon';
import { LoadError } from '../../components/Status';
import { useCurrency } from '../../contexts/CurrencyContext';
import { searchVehicles } from '../../services/vehicleService';
import { getMakes } from '../../services/makeService';
import { getCategories } from '../../services/categoryService';
import toCardVehicle from '../../utils/toCardVehicle';
import { EMPTY, readFilters, writeFilters } from '../../utils/searchQuery';
import './SearchResults.css';

const PAGE = 12;
const SORT = {
  priceLow: (a, b) => a.price - b.price,
  priceHigh: (a, b) => b.price - a.price,
  yearNew: (a, b) => b.year - a.year,
};
const recent = new Map(); // últimas búsquedas, para volver atrás sin esperar
window.addEventListener('catalog-changed', () => recent.clear());

const SearchResults = () => {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { currency, waiting, canConvert, convert, toUsd } = useCurrency();
  const filters = useMemo(() => readFilters(params), [params]);
  const sortBy = SORT[params.get('sort')] ? params.get('sort') : 'bestMatch';
  const priceCurrency = canConvert(params.get('currency')) ? params.get('currency') : currency;
  const hasPrice = Boolean(filters.priceMin || filters.priceMax);

  // lo que entiende la API; los precios siempre van en USD
  const query = useMemo(() => {
    if (hasPrice && waiting) return null;
    const usd = (v, round) => {
      const n = v && Number(v) >= 0 ? toUsd(Number(v), priceCurrency) : null;
      return n == null ? undefined : round(n);
    };
    return JSON.stringify({
      search: filters.search.trim() || undefined, brands: filters.brands, color: filters.color || undefined,
      category_id: filters.category || undefined, year_from: filters.yearFrom || undefined, year_to: filters.yearTo || undefined,
      price_min: usd(filters.priceMin, Math.floor), price_max: usd(filters.priceMax, Math.ceil),
    });
  }, [filters, hasPrice, waiting, priceCurrency, toUsd]);

  const [vehicles, setVehicles] = useState(() => recent.get(query) || []);
  const [status, setStatus] = useState(() => (recent.has(query) ? 'ready' : 'loading'));
  const [makes, setMakes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [attempt, setAttempt] = useState(0);
  const top = useRef(null);
  const first = useRef(true);

  useEffect(() => {
    getMakes().then(setMakes).catch(() => {});
    getCategories().then(setCategories).catch(() => {});
  }, [attempt]);

  useEffect(() => {
    if (query === null) return undefined;
    if (recent.has(query)) { setVehicles(recent.get(query)); setStatus('ready'); first.current = false; return undefined; }
    const abort = new AbortController();
    // se espera a que termine de escribir, salvo en la primera carga
    const wait = setTimeout(async () => {
      setStatus((s) => (s === 'ready' ? 'updating' : 'loading'));
      try {
        const found = (await searchVehicles(JSON.parse(query), abort.signal)).map(toCardVehicle);
        if (recent.size > 20) recent.clear();
        recent.set(query, found);
        setVehicles(found);
        setStatus('ready');
      } catch {
        if (!abort.signal.aborted) setStatus('error');
      }
    }, first.current ? 0 : 280);
    first.current = false;
    return () => { clearTimeout(wait); abort.abort(); };
  }, [query, attempt]);

  // al cambiar de moneda, los límites escritos se convierten a la nueva
  useEffect(() => {
    if (!hasPrice || waiting || priceCurrency === currency) return;
    const move = (v) => (v ? String(convert(Number(v), priceCurrency)) : '');
    setParams(writeFilters({ ...filters, priceMin: move(filters.priceMin), priceMax: move(filters.priceMax) }, { currency, sort: params.get('sort'), page: Number(params.get('page')) }), { replace: true });
  }, [currency, waiting, priceCurrency, hasPrice, filters, params, convert, setParams]);

  const update = (next, extra = {}) => setParams(writeFilters(next, { currency: priceCurrency, sort: params.get('sort'), ...extra }), { replace: true });
  const setFilters = (next) => update(next);

  const sorted = useMemo(() => (SORT[sortBy] ? [...vehicles].sort((a, b) => b.isAvailable - a.isAvailable || SORT[sortBy](a, b)) : vehicles), [vehicles, sortBy]);
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE));
  const page = Math.min(pages, Math.max(1, parseInt(params.get('page'), 10) || 1));
  const shown = sorted.slice((page - 1) * PAGE, page * PAGE);

  const goTo = (n) => {
    setParams(writeFilters(filters, { currency: priceCurrency, sort: params.get('sort'), page: n }));
    top.current?.scrollIntoView({ block: 'start' });
  };

  return (
    <div className="search-results">
      <div className="search-results-container wrap">
        <aside className="search-sidebar">
          <SearchFilters
            filters={filters}
            currency={priceCurrency}
            onFilterChange={(key, value) => setFilters({ ...filters, [key]: value })}
            onClear={() => setFilters(EMPTY)}
            makes={makes}
            categories={categories}
          />
        </aside>

        <main className="search-main" ref={top}>
          <div className="results-header">
            <h1 aria-live="polite">{status === 'loading' || status === 'error' ? t(status === 'error' ? 'nav.vehicles' : 'common.loadingVehicles') : t('search.showing', { count: sorted.length })}</h1>
            <label className="sort-control">
              <span>{t('search.sortBy')}</span>
              <select value={sortBy} onChange={(e) => update(filters, { sort: e.target.value === 'bestMatch' ? null : e.target.value })}>
                {['bestMatch', 'priceLow', 'priceHigh', 'yearNew'].map((k) => <option key={k} value={k}>{t(`search.${k}`)}</option>)}
              </select>
            </label>
          </div>

          {status === 'error' && <LoadError onRetry={() => { setStatus('loading'); setAttempt((n) => n + 1); }} />}

          {status !== 'error' && (
            <div className={`vehicles-grid ${status === 'updating' ? 'is-updating' : ''}`}>
              {status === 'loading'
                ? Array.from({ length: 6 }, (_, i) => <div key={i} className="card-skeleton"><i /><i /><i /></div>)
                : shown.map((v) => <VehicleCard key={v.id} vehicle={v} />)}
            </div>
          )}

          {status === 'ready' && sorted.length === 0 && (
            <div className="no-results">
              <h2>{t('search.noResults')}</h2>
              <p>{t('search.noResultsDesc')}</p>
              <button className="btn-primary" onClick={() => setFilters(EMPTY)}>{t('common.clearFilters')}</button>
            </div>
          )}

          {status !== 'error' && pages > 1 && (
            <nav className="pagination" aria-label={t('search.pageOf', { page, pages })}>
              <button disabled={page === 1} onClick={() => goTo(page - 1)}><Icon name="prev" size={18} />{t('common.previous')}</button>
              <span>{t('search.pageOf', { page, pages })}</span>
              <button disabled={page === pages} onClick={() => goTo(page + 1)}>{t('common.next')}<Icon name="next" size={18} /></button>
            </nav>
          )}
        </main>
      </div>
    </div>
  );
};

export default SearchResults;
