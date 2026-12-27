import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const PLANETS = [
  { name: 'Mercury', color: 0xb9a99a, size: .24, orbit: 2.45, speed: .72, fact: 'Small, swift, and always on its own adventure.' },
  { name: 'Venus', color: 0xf0bd83, size: .38, orbit: 3.35, speed: .52, fact: 'A golden glow for a year full of warmth.' },
  { name: 'Earth', color: 0x62a9ff, size: .42, orbit: 4.35, speed: .4, fact: 'Your home planet, full of people cheering you on.' },
  { name: 'Mars', color: 0xf17b61, size: .32, orbit: 5.45, speed: .32, fact: 'A little red spark for all the bold things ahead.' },
  { name: 'Jupiter', color: 0xe9b58e, size: .83, orbit: 7.15, speed: .22, fact: 'Big energy for all the big dreams in your orbit.' },
  { name: 'Saturn', color: 0xe8d29b, size: .68, orbit: 9.2, speed: .16, fact: 'A ring of good things for your next trip around the Sun.' },
  { name: 'Uranus', color: 0x91d9df, size: .52, orbit: 11.25, speed: .12, fact: 'A cool, unexpected twist in a year full of possibility.' },
  { name: 'Neptune', color: 0x688cff, size: .5, orbit: 13.2, speed: .09, fact: 'A deep-blue reminder that there is always more to discover.' },
];

const CSS = `
  .root {
    position: absolute; inset: 0; overflow: hidden; isolation: isolate;
    color: #f5f2ff; background: #070711;
    font: 500 12px/1.4 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; outline: none; }
  .wash {
    position: absolute; inset: 0; z-index: 1; pointer-events: none;
    background:
      radial-gradient(ellipse at 68% 47%, transparent 14%, rgba(7,7,17,.08) 57%, rgba(7,7,17,.7) 100%),
      linear-gradient(90deg, rgba(7,7,17,.65), transparent 68%);
  }
  .label {
    position: absolute; z-index: 2; right: clamp(18px,4vw,56px); top: 28px;
    color: rgba(242,235,255,.76); font-size: 10px;
    letter-spacing: .24em; text-transform: uppercase; pointer-events: none;
  }
  .card {
    position: absolute; z-index: 2; right: clamp(18px,4vw,56px); bottom: 82px;
    width: min(260px,calc(100% - 36px)); box-sizing: border-box; padding: 16px 18px;
    border: 1px solid rgba(226,209,255,.2); border-radius: 14px;
    background: rgba(15,13,30,.68); backdrop-filter: blur(14px);
    opacity: 0; transform: translateY(8px);
    transition: opacity .25s ease, transform .25s ease; pointer-events: none;
  }
  .card.visible { opacity: 1; transform: none; }
  .card strong { display: block; margin-bottom: 5px; font-size: 14px; letter-spacing: .08em; }
  .card span { color: rgba(242,235,255,.72); font-size: 12px; }
  .controls {
    position: absolute; z-index: 3; left: 50%; bottom: 22px; transform: translateX(-50%);
    display: flex; align-items: center; gap: 12px; white-space: nowrap;
    color: rgba(242,235,255,.65); font-size: 10px;
    letter-spacing: .12em; text-transform: uppercase;
  }
  button {
    min-height: 34px; padding: 0 12px; border: 1px solid rgba(226,209,255,.25);
    border-radius: 999px; color: #f5f2ff; background: rgba(15,13,30,.58);
    font: inherit; letter-spacing: inherit; text-transform: inherit; cursor: pointer;
  }
  button:hover, button:focus-visible { border-color: rgba(245,220,159,.8); outline: none; }
  @media (max-width: 600px) {
    .label { top: 18px; right: 18px; font-size: 9px; }
    .card { right: 14px; bottom: 74px; }
    .controls { bottom: 18px; gap: 8px; font-size: 9px; }
  }
  @media (prefers-reduced-motion: reduce) { .card { transition: none; } }
`;

function makeStars() {
  const positions = [];
  const colors = [];

  for (let i = 0; i < 1700; i++) {
    const radius = 35 + Math.random() * 65;
    const angle = Math.random() * Math.PI * 2;
    const y = (Math.random() * 2 - 1) * radius;
    const ring = Math.sqrt(Math.max(0, radius * radius - y * y));
    const tint = .65 + Math.random() * .35;

    positions.push(Math.cos(angle) * ring, y, Math.sin(angle) * ring);
    colors.push(tint, tint * (.9 + Math.random() * .1), 1);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: .11,
    vertexColors: true,
    transparent: true,
    opacity: .85,
    depthWrite: false,
  });

  return new THREE.Points(geometry, material);
}

function makePlanet(data, index) {
  const orbit = new THREE.Group();
  orbit.rotation.y = index * .83;

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(data.size, 32, 24),
    new THREE.MeshStandardMaterial({ color: data.color, roughness: .82, metalness: .02 }),
  );
  sphere.position.x = data.orbit;
  sphere.userData.planet = data;
  sphere.rotation.z = index % 2 ? -.08 : .08;
  orbit.add(sphere);

  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(data.size * 1.08, 24, 18),
    new THREE.MeshBasicMaterial({
      color: data.color,
      transparent: true,
      opacity: .1,
      side: THREE.BackSide,
      depthWrite: false,
    }),
  );
  sphere.add(atmosphere);

  if (data.name === 'Saturn') {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(data.size * 1.28, data.size * 2.05, 64),
      new THREE.MeshBasicMaterial({
        color: 0xe5ca9c,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: .68,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI * .39;
    sphere.add(ring);
  }

  const points = [];
  for (let i = 0; i <= 180; i++) {
    const angle = i / 180 * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * data.orbit, 0, Math.sin(angle) * data.orbit));
  }

  const orbitLine = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({
      color: 0xc3b9e8,
      transparent: true,
      opacity: .14,
      depthWrite: false,
    }),
  );

  return { orbit, sphere, orbitLine, speed: data.speed };
}

