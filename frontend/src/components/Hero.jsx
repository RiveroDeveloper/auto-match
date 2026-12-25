import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Icon from './Icon';
import { useCurrency } from '../contexts/CurrencyContext';
import { searchPath } from '../utils/searchQuery';
import { translateCategory } from '../i18n/translateVehicleData';
import { getMakes } from '../services/makeService';
import { getCategories } from '../services/categoryService';
import { PAINTS, DEFAULT_BODY, DEFAULT_PAINT, bodyForCategory } from '../three/options';
import './Hero.css';

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Tramos redondos en cada moneda
const BUDGETS = { COP: [30e6, 50e6, 70e6, 100e6], USD: [7000, 12000, 18000, 25000], EUR: [6000, 11000, 16000, 22000] };

const Hero = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currency, format } = useCurrency();
  const root = useRef(null);
  const canvas = useRef(null);
  const stage = useRef(null);
  const [ready, setReady] = useState(false);
  const [makes, setMakes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [data, setData] = useState({ brand: '', model: '', budget: '', category: '', color: '' });

  const paint = PAINTS.find((p) => p.value === data.color) || DEFAULT_PAINT;
  const category = categories.find((c) => String(c.id) === data.category);
  const body = category ? bodyForCategory(category.name) : DEFAULT_BODY;
  // mientras no hay 3D la imagen fija también responde a la carrocería y el color
  const still = `${import.meta.env.BASE_URL}cars/${body === DEFAULT_BODY && paint === DEFAULT_PAINT ? 'hero' : `${body}-${paint.value.toLowerCase()}`}.webp`;
  const steps = BUDGETS[currency];

  useEffect(() => {
    getMakes().then(setMakes).catch((e) => console.error('Error loading makes:', e));
    getCategories().then(setCategories).catch((e) => console.error('Error loading categories:', e));
  }, []);

  // La foto fija aparece al instante; el 3D se prepara aparte y la releva cuando está listo
  useEffect(() => {
    let alive = true;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = () => import('../three/stage')
      .then(({ createStage }) => (alive ? createStage(canvas.current, { reducedMotion }) : null))
      .then((made) => {
        if (!made) return;
        if (!alive) { made.dispose(); return; }
        stage.current = made;
        setReady(true);
      })
      .catch((e) => console.warn('Portada sin 3D, queda la imagen fija:', e.message));
    // primero se pinta la página y termina la animación de entrada
    const timer = setTimeout(start, reducedMotion ? 0 : 500);
    return () => { alive = false; clearTimeout(timer); stage.current?.dispose(); stage.current = null; };
  }, []);

  useEffect(() => { if (ready) stage.current?.setBody(body).catch(() => {}); }, [ready, body]);
  useEffect(() => { if (ready) stage.current?.setPaint(paint.hex, paint.metal); }, [ready, paint]);

  // el fondo del estudio se tiñe apenas con el color del auto
  useEffect(() => {
    document.documentElement.style.setProperty('--stage', paint.stage);
  }, [paint]);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.hero-word > span', { yPercent: 105, duration: 1.1, ease: 'expo.out', stagger: 0.09 });
      gsap.from('.hero-console', { y: 48, duration: 1, delay: 0.25, ease: 'expo.out' });
      const s = { v: 0 };
      gsap.to(s, {
        v: 1, ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom 15%', scrub: 0.6 },
        onUpdate: () => { if (stage.current) { stage.current.state.drive = s.v * 7; stage.current.touch(); } },
      });
      gsap.to('.hero-title', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true } });
    });
    return () => mm.revert();
  }, { scope: root });

  const set = (field) => (e) => setData((d) => ({ ...d, [field]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    const [min, max] = data.budget ? data.budget.split('-') : [];
    navigate(searchPath({
      brands: data.brand ? [data.brand] : [], search: data.model, category: data.category, color: data.color,
      priceMin: min, priceMax: max, currency,
    }));
  };
  // los tramos cambian con la moneda: el elegido ya no aplica
  useEffect(() => { setData((d) => ({ ...d, budget: '' })); }, [currency]);

  return (
    <section className="hero" ref={root}>
      <div className="hero-copy">
        <h1 className="hero-title" aria-label={t('hero.title')}>
          {t('hero.title').split(' ').map((w, i) => (
            <span className="hero-word" key={i} aria-hidden="true"><span>{w}</span></span>
          ))}
        </h1>
        <p className="hero-subtitle">{t('hero.subtitle')}</p>
      </div>

      <div className="hero-stage">
        <div className={`hero-car ${ready ? 'is-live' : ''}`} role="img" aria-label={t('hero.carAlt')}>
          <img src={still} alt="" width="1500" height="750" fetchPriority="high" />
          <canvas ref={canvas} />
        </div>
        <div className="hero-turn" inert={!ready} style={{ opacity: ready ? 1 : 0 }}>
          <button type="button" aria-label={t('hero.turnLeft')} onClick={() => stage.current?.turn(-0.6)}><Icon name="left" /></button>
          <span>{t('hero.stageHint')}</span>
          <button type="button" aria-label={t('hero.turnRight')} onClick={() => stage.current?.turn(0.6)}><Icon name="right" /></button>
        </div>
      </div>

      <form className="hero-console" onSubmit={submit}>
        <div className="hero-shape">
          <fieldset className="pick-body">
            <legend>{t('hero.bodyLabel')}</legend>
            <div className="pick-row">
              {[{ id: '', name: t('hero.anyBody') }, ...categories].map((c) => (
                <label key={c.id} onPointerEnter={() => stage.current?.preload(c.id ? bodyForCategory(c.name) : DEFAULT_BODY)}>
                  <input type="radio" name="category" value={c.id} checked={data.category === String(c.id)} onChange={set('category')} />
                  <span>{c.id ? translateCategory(c.name, t) : c.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="pick-color">
            <legend>{t('hero.colorLabel')}: <b>{data.color ? t(paint.label) : t('hero.anyColor')}</b></legend>
            <div className="pick-row">
              <label className="any" title={t('hero.anyColor')}>
                <input type="radio" name="color" value="" checked={data.color === ''} onChange={set('color')} aria-label={t('hero.anyColor')} />
                <span />
              </label>
              {PAINTS.map((p) => (
                <label key={p.value} title={t(p.label)}>
                  <input type="radio" name="color" value={p.value} checked={data.color === p.value} onChange={set('color')} aria-label={t(p.label)} />
                  <span style={{ background: p.hex }} />
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="hero-fields">
          <label>
            <span>{t('hero.brandLabel')}</span>
            <select value={data.brand} onChange={set('brand')}>
              <option value="">{t('hero.anyBrand')}</option>
              {makes.map((m) => <option key={m.id} value={m.name}>{m.name}</option>)}
            </select>
          </label>
          <label>
            <span>{t('hero.modelLabel')}</span>
            <input type="text" placeholder={t('hero.modelPlaceholder')} value={data.model} onChange={set('model')} />
          </label>
          <label>
            <span>{t('hero.budgetLabel')}</span>
            <select value={data.budget} onChange={set('budget')}>
              <option value="">{t('hero.budgetPlaceholder')}</option>
              <option value={`-${steps[0]}`}>{t('hero.upTo', { max: format(steps[0]) })}</option>
              {steps.slice(1).map((max, i) => (
                <option key={max} value={`${steps[i]}-${max}`}>{`${format(steps[i])} - ${format(max)}`}</option>
              ))}
              <option value={`${steps.at(-1)}-`}>{t('hero.moreThan', { min: format(steps.at(-1)) })}</option>
            </select>
          </label>
          <button type="submit" className="btn-primary"><Icon name="search" />{t('hero.findButton')}</button>
        </div>
      </form>
    </section>
  );
};

export default Hero;
