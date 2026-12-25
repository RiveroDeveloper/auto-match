import * as THREE from 'three';
import gsap from 'gsap';
import { createCar } from './car';
import { DEFAULT_BODY, DEFAULT_PAINT } from './options';

/** Los reflejos del estudio vienen ya calculados (ver bake.js). */
async function studioEnvironment() {
  const res = await fetch(`${import.meta.env.BASE_URL}three/studio.bin`);
  if (!res.ok) throw new Error(`studio.bin: ${res.status}`);
  const bytes = new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = bytes.length / 2;
  const one = THREE.DataUtils.toHalfFloat(1);
  const levels = [];
  for (let size = 256, i = 0, v = 0; size >= 8; size /= 2) {
    levels.push(Array.from({ length: 6 }, () => {
      const data = new Uint16Array(size * size * 4);
      for (let o = 0; o < data.length; i++) {
        v = (v + (bytes[i] << 8) + bytes[n + i]) & 0xffff;
        data[o++] = v; data[o++] = v; data[o++] = v; data[o++] = one;
      }
      return new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.HalfFloatType);
    }));
  }
  const tex = new THREE.CubeTexture(levels[0], THREE.CubeReflectionMapping, undefined, undefined, THREE.LinearFilter, THREE.LinearMipmapLinearFilter, THREE.RGBAFormat, THREE.HalfFloatType, 1, THREE.LinearSRGBColorSpace);
  tex.mipmaps = levels.slice(1).map((image) => ({ image }));
  tex.generateMipmaps = false;
  tex.isPMREMTexture = true;
  tex.needsUpdate = true;
  return tex;
}

function contactShadow() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const x = c.getContext('2d');
  x.filter = 'blur(20px)';
  x.fillStyle = 'rgba(0,0,0,.95)';
  x.beginPath(); x.roundRect(62, 72, 388, 112, 40); x.fill();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0.85 }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.004;
  return m;
}

/**
 * Prepara el estudio sin bloquear la página: devuelve la escena cuando ya está
 * compilada y con su primer cuadro dibujado.
 */
