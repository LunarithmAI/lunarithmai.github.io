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

// Object-space noise keeps the printed lunar surface attached to the sphere
// while the light and the stippled edge of the shadow follow the viewer.
function lunarSurface() {
  return new THREE.ShaderMaterial({
    uniforms: { vermilion: { value: new THREE.Color(0xff5526) } },
    vertexShader: `
      varying vec3 point;
      varying vec3 facing;
      void main() {
        point = normal;
        facing = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 vermilion;
      varying vec3 point;
      varying vec3 facing;

      float hash(vec3 p) {
        p = fract(p * .1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }
      float noise3(vec3 p) {
        vec3 b = floor(p), f = smoothstep(0., 1., fract(p));
        vec3 x = vec3(1., 0., 0.), y = x.zxy, z = x.yzx;
        return mix(
          mix(mix(hash(b), hash(b + x), f.x), mix(hash(b + y), hash(b + x + y), f.x), f.y),
          mix(mix(hash(b + z), hash(b + z + x), f.x), mix(hash(b + z + y), hash(b + 1.), f.x), f.y),
          f.z);
      }
      void main() {
        vec3 n = normalize(facing), p = normalize(point);
        float light = dot(n, normalize(vec3(-.65, .75, .62)));
        float grain = hash(floor(p * 178.));
        float rock = .5 * noise3(p * 4.) + .26 * noise3(p * 11.)
                   + .16 * noise3(p * 29.) + .08 * noise3(p * 71.);
        float seas = smoothstep(.50, .71, rock + .11 * (grain - .5));
        float shade = 1. - smoothstep(-.68, .67, light + .18 * (rock - .5));
        vec3 color = mix(vermilion + vec3(.18, .10, .038) * pow(max(light, 0.), 4.),
                         vec3(.23, .013, .004), shade);
        color *= 1. - .40 * seas + .18 * (grain - .5);
        color *= 1. - .70 * step(grain, .34 * shade * shade + .075 * seas);
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }
    `
  });
}

function planet() {
  const object = new THREE.Group();
  mesh(object, new THREE.SphereGeometry(1.19, 112, 80), lunarSurface());
  const ink = surface(0x151515, 0.45, 0.52, {toneMapped: false});
  const orbit = new THREE.Group();
  orbit.name = 'Lunar orbit';
  orbit.rotation.set(-1.34, 0, THREE.MathUtils.degToRad(27), 'ZXY');
  object.add(orbit);
  mesh(orbit, new THREE.TorusGeometry(1.81, 0.029, 16, 224), ink);

  const star = new THREE.Shape();
  star.moveTo(0, 0.246);
  star.bezierCurveTo(0.026, 0.065, 0.051, 0.029, 0.216, 0);
  star.bezierCurveTo(0.051, -0.029, 0.026, -0.065, 0, -0.246);
  star.bezierCurveTo(-0.026, -0.065, -0.051, -0.029, -0.216, 0);
  star.bezierCurveTo(-0.051, 0.029, -0.026, 0.065, 0, 0.246);
  const sparkle = new THREE.ExtrudeGeometry(star, {
    depth: 0.042, bevelSize: 0.009, bevelThickness: 0.016, bevelSegments: 4
  });
  mesh(object, sparkle, ink, vec(0.90, 1.28, -0.021));
  return object;
}

