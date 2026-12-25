import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/*
 * Autos de vinish.dev (CC BY 4.0, ver CREDITS.txt en public/three/cars). Cada
 * archivo trae pocas piezas: pintura, vidrio, rejillas y «Solid», que reúne el
 * resto; su color, metal, brillo y luz van por vértice para dibujarlo de una vez.
 */
export const BODIES = ['sedan', 'suv', 'hatchback', 'pickup', 'coupe', 'convertible', 'van', 'sport'];

// la van es un microbús de 2,7 m de alto: se reduce para que quepa en el cuadro
const SCALE = { van: 0.72 };

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const files = new Map();
const load = (body) => {
  if (!files.has(body)) {
    const file = loader.loadAsync(`${import.meta.env.BASE_URL}three/cars/${body}.glb`);
    file.catch(() => files.delete(body));
    files.set(body, file);
  }
  return files.get(body);
};

const inject = (shader, changes) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec4 _surface;\nvarying vec4 vSurface;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurface = _surface;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSurface;');
  changes.forEach(([a, b]) => { shader.fragmentShader = shader.fragmentShader.replace(a, b); });
};

function materials() {
  const Paint = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.03, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 4 });
  const Solid = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
  Solid.onBeforeCompile = (s) => inject(s, [
    ['#include <roughnessmap_fragment>', 'float roughnessFactor = vSurface.y;'],
    ['#include <metalnessmap_fragment>', 'float metalnessFactor = vSurface.x;'],
    ['#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * vSurface.z;'],
  ]);
  // el vidrio deja ver el interior, pero sus reflejos conservan toda la fuerza
  const Glass = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, metalness: 0.1, roughness: 0.03, premultipliedAlpha: true });
  Glass.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <opaque_fragment>', 'gl_FragColor = vec4(totalDiffuse * diffuseColor.a + totalSpecular, min(1.0, diffuseColor.a + max(totalSpecular.r, max(totalSpecular.g, totalSpecular.b))));')
      .replace('#include <premultiplied_alpha_fragment>', '');
  };
  return { Paint, Solid, Glass };
}

/** Devuelve el auto con la carrocería pedida; `use` lo cambia por otro. */
export async function createCar(body) {
  const shared = materials();
  const group = new THREE.Group();
  const ready = new Map();
  let current;

  const prepare = async (name) => {
    if (ready.has(name)) return ready.get(name);
    const { scene } = await load(name);
    if (ready.has(name)) return ready.get(name);
    scene.rotation.y = Math.PI / 2; // el frente mira a +X
    scene.scale.setScalar(SCALE[name] ?? 1);
    const wheels = [];
    scene.traverse((o) => {
      if (/^Wheel_/.test(o.name)) wheels.push(o);
      if (!o.isMesh) return;
      const kind = o.material.name;
      if (shared[kind]) o.material = shared[kind];
      else o.material.vertexColors = true;
      o.castShadow = kind !== 'Glass';
      o.renderOrder = kind === 'Glass' ? 1 : 0;
    });
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    scene.position.x = -(box.min.x + box.max.x) / 2;
    const car = {
      name, scene, L: size.x, W: size.z, H: size.y,
      wheels: wheels.map((w) => ({ node: w, rest: w.quaternion.clone(), radius: (w.position.y || 0.34) * scene.scale.x, side: new THREE.Vector3(1, 0, 0).applyQuaternion(w.quaternion).x < 0 ? -1 : 1 })),
    };
    ready.set(name, car);
    return car;
  };

  const show = (car) => {
    if (current) group.remove(current.scene);
    current = car;
    group.add(car.scene);
  };
  show(await prepare(body));

  let angle = 0;
  const axis = new THREE.Vector3(1, 0, 0), turn = new THREE.Quaternion();
  return {
    group, prepare, show,
    get size() { return current; },
    setPaint(color, metal) { shared.Paint.color.copy(color); shared.Paint.metalness = metal; },
    roll(distance) {
      if (!distance) return;
      angle += distance;
      current.wheels.forEach(({ node, rest, radius, side }) => node.quaternion.copy(rest).multiply(turn.setFromAxisAngle(axis, (side * angle) / radius)));
    },
    dispose() {
      Object.values(shared).forEach((m) => m.dispose());
      ready.forEach(({ scene }) => scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }));
      ready.forEach((_, name) => files.delete(name));
    },
  };
}
