import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './Differentiator.css';
import Icon from './Icon';
import CarPhoto from './CarPhoto';
import { useCatalog } from '../contexts/useCatalog';
import { PATHS, vehiclePath } from '../paths';
import { searchPath } from '../utils/searchQuery';
import { getMakes } from '../services/makeService';
import { useCurrency } from '../contexts/CurrencyContext';
import { useComparison } from '../contexts/ComparisonContext';
import { translateColor } from '../i18n/translateVehicleData';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const Differentiator = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { formatPrice } = useCurrency();
  const { setComparison } = useComparison();
  const { vehicles } = useCatalog();
  const root = useRef(null);
  const [makes, setMakes] = useState([]);

  useEffect(() => { getMakes().then(setMakes).catch(() => {}); }, []);

  const newest = useMemo(() => vehicles.filter((v) => v.isAvailable).sort((a, b) => b.year - a.year || b.id - a.id), [vehicles]);
  // un auto por modelo, los más nuevos primero
  const cars = useMemo(() => {
    const seen = new Set();
    return newest.filter((v) => !seen.has(v.name) && seen.add(v.name)).slice(0, 10);
  }, [newest]);
  // dos autos que se distinguen a simple vista y cuestan parecido: esa es la duda al comprar
  const pair = useMemo(() => {
    const rival = (a) => newest.find((b) => b.category !== a.category && b.brand !== a.brand && b.color !== a.color
      && Math.min(a.price, b.price) / Math.max(a.price, b.price) > 0.7);
    const first = newest.find(rival);
    return first ? [first, rival(first)] : newest.slice(0, 2);
  }, [newest]);
  const focus = cars.find((c) => !c.illustrated && !pair.includes(c)) || cars.find((c) => !pair.includes(c));
  const top = Math.max(...pair.map((c) => c.price), 1);

  useGSAP(() => {
    if (!cars.length) return undefined;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.duel-bar i', { scaleX: 0, transformOrigin: 'left', duration: 1.2, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '.duel', start: 'top 70%' } });
      gsap.from('.duel figure img', { scale: 1.25, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.duel', start: 'top 80%' } });
      gsap.fromTo('.sheet-photo', { clipPath: 'inset(0 0 0 38%)' }, { clipPath: 'inset(0 0 0 0%)', ease: 'none', scrollTrigger: { trigger: '.sheet', start: 'top 90%', end: 'top 30%', scrub: 0.5 } });
    });
    return () => mm.revert();
  }, { scope: root, dependencies: [cars.length], revertOnUpdate: true });

  const comparePair = () => {
    setComparison(pair.map((c) => c.id));
    navigate(PATHS.comparison);
  };

  return (
    <div className="how" ref={root}>
      <section className="how-intro wrap">
        <h2>{t('differentiator.title')}</h2>
        <p>{t('differentiator.subtitle')}</p>
      </section>

      <section className="how-search wrap">
        <div className="how-text">
          <h3>{t('differentiator.step1Title')}</h3>
          <p>{t('differentiator.step1Desc')}</p>
          <p className="how-hint">{t('differentiator.step1Cta')}</p>
        </div>
        <div className="makes">
          {makes.map((m) => <Link key={m.id} to={searchPath({ brands: [m.name] })}>{m.name}</Link>)}
        </div>
      </section>

      {pair.length === 2 && (
        <section className="how-duel">
          <div className="wrap">
            <div className="how-text">
              <h3>{t('differentiator.step2Title')}</h3>
              <p>{t('differentiator.step2Desc')}</p>
            </div>
            <div className="duel">
              {pair.map((c) => (
                <figure key={c.id}>
                  <div className="duel-photo"><CarPhoto vehicle={c} /></div>
                  <figcaption>{c.brand} {c.model} <span>{c.year}</span></figcaption>
                  <div className="duel-bar"><i style={{ width: `${(c.price / top) * 100}%` }} /></div>
                  <p className="duel-price">{formatPrice(c.price)}</p>
                </figure>
              ))}
            </div>
            <div className="duel-foot">
              <p>{t('home.priceDiff')}: <b>{formatPrice(Math.abs(pair[0].price - pair[1].price))}</b></p>
              <button className="btn-primary" onClick={comparePair}><Icon name="compare" />{t('differentiator.step2Cta')}</button>
            </div>
          </div>
        </section>
      )}

      {focus && (
        <section className="sheet">
          <div className="sheet-photo"><CarPhoto vehicle={focus} /></div>
          <div className="sheet-data">
            <h3>{t('differentiator.step3Title')}</h3>
            <p>{t('differentiator.step3Desc')}</p>
            <dl>
              <div><dt>{t('vehicle.model')}</dt><dd>{focus.brand} {focus.model}</dd></div>
              <div><dt>{t('vehicle.year')}</dt><dd>{focus.year}</dd></div>
              <div><dt>{t('vehicle.color')}</dt><dd>{translateColor(focus.color, t)}</dd></div>
              <div><dt>{t('vehicle.price')}</dt><dd>{formatPrice(focus.price)}</dd></div>
            </dl>
            <Link className="btn-secondary" to={`${PATHS.features}?car=${focus.id}`}>{t('differentiator.step3Cta')}</Link>
          </div>
        </section>
      )}

      {cars.length > 0 && (
        <section className="latest">
          <div className="wrap latest-head">
            <h2>{t('home.latest')}</h2>
            <Link className="btn-secondary" to={PATHS.search}>{t('home.seeAll', { count: vehicles.length })}</Link>
          </div>
          <div className="latest-row" tabIndex={0} role="region" aria-label={t('home.latest')}>
            {cars.map((c) => (
              <Link key={c.id} className="latest-car" to={vehiclePath(c.id)}>
                <span className="latest-photo"><CarPhoto vehicle={c} decorative /></span>
                <strong>{c.brand} {c.model}</strong>
                <span>{c.year}, {formatPrice(c.price)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default Differentiator;