function pebbles() {
  const object = new THREE.Group();
  const stones = [
    [1.20, 0.43, 0.81, 0.00, -0.98, 0x64539e, -0.08],
    [0.91, 0.36, 0.70, -0.10, -0.10, 0x9680d8, 0.12],
    [0.71, 0.325, 0.57, 0.09, 0.67, 0xad94fa, -0.13],
    [0.46, 0.24, 0.40, -0.06, 1.32, 0xc9adfc, 0.1]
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
    surface(0x16437a, 0.44, 0.35), vec(0, 0, 0.195));
  roundedBlock(object, [1.60, 1.95, 0.042], 0.12,
    surface(0x449bf1, 0.42, 0.19, {transparent: true, opacity: 0.46}), vec(0, 0, 0.257));
  const ridge = surface(0xc5efff, 0.22, 0.25, {emissive: 0x70c8ff, emissiveIntensity: 0.94});
  for (let i = 1; i <= 12; i++) {
    const points = [], radius = i * 0.047;
    const start = -1.31 + 0.22 * Math.sin(i * 0.62);
    const end = Math.PI * 1.37 - ((i % 4) === 0 ? 0.5 : 0);
    for (let j = 0; j <= 64; j++) {
      const t = start + (end - start) * j / 64;
      const y = Math.sin(t) * radius * 1.27;
      const x = Math.cos(t) * radius + 0.09 * Math.sin(y * 5 + 0.2);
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
  const y = Math.sin(phi) * 1.29;
  const jaw = THREE.MathUtils.smoothstep(-y, 0.02, 1.18);
  const x = 0.89 * Math.cos(phi) * Math.sin(angle) * (1 - 0.21 * jaw);
  let z = 0.91 * Math.cos(phi) * Math.cos(angle) + 0.24 * jaw;
  if (Math.cos(angle) > 0) {
    // Mirror the relief across the nose and blend it away at the temples.
    const side = Math.abs(x);
    const relief = (cx, cy, sx, sy) => Math.exp(-(((side - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));
    const lid = 0.034 + 0.85 * (side - 0.32) ** 2 + 0.08 * (side - 0.32);
    const eyes = -0.116 * relief(0.32, 0.095, 0.21, 0.14)
      + 0.082 * relief(0.32, 0.071, 0.15, 0.075)
      - 0.028 * relief(0.32, lid, 0.15, 0.014)
      + 0.070 * relief(0.32, 0.24, 0.23, 0.092);
    const nose = 0.124 * relief(0, -0.01, 0.107, 0.30)
      + 0.173 * relief(0, -0.143, 0.117, 0.104)
      + 0.077 * relief(0.124, -0.206, 0.074, 0.063)
      - 0.041 * relief(0.082, -0.240, 0.041, 0.028);
    const lips = 0.055 * relief(0, -0.48, 0.28, 0.22)
      + 0.052 * relief(0.057, -0.448, 0.103, 0.041)
      + 0.061 * relief(0, -0.553, 0.147, 0.054)
      - 0.033 * relief(0, -0.5 + 0.28 * x * x, 0.19, 0.016);
    const cheeks = 0.101 * relief(0.46, -0.132, 0.244, 0.217);
    const chin = 0.149 * relief(0, -0.873, 0.26, 0.19);
    z += (eyes + nose + lips + cheeks + chin) * Math.pow(Math.cos(angle), 1.5);
  } else {
    z -= 0.1 * (Math.cos(angle) * Math.cos(phi)) ** 2;
  }
  // Ease the underside of the jaw toward the back of the head.
  return vec(x, y + 0.25 * jaw * (1 - THREE.MathUtils.smoothstep(z, -0.14, 1)), z);
}

function face(wire) {
  const object = new THREE.Group();
  const geometry = parametricGeometry(212, 192, facePoint);
  const base = wire ? surface(0x1b654a, 0.30, 0.46) : surface(0xff926c, 0.12, 0.52);
  base.side = THREE.DoubleSide;
  mesh(object, geometry, base);
  if (wire) {
    const teal = new THREE.LineBasicMaterial({ color: 0xb3ffd1, transparent: true, opacity: 0.78 });
    const lines = [];
    const append = (a, b) => { lines.push(...a.multiplyScalar(1.008).toArray(), ...b.multiplyScalar(1.008).toArray()); };
    for (let i = 1; i < 43; i++) {
      for (let j = 0; j < 124; j++) append(facePoint(i / 43, j / 124), facePoint(i / 43, (j + 1) / 124));
    }
    for (let j = 0; j < 28; j++) {
      for (let i = 0; i < 212; i++) append(facePoint(i / 212, j / 28), facePoint((i + 1) / 212, j / 28));
    }
    const contours = new THREE.BufferGeometry();
    contours.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
    object.add(new THREE.LineSegments(contours, teal));
  }
  object.rotation.set(0.03, wire ? -0.43 : -0.86, wire ? -0.04 : 0.03);
  return object;
}

function cubes() {
  const object = new THREE.Group();
  const layout = [[-0.51,-0.51,-0.51], [0.51,-0.51,-0.51], [-0.51,-0.51,0.51],
    [0.51,-0.51,0.51], [-0.51,0.51,-0.51], [0.51,0.51,-0.51], [-0.51,0.51,0.51]];
  const glass = surface(0xffbd24, 0.36, 0.23, { transparent: true, opacity: 0.76 });
  const core = surface(0xffd552, 0.20, 0.35, {emissive: 0xd68009, emissiveIntensity: 0.32});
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
  lunarithm: planet,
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
  key.position.set(-3, 4, 3.5);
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
