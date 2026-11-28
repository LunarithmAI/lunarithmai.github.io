import * as THREE from './vendor/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const TAU = Math.PI * 2;
const vec = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const surface = (color, metalness = 0.4, roughness = 0.3, options = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness, ...options });

function mesh(parent, geometry, material, position) {
  const object = new THREE.Mesh(geometry, material);
  if (position) object.position.copy(position);
  parent.add(object);
  return object;
}

function studioReflection(renderer) {
  // A panoramic studio lighting rig with long strip lights and two cool reflectors.
  const width = 256, height = 128;
  const data = new Uint16Array(width * height * 4);
  const panels = [
    [0.17, 0.66, 0.028, 0.17, 8.2, 0.88, 0.92, 1],
    [0.59, 0.62, 0.055, 0.16, 8.7, 1, 0.98, 0.95],
    [0.85, 0.50, 0.019, 0.18, 6.0, 0.55, 0.66, 1],
    [0.43, 0.28, 0.12, 0.026, 2.7, 0.45, 0.44, 1],
    [0.45, 0.86, 0.20, 0.045, 7.2, 1, 0.98, 0.94]
  ];
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const u = column / width, v = row / height;
      const color = [0.035, 0.045, 0.075];
      for (const [x, y, w, h, intensity, r, g, b] of panels) {
        const du = Math.min(Math.abs(u - x), 1 - Math.abs(u - x)) / w;
        const dv = Math.abs(v - y) / h;
        const light = intensity * Math.exp(-(du ** 4 + dv ** 4));
        color[0] += light * r; color[1] += light * g; color[2] += light * b;
      }
      const base = (row * width + column) * 4;
      for (let i = 0; i < 3; i++) data[base + i] = THREE.DataUtils.toHalfFloat(color[i]);
      data[base + 3] = THREE.DataUtils.toHalfFloat(1);
    }
  }
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  const generator = new THREE.PMREMGenerator(renderer);
  const environment = generator.fromEquirectangular(texture);
  generator.dispose();
  texture.dispose();
  return environment;
}

