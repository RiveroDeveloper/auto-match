/*
 * Solo para regenerar archivos, la web no lo importa. Calcular los reflejos del
 * estudio al vuelo congelaba la página varios segundos, así que van guardados
 * en public/three/studio.bin: un cubo de 256 px con sus 6 niveles, en gzip.
 */
import * as THREE from 'three';

/** A small photo studio: long soft boxes give the paint its highlights. */
export function bakeStudio(renderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0.2, 0.205, 0.215);
  const panel = (w, h, x, y, z, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(16, 1.6, 0, 9, 2.4, 3.4);
  panel(14, 0.9, 0, 4.4, 9, 4);
  panel(14, 1.1, 0, 4.2, -9, 4);
  panel(3, 6, 11, 3, 3, 2.6);
  panel(3, 6, -11, 3, -3, 2.2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.12, 0.12, 0.13) }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -2.4; s.add(floor);
  const gen = new THREE.PMREMGenerator(renderer);
  const target = gen.fromScene(s, 0.02);
  // se lee cada cara y nivel con un plano; el gris es neutro, basta un canal
  const material = new THREE.ShaderMaterial({
    uniforms: { map: { value: target.texture }, face: { value: 0 }, lod: { value: 0 }, size: { value: 1 } },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform samplerCube map; uniform int face; uniform float lod, size;
      void main(){
        vec2 q = gl_FragCoord.xy / size * 2.0 - 1.0;
        vec3 d = face == 0 ? vec3(1.0, -q.y, -q.x) : face == 1 ? vec3(-1.0, -q.y, q.x) : face == 2 ? vec3(q.x, 1.0, q.y)
          : face == 3 ? vec3(q.x, -1.0, -q.y) : face == 4 ? vec3(q.x, -q.y, 1.0) : vec3(-q.x, -q.y, -1.0);
        d.x = -d.x; // three invierte x en los cubos que no vienen de un render
        gl_FragColor = textureLod(map, d, lod);
      }`,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const out = [];
  for (let lod = 0, size = 256; size >= 8; lod++, size /= 2) {
    const copy = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, depthBuffer: false });
    const px = new Uint16Array(size * size * 4);
    for (let face = 0; face < 6; face++) {
      Object.assign(material.uniforms.face, { value: face });
      material.uniforms.lod.value = lod; material.uniforms.size.value = size;
      renderer.setRenderTarget(copy);
      renderer.render(quad, new THREE.Camera());
      renderer.readRenderTargetPixels(copy, 0, 0, size, size, px);
      for (let i = 0; i < size * size; i++) out.push(px[i * 4 + 1]);
    }
    copy.dispose();
  }
  // diferencias entre vecinos, con los bytes altos y bajos por separado: comprime mucho mejor
  const bytes = new Uint8Array(out.length * 2);
  let last = 0;
  out.forEach((v, i) => { const d = (v - last) & 0xffff; bytes[i] = d >> 8; bytes[out.length + i] = d & 255; last = v; });
  return bytes;
}
