import * as THREE from './vendor/three.module.min.js';
import { buildStudio, releaseStudio } from './viewer.js';

const TAU = 2 * Math.PI;

function makeStarField() {
  // A seeded, sparse volume keeps nearby dust and distant stars on separate planes.
  let state = 1486;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const positions = [], colors = [];
  for (let i = 0; i < 110; i++) {
    positions.push((random() - 0.5) * 13, (random() - 0.5) * 9, -0.9 - random() * 8);
    const value = 0.23 + random() * 0.55;
    colors.push(value * 0.8, value * 0.86, value);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: 0.021, vertexColors: true, transparent: true, opacity: 0.70,
    depthWrite: false, blending: THREE.AdditiveBlending
  });
  return new THREE.Points(geometry, material);
}

function illuminateOrbit(pivot) {
  const orbit = pivot.getObjectByName('Lunar orbit');
  const path = new THREE.Mesh(
    new THREE.TorusGeometry(1.81, 0.017, 8, 220),
    new THREE.ShaderMaterial({
      uniforms: { head: {value: 0}, strength: {value: 1} },
      vertexShader: `
        varying float arc;
        void main() {
          arc = uv.x;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        varying float arc;
        uniform float head;
        uniform float strength;
        void main() {
          float distance = fract(head - arc + 1.);
          float tail = 1. - smoothstep(0., .32, distance);
          vec3 color = mix(vec3(.30,.31,1.), vec3(.93,.96,1.), pow(tail,4.));
          gl_FragColor = vec4(color, tail * tail * strength);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    })
  );
  orbit.add(path);
  const glint = new THREE.Mesh(new THREE.SphereGeometry(0.033, 12, 8),
    new THREE.MeshBasicMaterial({color: 0xe9e9ff, toneMapped: false}));
  orbit.add(glint);
  return progress => {
    const head = 0.14 + progress * 0.72;
    path.material.uniforms.head.value = head;
    path.material.uniforms.strength.value = 0.48 + 0.50 * progress;
    glint.position.set(1.81 * Math.cos(head * TAU), 1.81 * Math.sin(head * TAU), 0);
    orbit.rotation.x = 1.32 - 0.20 * progress;
    orbit.rotation.z = 0.36 + 0.22 * progress;
  };
}

const turns = {
  lunarithm: -0.77,
  zenfocus: 1.33,
  facelogix: 1.28,
  lumiface: -1.31,
  uface: 1.17,
  facelogixplus: 1.37
};

/** Render a 3D chapter on scroll or resize. The page owns its scroll timeline. */
export function mountScrollScene(stage, modelType = 'lunarithm') {
  const renderer = new THREE.WebGLRenderer({alpha: true, antialias: true, powerPreference: 'low-power'});
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.13;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(31, 1, 0.15, 65);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText = 'display:block;width:100%;height:100%;pointer-events:none;';
  let studio, observer, disposed = false;
  const listeners = new AbortController();

  function dispose() {
    if (disposed) return;
    disposed = true;
    observer?.disconnect();
    listeners.abort();
    releaseStudio(scene, renderer, studio?.environment);
  }
  try {
    studio = buildStudio(scene, renderer, modelType);
    const {pivot, size} = studio;
    const lunar = modelType === 'lunarithm';
    const stars = lunar ? makeStarField() : null;
    if (stars) scene.add(stars);
    const orbit = lunar ? illuminateOrbit(pivot) : null;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const subject = new THREE.Vector3();
    let progress = 0, renderedProgress = -1, width = 0, height = 0;

    function render(force = false) {
      if (disposed || width === 0 || height === 0) return;
      const p = reduced.matches ? 0.26 : progress;
      if (!force && p === renderedProgress) return;
      renderedProgress = p;
      const eased = p * p * (3 - 2 * p);
      const arc = Math.sin(Math.PI * eased);
      const aspect = width / height;
      // Keep the widest initial silhouette fully framed. The curve then pushes
      // in as the sculpture turns toward its narrower edge.
      const fit = Math.max(size.y, size.x / aspect, size.z / aspect);
      const rest = (fit * 0.55) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const distance = rest * (1.14 - 0.12 * eased) + size.z * 0.30;
      pivot.rotation.set(-0.055 + 0.22 * arc - 0.09 * eased,
        turns[modelType] * eased, 0.025 + 0.057 * arc - 0.08 * eased);
      pivot.position.set(size.x * (0.018 - 0.045 * eased),
        size.y * (-0.015 + 0.04 * arc + 0.013 * eased), 0);
      camera.position.set(distance * (0.055 * arc - 0.032 * eased),
        distance * (0.015 + 0.038 * arc + 0.021 * eased), distance);
      subject.set(0, size.y * 0.01 * arc, 0);
      camera.lookAt(subject);
      if (orbit) orbit(eased);
      if (stars) stars.rotation.set(-0.035 * arc, -0.097 * eased, 0.018 * eased);
      renderer.render(scene, camera);
    }
    function resize() {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (width === w && height === h) return;
      width = w; height = h;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      render(true);
    }
    function setProgress(value) {
      if (disposed || !Number.isFinite(value)) return;
      progress = THREE.MathUtils.clamp(value, 0, 1);
      render();
    }
    stage.append(canvas);
    observer = new ResizeObserver(resize);
    observer.observe(stage);
    reduced.addEventListener('change', () => render(true), {signal: listeners.signal});
    resize();
    return {setProgress, dispose};
  } catch (error) {
    dispose();
    throw error;
  }
}