function parametricGeometry(rows, columns, sample) {
  const position = [];
  const indices = [];
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= columns; col++) {
      const p = sample(row / rows, col / columns);
      position.push(p.x, p.y, p.z);
      if (row < rows && col < columns) {
        const a = row * (columns + 1) + col;
        const b = a + columns + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function crescent() {
  const object = new THREE.Group();
  const tip = vec(0.52, 1.56), horn = vec(1.33, -0.65);
  const outer = new THREE.CubicBezierCurve3(tip, vec(-2.10, 1.10), vec(-1.72, -2.42), horn);
  const inner = new THREE.CubicBezierCurve3(tip, vec(-0.94, 0.92), vec(-0.80, -1.70), horn);
  const metal = surface(0xbfc7dd, 0.96, 0.225, {side: THREE.DoubleSide});
  const body = parametricGeometry(94, 40, (u, v) => {
    const out = outer.getPoint(u), inside = inner.getPoint(u), angle = TAU * v;
    const point = out.lerp(inside, 0.5 + 0.5 * Math.cos(angle));
    point.z = 0.32 * Math.pow(Math.sin(Math.PI * u), 0.84) * Math.sin(angle);
    return point;
  });
  mesh(object, body, metal);
  const orbit = new THREE.Group();
  orbit.name = 'Lunar orbit';
  orbit.rotation.order = 'ZXY';
  orbit.rotation.set(1.32, 0, 0.36, 'ZXY');
  object.add(orbit);
  const ring = surface(0xc1beff, 0.54, 0.20, { emissive: 0x6663d4, emissiveIntensity: 0.55 });
  mesh(orbit, new THREE.TorusGeometry(1.81, 0.0115, 8, 160), ring);
  const gem = mesh(orbit, new THREE.OctahedronGeometry(0.051), surface(0xf2eeff, 0.3, 0.1,
    {emissive: 0xb4adff, emissiveIntensity: 0.6}), vec(1.74, 0.498));
  gem.scale.set(1.1, 2.3, 0.9);
  object.rotation.set(-0.08, -0.20, -0.06);
  return object;
}

function pebbles() {
  const object = new THREE.Group();
  const stones = [
    [1.20, 0.43, 0.81, 0.00, -0.73, 0x665f93, -0.08],
    [0.91, 0.36, 0.70, -0.10, -0.04, 0xa198c9, 0.12],
    [0.71, 0.325, 0.57, 0.09, 0.56, 0xc8afd7, -0.13],
    [0.46, 0.24, 0.40, -0.06, 1.06, 0xe2cfe6, 0.1]
  ];
  for (const [w, h, d, x, y, color, tilt] of stones) {
    const geometry = new THREE.SphereGeometry(1, 48, 32);
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const px = positions.getX(i), py = positions.getY(i), pz = positions.getZ(i);
      const irregularity = 1 + 0.065 * px * pz + 0.044 * py * Math.cos(px * 4);
      positions.setXYZ(i, px * w * irregularity, py * h * irregularity, pz * d * irregularity);
    }
    geometry.computeVertexNormals();
    const stone = mesh(object, geometry, surface(color, 0.18, 0.35), vec(x, y));
    stone.rotation.set(0.02, 0.31 * (1 + x), tilt);
  }
  object.rotation.x = 0.10;
  return object;
}

function roundedBlock(parent, dimensions, radius, material, position) {
  return mesh(parent, new RoundedBoxGeometry(...dimensions, 4, radius), material, position);
}

function fineLine(parent, points, material, radius = 0.012) {
  const curve = new THREE.CatmullRomCurve3(points);
  return mesh(parent, new THREE.TubeGeometry(curve, Math.max(18, points.length), radius, 5, false), material);
}

function scanner() {
  const object = new THREE.Group();
  const frame = surface(0x6194c4, 0.83, 0.22);
  roundedBlock(object, [1.82, 2.18, 0.36], 0.21, frame);
  roundedBlock(object, [1.68, 2.04, 0.08], 0.105,
    surface(0x22466b, 0.71, 0.17), vec(0, 0, 0.195));
  roundedBlock(object, [1.60, 1.95, 0.042], 0.12,
    surface(0x72b8ed, 0.52, 0.12, {transparent: true, opacity: 0.44}), vec(0, 0, 0.257));
  const ridge = surface(0xc5efff, 0.22, 0.25, {emissive: 0x70c8ff, emissiveIntensity: 0.94});
  for (let i = 1; i <= 12; i++) {
    const points = [], radius = i * 0.047;
    const start = -1.5 + 0.27 * Math.sin(i * 0.62);
    const end = Math.PI * 1.44 - ((i % 4) === 0 ? 0.5 : 0);
    for (let j = 0; j <= 64; j++) {
      const t = start + (end - start) * j / 64;
      const x = Math.cos(t) * radius + 0.065 * Math.sin(t * 2 + 0.2);
      const y = Math.sin(t) * radius * 1.30 + 0.05 * Math.cos(t);
      points.push(vec(x, y, 0.294));
    }
    fineLine(object, points, ridge, 0.009);
  }
  object.rotation.set(0.17, -0.28, -0.12);
  return object;
}

function facePoint(latitude, longitude) {
  const phi = (latitude - 0.5) * Math.PI;
  const angle = (longitude - 0.5) * TAU;
  const y = Math.sin(phi) * 1.30;
  const jaw = 1 - 0.24 * Math.max(0, -y);
  const x = 0.83 * Math.cos(phi) * Math.sin(angle) * jaw;
  let z = 0.76 * Math.cos(phi) * Math.cos(angle);
  const gaussian = (cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));
  if (Math.cos(angle) > 0) {
    const feature =
      0.20 * gaussian(0, 0.12, 0.12, 0.37) + 0.32 * gaussian(0, -0.08, 0.145, 0.12)
      + 0.09 * gaussian(0.10, -0.13, 0.09, 0.07) + 0.09 * gaussian(-0.10, -0.13, 0.09, 0.07)
      - 0.15 * gaussian(0.31, 0.20, 0.19, 0.095) - 0.15 * gaussian(-0.31, 0.20, 0.19, 0.095)
      + 0.12 * gaussian(0.29, 0.34, 0.20, 0.09) + 0.12 * gaussian(-0.29, 0.34, 0.20, 0.09)
      + 0.14 * gaussian(0.43, -0.10, 0.22, 0.23) + 0.14 * gaussian(-0.43, -0.10, 0.22, 0.23)
      + 0.14 * gaussian(0, -0.39, 0.24, 0.065) + 0.14 * gaussian(0, -0.50, 0.22, 0.065)
      + 0.19 * gaussian(0, -0.79, 0.29, 0.18);
    z += feature * Math.pow(Math.cos(angle), 1.5);
  } else {
    z -= 0.10 * Math.cos(phi) ** 2;
  }
  return vec(x, y, z);
}