/**
 * Mount the interactive scene into a sized element.
 * Call the returned controller's dispose() method when removing it.
 */
export function mountSolarSystem(host, options = {}) {
  if (!(host instanceof HTMLElement)) {
    throw new TypeError('mountSolarSystem requires an HTMLElement host.');
  }

  const oldPosition = host.style.position;
  const oldMinHeight = host.style.minHeight;

  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  if (host.getBoundingClientRect().height === 0) host.style.minHeight = '480px';

  const shadow = host.shadowRoot || host.attachShadow({ mode: 'open' });
  const root = document.createElement('div');
  root.className = 'root';
  root.innerHTML = `
    <style>${CSS}</style>
    <canvas aria-label="Interactive solar system. Drag to look around and select a planet."></canvas>
    <div class="wash" aria-hidden="true"></div>
    <div class="label" aria-hidden="true"></div>
    <div class="card" aria-live="polite"><strong></strong><span></span></div>
    <div class="controls">
      <span>Drag to explore · Tap a planet</span>
      <button type="button" aria-pressed="false">Pause</button>
    </div>
  `;
  shadow.append(root);

  root.querySelector('.label').textContent = options.label || 'A little universe, just for you';

  const canvas = root.querySelector('canvas');
  const button = root.querySelector('button');
  const card = root.querySelector('.card');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x070711, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070711);
  scene.add(new THREE.AmbientLight(0x9ca6d4, 1.2), makeStars());

  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(1.25, 48, 48),
    new THREE.MeshBasicMaterial({ color: 0xffc56e }),
  );
  sun.add(new THREE.Mesh(
    new THREE.SphereGeometry(1.7, 32, 32),
    new THREE.MeshBasicMaterial({
      color: 0xffa448,
      transparent: true,
      opacity: .1,
      side: THREE.BackSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  ));
  sun.add(new THREE.PointLight(0xffd49a, 160, 70, 1.5));
  scene.add(sun);

  const planets = PLANETS.map(makePlanet);
  for (const planet of planets) scene.add(planet.orbitLine, planet.orbit);

  const camera = new THREE.PerspectiveCamera(42, 1, .1, 220);
  camera.position.set(0, 13, 29);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = .055;
  controls.enablePan = false;
  controls.minDistance = 11;
  controls.maxDistance = 42;
  controls.minPolarAngle = Math.PI * .16;
  controls.maxPolarAngle = Math.PI * .49;

  const autoRotate = options.autoRotate !== false;
  controls.autoRotate = autoRotate;
  controls.autoRotateSpeed = .18;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDown = null;
  let paused = false;
  let speed = Number.isFinite(options.speed) ? options.speed : 1;
  let frameId = 0;
  let previousFrame = 0;

  const resize = () => {
    const { width, height } = root.getBoundingClientRect();
    if (!width || !height) return;

    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  resize();

  const onPointerDown = (event) => {
    pointerDown = { x: event.clientX, y: event.clientY };
  };

  const onPointerUp = (event) => {
    if (!pointerDown ||
        Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y) > 6) {
      pointerDown = null;
      return;
    }
    pointerDown = null;

    const rect = canvas.getBoundingClientRect();
    pointer.set(
      (event.clientX - rect.left) / rect.width * 2 - 1,
      -(event.clientY - rect.top) / rect.height * 2 + 1,
    );
    raycaster.setFromCamera(pointer, camera);

    const hit = raycaster.intersectObjects(planets.map((planet) => planet.sphere), false)[0];
    if (!hit) return;

    const data = hit.object.userData.planet;
    card.querySelector('strong').textContent = data.name;
    card.querySelector('span').textContent = data.fact;
    card.classList.add('visible');

    if (typeof options.onSelectPlanet === 'function') options.onSelectPlanet(data);
  };

  const togglePause = () => {
    paused = !paused;
    button.textContent = paused ? 'Resume' : 'Pause';
    button.setAttribute('aria-pressed', String(paused));
    controls.autoRotate = autoRotate && !paused;
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  button.addEventListener('click', togglePause);

  const animate = (now) => {
    frameId = requestAnimationFrame(animate);
    const delta = Math.min((now - (previousFrame || now)) / 1000, .05);
    previousFrame = now;

    if (!paused) {
      for (const planet of planets) {
        planet.orbit.rotation.y += planet.speed * speed * delta * .16;
        planet.sphere.rotation.y += delta * .18;
      }
    }

    controls.update();
    renderer.render(scene, camera);
  };

  frameId = requestAnimationFrame(animate);
  let disposed = false;

  return {
    setSpeed(value) {
      if (!Number.isFinite(value) || value < 0) {
        throw new RangeError('Speed must be a non-negative number.');
      }
      speed = value;
    },

    pause() {
      if (!paused) togglePause();
    },

    resume() {
      if (paused) togglePause();
    },

    dispose() {
      if (disposed) return;
      disposed = true;

      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      button.removeEventListener('click', togglePause);
      controls.dispose();

      scene.traverse((object) => {
        object.geometry?.dispose();
        if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
        else object.material?.dispose();
      });

      renderer.dispose();
      renderer.forceContextLoss();
      root.remove();
      host.style.position = oldPosition;
      host.style.minHeight = oldMinHeight;
    },
  };
}