export async function createStage(canvas, { reducedMotion = false, body = DEFAULT_BODY } = {}) {
  const [environment, car] = await Promise.all([studioEnvironment(), createCar(body)]);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const full = Math.min(window.devicePixelRatio, 1.75);
  let ratio = full;
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // la comprobación obliga a esperar a la gráfica
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  scene.environment = environment;
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);

  const key = new THREE.DirectionalLight('#ffffff', 1.5);
  key.position.set(2.5, 7, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 14 });
  key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  scene.add(key);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.2 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // piso pulido: se dibuja el auto invertido y un velo le baja la fuerza
  const veil = new THREE.Scene();
  veil.add(new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
    color: '#000', opacity: 0.17, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.SrcAlphaFactor,
  })));

  const rig = new THREE.Group();
  const blob = contactShadow();
  // solo para el reflejo: tapa los bajos, que de otro modo dejan ver las ruedas del otro lado
  const belly = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#15181c' }));
  belly.position.y = 0.42; belly.visible = false;
  rig.add(car.group, blob, belly);
  scene.add(rig);

  const state = { yaw: -0.62, drag: 0, x: 0, drive: 0, metal: DEFAULT_PAINT.metal };
  const paint = new THREE.Color(DEFAULT_PAINT.hex);
  let dirty = true, visible = true, lastX = 0, raf = 0;

  const fit = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the longest body inside the frame on wide and narrow screens
    const dist = Math.max(10.2, 14.2 / camera.aspect);
    camera.position.set(0, 1.9 + dist * 0.045, dist);
    camera.lookAt(0, camera.aspect > 1.6 ? 0.95 : 0.72, 0);
    camera.updateProjectionMatrix();
    dirty = true;
  };
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  fit();

  const apply = () => {
    rig.rotation.y = state.yaw + state.drag;
    const x = state.x + state.drive;
    rig.position.set(Math.cos(rig.rotation.y) * x, 0, -Math.sin(rig.rotation.y) * x);
    car.roll(x - lastX); lastX = x;
    car.setPaint(paint, state.metal);
    belly.scale.set(car.size.L * 0.74, 0.24, car.size.W * 0.7);
    blob.scale.set(car.size.L * 1.3, car.size.W * 2, 1);
  };
  const draw = () => {
    apply();
    // reflejo: sin sombras ni suelo
    blob.visible = ground.visible = false;
    belly.visible = true;
    rig.scale.y = -1;
    renderer.autoClear = true;
    renderer.render(scene, camera);
    renderer.autoClear = false;
    renderer.render(veil, camera);
    renderer.clearDepth();
    rig.scale.y = 1;
    blob.visible = ground.visible = true;
    belly.visible = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  };

  // Si el equipo no llega a tiempo, baja la nitidez en movimiento y la recupera en reposo
  const setRatio = (r) => { ratio = r; renderer.setPixelRatio(r); fit(); };
  let before = 0, slow = 0, idle = 0;
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const gap = now - before; before = now;
    if (!visible) return;
    if (!dirty) {
      if (ratio < full && ++idle > 20) { setRatio(full); draw(); dirty = false; before = 0; }
      return;
    }
    if (idle === 0 && gap > 24 && gap < 200) slow++; else slow = Math.max(0, slow - 1);
    idle = 0;
    if (slow > 4 && ratio > 0.8) { setRatio(Math.max(0.8, ratio * 0.75)); slow = 0; }
    dirty = false;
    draw();
  };
  const touch = () => { dirty = true; };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; dirty = true; });
  io.observe(canvas);

  // drag to turn the car, on the canvas only
  let from = null;
  const down = (e) => { from = { x: e.clientX, d: state.drag }; canvas.setPointerCapture(e.pointerId); gsap.killTweensOf(state, 'drag'); };
  const move = (e) => { if (!from) return; state.drag = from.d + (e.clientX - from.x) * 0.008; touch(); };
  const up = () => { from = null; };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  const time = (s) => (reducedMotion ? 0 : s);
  let wanted = body;
  const fade = (to, seconds) => { canvas.style.transition = `opacity ${seconds}s`; canvas.style.opacity = to; return new Promise((ok) => { setTimeout(ok, seconds * 1000); }); };

  // los programas se compilan en paralelo; la página sigue respondiendo
  ground.visible = blob.visible = belly.visible = true;
  await renderer.compileAsync(scene, camera);
  await renderer.compileAsync(veil, camera);
  draw();
  dirty = false;
  raf = requestAnimationFrame(tick);

  return {
    state, touch,
    /** Descarga y prepara otro auto, y lo releva con un fundido mientras llega rodando. */
    async setBody(style) {
      wanted = style;
      if (style === car.size.name) { canvas.style.opacity = ''; return; }
      const next = await car.prepare(style);
      if (wanted !== style || !raf) return;
      await fade(0, time(0.18));
      if (wanted !== style || !raf) return;
      car.show(next);
      gsap.killTweensOf(state, 'x');
      gsap.fromTo(state, { x: reducedMotion ? 0 : -0.9 }, { x: 0, duration: time(1.1), ease: 'expo.out', onUpdate: touch });
      touch();
      draw();
      fade('', time(0.35));
    },
    preload(style) { car.prepare(style).catch(() => {}); },
    setPaint(hex, metal) {
      const c = new THREE.Color(hex);
      gsap.killTweensOf(paint);
      gsap.to(paint, { r: c.r, g: c.g, b: c.b, duration: time(0.7), ease: 'power2.out', onUpdate: touch });
      gsap.to(state, { metal, duration: time(0.7), onUpdate: touch });
    },
    turn(by) { gsap.to(state, { drag: state.drag + by, duration: time(0.7), ease: 'expo.out', onUpdate: touch, overwrite: 'auto' }); },
    dispose() {
      cancelAnimationFrame(raf); raf = 0; ro.disconnect(); io.disconnect();
      gsap.killTweensOf([state, paint]);
      canvas.style.opacity = canvas.style.transition = '';
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      car.dispose(); scene.environment.dispose(); renderer.dispose();
    },
  };
}