function face(wire) {
  const object = new THREE.Group();
  const geometry = parametricGeometry(90, 128, facePoint);
  const base = wire ? surface(0x15393e, 0.45, 0.36) : surface(0xd195af, 0.62, 0.31);
  base.side = THREE.DoubleSide;
  mesh(object, geometry, base);
  if (wire) {
    const teal = new THREE.LineBasicMaterial({ color: 0x86eddb, transparent: true, opacity: 0.78 });
    const lines = [];
    const append = (a, b) => { lines.push(...a.multiplyScalar(1.008).toArray(), ...b.multiplyScalar(1.008).toArray()); };
    for (let i = 1; i < 43; i++) {
      for (let j = 0; j < 124; j++) append(facePoint(i / 43, j / 124), facePoint(i / 43, (j + 1) / 124));
    }
    for (let j = 0; j < 25; j++) {
      for (let i = 0; i < 88; i++) append(facePoint(i / 88, j / 25), facePoint((i + 1) / 88, j / 25));
    }
    const contours = new THREE.BufferGeometry();
    contours.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
    object.add(new THREE.LineSegments(contours, teal));
  }
  object.rotation.set(0.03, wire ? -0.43 : 0.86, wire ? -0.04 : 0.03);
  return object;
}

function cubes() {
  const object = new THREE.Group();
  const layout = [[-0.51,-0.51,-0.51], [0.51,-0.51,-0.51], [-0.51,-0.51,0.51],
    [0.51,-0.51,0.51], [-0.51,0.51,-0.51], [0.51,0.51,-0.51], [-0.51,0.51,0.51]];
  const glass = surface(0x917be0, 0.47, 0.18, { transparent: true, opacity: 0.69 });
  const core = surface(0xb4a1ff, 0.40, 0.35, {emissive: 0x5c388c, emissiveIntensity: 0.28});
  const shell = new RoundedBoxGeometry(0.98, 0.98, 0.98, 4, 0.075);
  const inner = new RoundedBoxGeometry(0.48, 0.48, 0.48, 3, 0.065);
  for (const [x,y,z] of layout) {
    mesh(object, shell, glass, vec(x,y,z));
    mesh(object, inner, core, vec(x,y,z));
  }
  object.rotation.set(0.39, -0.55, 0.01);
  return object;
}

const models = {
  lunarithm: crescent,
  zenfocus: pebbles,
  facelogix: scanner,
  lumiface: () => face(false),
  uface: () => face(true),
  facelogixplus: cubes
};

export function buildStudio(scene, renderer, modelType) {
  if (!Object.hasOwn(models, modelType)) throw new Error('Unknown 3D model.');
  const model = models[modelType]();
  const bounds = new THREE.Box3().setFromObject(model);
  model.position.sub(bounds.getCenter(new THREE.Vector3()));
  const pivot = new THREE.Group();
  pivot.add(model);
  scene.add(pivot);
  scene.add(new THREE.HemisphereLight(0xecedff, 0x36314c, 0.83));
  const key = new THREE.DirectionalLight(0xfff4f3, 2.15);
  key.position.set(-3, 4, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xa0acff, 1.5);
  rim.position.set(4, 1, -2);
  scene.add(rim);
  const environment = studioReflection(renderer);
  scene.environment = environment.texture;
  return { environment, pivot, size: bounds.getSize(new THREE.Vector3()) };
}

export function releaseStudio(scene, renderer, environment) {
  const resources = new Set();
  scene.traverse(object => {
    if (object.geometry) resources.add(object.geometry);
    if (object.material) resources.add(object.material);
  });
  for (const item of resources) item.dispose();
  environment?.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
  renderer.domElement.remove();
}

/**
 * Mount one local 3D model in an already-visible stage. The returned function
 * releases its graphics context, event listeners, geometry and reflection map.
 */
export function mountViewer(container, modelType = 'lunarithm') {
  if (!Object.hasOwn(models, modelType)) throw new Error('Unknown 3D model.');
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2,2,2,-2,0.1,30);
  camera.position.z = 8;
  const canvas = renderer.domElement;
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab;';
  canvas.tabIndex = 0;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label', 'Interactive 3D sculpture. Drag or press the arrow keys to rotate. Press Home to reset.');
  let environment;
  const controller = new AbortController();
  let frame = 0, observer, disposed = false;
  function cleanup() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    controller.abort();
    observer?.disconnect();
    releaseStudio(scene, renderer, environment);
  }
  try {
    const studio = buildStudio(scene, renderer, modelType);
    environment = studio.environment;
    const { pivot, size } = studio;
    const radius = Math.max(size.x, size.y, size.z) * 0.57;

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let pointer = null, px = 0, py = 0, previous = 0, manual = false;
    const listen = (target, type, fn) => target.addEventListener(type, fn, {signal: controller.signal});
    const draw = () => renderer.render(scene, camera);
    function resize() {
      const width = Math.max(1, container.clientWidth), height = Math.max(1, container.clientHeight);
      const aspect = width / height, extent = radius / Math.min(1, aspect);
      Object.assign(camera, { left: -extent * aspect, right: extent * aspect, top: extent, bottom: -extent });
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      draw();
    }
    function animate(time) {
      frame = 0;
      if (disposed || document.hidden || motion.matches || manual) return;
      const delta = previous ? Math.min(time - previous, 60) : 0;
      previous = time;
      // A slow narrow turn keeps recognisable profiles visible during the first view.
      pivot.rotation.y = 0.22 * Math.sin(time * 0.00019);
      if (delta || !previous) draw();
      frame = requestAnimationFrame(animate);
    }
    function schedule() {
      cancelAnimationFrame(frame);
      previous = 0;
      frame = requestAnimationFrame(animate);
    }
    function rotate(dx, dy) {
      manual = true;
      pivot.rotation.y += dx;
      pivot.rotation.x = THREE.MathUtils.clamp(pivot.rotation.x + dy, -1.35, 1.35);
      draw();
    }
    listen(canvas, 'pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      pointer = e.pointerId; manual = true;
      px = e.clientX; py = e.clientY;
      canvas.setPointerCapture(pointer);
      canvas.focus({preventScroll: true});
      canvas.style.cursor = 'grabbing';
    });
    listen(canvas, 'pointermove', e => {
      if (pointer !== e.pointerId) return;
      rotate((e.clientX - px) * 0.009, (e.clientY - py) * 0.009);
      px = e.clientX; py = e.clientY;
    });
    function release(e) {
      if (e.pointerId === pointer) { pointer = null; canvas.style.cursor = 'grab'; }
    }
    listen(canvas, 'pointerup', release);
    listen(canvas, 'pointercancel', release);
    listen(canvas, 'lostpointercapture', release);
    listen(canvas, 'keydown', e => {
      const moves = { ArrowLeft: [-0.16,0], ArrowRight: [0.16,0], ArrowUp: [0,-0.16], ArrowDown: [0,0.16] };
      if (moves[e.key]) { e.preventDefault(); rotate(...moves[e.key]); }
      if (e.key === 'Home') { e.preventDefault(); manual = true; pivot.rotation.set(0,0,0); draw(); }
    });
    listen(document, 'visibilitychange', schedule);
    listen(motion, 'change', schedule);
    container.append(canvas);
    observer = new ResizeObserver(resize);
    observer.observe(container);
    resize(); schedule();
    return cleanup;
  } catch (error) {
    cleanup();
    throw error;
  }
}
