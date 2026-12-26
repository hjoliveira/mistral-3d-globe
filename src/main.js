import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { EPOCH, SPACECRAFT, getPeriodMinutes } from './fleet.js';
import {
  EARTH_RADIUS_KM,
  GEO_ALTITUDE_KM,
  circularOrbitEci,
  eciToScene,
  gmstRadians,
  kmToSceneUnits,
  latLonToScene,
  orbitPathScene,
  subSatellitePoint
} from './orbits.js';
import {
  createEarth,
  createGeoRing,
  createOrbitLine,
  createSpacecraftMesh,
  createStarfield,
  createSun
} from './globe.js';

const SPEEDS = [1, 60, 300, 1200, 6000];
const GLOBE_VIEW = new THREE.Vector3(3.4, 1.8, 3.4);
const GEO_VIEW = new THREE.Vector3(0, 17, 0.01);

const container = document.getElementById('scene');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  42,
  window.innerWidth / window.innerHeight,
  0.01,
  2000
);
camera.position.copy(GLOBE_VIEW);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
container.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
labelRenderer.domElement.id = 'labels';
container.appendChild(labelRenderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 0.05;
controls.maxDistance = 80;

scene.add(new THREE.AmbientLight(0xffffff, 0.18));
const sunLight = new THREE.DirectionalLight(0xffffff, 2.4);
sunLight.position.set(30, 8, 18);
scene.add(sunLight);
scene.add(createStarfield());

const sun = createSun();
sun.position.copy(sunLight.position).normalize().multiplyScalar(800);
scene.add(sun);

const earthGroup = new THREE.Group();
scene.add(earthGroup);
const geoRing = createGeoRing();
earthGroup.add(geoRing);

const loadingManager = new THREE.LoadingManager();
loadingManager.onLoad = () => document.getElementById('loading').classList.add('hidden');
loadingManager.onError = (url) => {
  document.getElementById('loading').textContent = `Failed to load ${url}`;
};
const textureLoader = new THREE.TextureLoader(loadingManager);
const dayTexture = textureLoader.load('assets/earth-blue-marble.jpg');
const nightTexture = textureLoader.load('assets/earth-night.jpg');
for (const texture of [dayTexture, nightTexture]) {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
}
earthGroup.add(createEarth(dayTexture, nightTexture, sunLight.position));

const satellites = new Map();
const pickTargets = [];
const geoRadius = kmToSceneUnits(EARTH_RADIUS_KM + GEO_ALTITUDE_KM);

for (const def of SPACECRAFT) {
  const mesh = createSpacecraftMesh(def);
  const labelDiv = document.createElement('div');
  labelDiv.className = 'sat-label';
  labelDiv.textContent = def.name;
  labelDiv.style.color = def.color;
  const label = new CSS2DObject(labelDiv);
  label.position.set(0, def.kind === 'GEO' ? 0.1 : 0.04, 0);
  mesh.add(label);

  let orbitLine = null;
  if (def.kind === 'GEO') {
    const [x, y, z] = latLonToScene(0, def.longitudeDeg, geoRadius);
    mesh.position.set(x, y, z);
    const towardEarth = new THREE.Vector3(x, y, z).normalize().negate();
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), towardEarth);
    earthGroup.add(mesh);
  } else {
    orbitLine = createOrbitLine(orbitPathScene(def), def.color);
    scene.add(orbitLine);
    scene.add(mesh);
  }

  satellites.set(def.id, { def, mesh, label, orbitLine });
  pickTargets.push(mesh.userData.hitArea);
}

let simTimeMs = Date.now();
let playing = true;
let speed = SPEEDS[2];
let selectedId = null;
let followId = null;

const listEl = document.getElementById('spacecraft-list');
const itemButtons = new Map();
for (const [kind, title] of [
  ['GEO', 'Geostationary · 35,786 km'],
  ['LEO', 'Low Earth orbit']
]) {
  const header = document.createElement('h2');
  header.textContent = title;
  listEl.appendChild(header);
  for (const def of SPACECRAFT.filter((s) => s.kind === kind)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sat-item';
    const dot = document.createElement('span');
    dot.className = 'sat-dot';
    dot.style.background = def.color;
    dot.style.color = def.color;
    const names = document.createElement('span');
    names.className = 'names';
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = def.name;
    const subtitle = document.createElement('span');
    subtitle.className = 'subtitle';
    subtitle.textContent = def.subtitle;
    names.append(name, subtitle);
    button.append(dot, names);
    button.addEventListener('click', () => selectSatellite(def.id));
    listEl.appendChild(button);
    itemButtons.set(def.id, button);
  }
}

const infoEl = document.getElementById('info');

function formatPeriod(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes - hours * 60;
  return hours > 0 ? `${hours} h ${rest.toFixed(1)} min` : `${rest.toFixed(1)} min`;
}

function orbitTypeLabel(def) {
  if (def.kind === 'GEO') return 'Geostationary';
  return def.inclinationDeg > 90 ? 'Sun-synchronous polar' : 'Low Earth orbit';
}

function selectSatellite(id) {
  selectedId = id;
  for (const [satId, button] of itemButtons) {
    button.classList.toggle('selected', satId === id);
  }
  const { def } = satellites.get(id);
  const rows = [
    ['Orbit', orbitTypeLabel(def)],
    ['Altitude', `${def.altitudeKm.toLocaleString('en-US')} km`],
    ['Inclination', `${def.inclinationDeg}°`],
    ['Period', formatPeriod(getPeriodMinutes(def))]
  ];
  if (def.kind === 'GEO') {
    rows.push(['Longitude', `${def.longitudeDeg}°`]);
  }
  infoEl.innerHTML = `
    <button class="close" type="button" title="Close">×</button>
    <h2>${def.name}</h2>
    <p class="info-subtitle">${def.subtitle}</p>
    <span class="badge ${def.status === 'Commissioning' ? 'commissioning' : ''}">${def.status}</span>
    <p class="description">${def.description}</p>
    <dl>${rows.map(([key, value]) => `<dt>${key}</dt><dd>${value}</dd>`).join('')}</dl>
    <div class="live"></div>
    <div class="info-actions">
      <button class="follow" type="button">Follow</button>
      <button class="unfollow" type="button">Free camera</button>
    </div>`;
  infoEl.classList.remove('hidden');
  infoEl.querySelector('.close').addEventListener('click', closeInfo);
  infoEl.querySelector('.follow').addEventListener('click', () => startFollow(id));
  infoEl.querySelector('.unfollow').addEventListener('click', () => setView(GLOBE_VIEW));
  updateLiveInfo();
}

function closeInfo() {
  selectedId = null;
  stopFollow();
  infoEl.classList.add('hidden');
  for (const button of itemButtons.values()) {
    button.classList.remove('selected');
  }
}

function updateLiveInfo() {
  if (!selectedId) return;
  const liveEl = infoEl.querySelector('.live');
  if (!liveEl) return;
  const { def } = satellites.get(selectedId);
  const simTime = new Date(simTimeMs);
  if (def.kind === 'GEO') {
    liveEl.textContent = `Fixed over 0.00°N, ${def.longitudeDeg}°E · ${def.altitudeKm.toLocaleString('en-US')} km above the equator`;
    return;
  }
  const sub = subSatellitePoint(circularOrbitEci(def, simTime, EPOCH), simTime);
  const lat = `${Math.abs(sub.latDeg).toFixed(2)}°${sub.latDeg >= 0 ? 'N' : 'S'}`;
  const lon = `${Math.abs(sub.lonDeg).toFixed(2)}°${sub.lonDeg >= 0 ? 'E' : 'W'}`;
  liveEl.textContent = `Sub-satellite point: ${lat}, ${lon} · altitude ${sub.altitudeKm.toFixed(0)} km`;
}

const tmpTarget = new THREE.Vector3();
const tmpDelta = new THREE.Vector3();
const xAxis = new THREE.Vector3();
const yAxis = new THREE.Vector3();
const zAxis = new THREE.Vector3();
const basis = new THREE.Matrix4();
const qTmp = new THREE.Quaternion();
const localSun = new THREE.Vector3();
const sunDirection = sunLight.position.clone().normalize();

function startFollow(id) {
  followId = id;
  const { def, mesh } = satellites.get(id);
  const satPos = mesh.getWorldPosition(new THREE.Vector3());
  const offset = camera.position.clone().sub(controls.target);
  if (offset.lengthSq() < 1e-6) offset.set(0.4, 0.2, 0.4);
  offset.setLength(def.kind === 'GEO' ? 1.8 : 0.35);
  controls.target.copy(satPos);
  camera.position.copy(satPos).add(offset);
}

function stopFollow() {
  followId = null;
}

function setView(position) {
  stopFollow();
  controls.target.set(0, 0, 0);
  camera.position.copy(position);
  controls.update();
}

const playButton = document.getElementById('btn-play');
playButton.addEventListener('click', () => {
  playing = !playing;
  playButton.textContent = playing ? 'Pause' : 'Play';
});

document.getElementById('btn-now').addEventListener('click', () => {
  simTimeMs = Date.now();
});

const speedInput = document.getElementById('speed');
const speedValue = document.getElementById('speed-value');
speedInput.addEventListener('input', () => {
  speed = SPEEDS[Number(speedInput.value)];
  speedValue.textContent = `${speed.toLocaleString('en-US')}×`;
});

document.getElementById('toggle-orbits').addEventListener('change', (event) => {
  geoRing.visible = event.target.checked;
  for (const { orbitLine } of satellites.values()) {
    if (orbitLine) orbitLine.visible = event.target.checked;
  }
});

document.getElementById('toggle-labels').addEventListener('change', (event) => {
  for (const { label } of satellites.values()) {
    label.visible = event.target.checked;
  }
});

document.getElementById('view-globe').addEventListener('click', () => setView(GLOBE_VIEW));
document.getElementById('view-geo').addEventListener('click', () => setView(GEO_VIEW));

const menuToggle = document.getElementById('menu-toggle');
menuToggle.addEventListener('click', () => {
  const collapsed = document.body.classList.toggle('menu-collapsed');
  menuToggle.setAttribute('aria-expanded', String(!collapsed));
  menuToggle.textContent = collapsed ? '☰' : '✕';
  menuToggle.title = collapsed ? 'Open menu' : 'Collapse menu';
});

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownAt = null;

renderer.domElement.addEventListener('pointerdown', (event) => {
  pointerDownAt = { x: event.clientX, y: event.clientY };
});

renderer.domElement.addEventListener('pointerup', (event) => {
  if (!pointerDownAt) return;
  const moved = Math.hypot(event.clientX - pointerDownAt.x, event.clientY - pointerDownAt.y);
  pointerDownAt = null;
  if (moved > 5) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(pickTargets, false);
  if (hits.length > 0) {
    selectSatellite(hits[0].object.userData.satelliteId);
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
});

const clockEl = document.getElementById('sim-clock');
let lastFrame = performance.now();
let lastLiveUpdate = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastFrame) / 1000, 0.25);
  lastFrame = now;
  if (playing) {
    simTimeMs += dt * 1000 * speed;
  }
  const simTime = new Date(simTimeMs);

  earthGroup.rotation.y = gmstRadians(simTime);

  for (const { def, mesh } of satellites.values()) {
    if (def.kind !== 'LEO') continue;
    const position = eciToScene(circularOrbitEci(def, simTime, EPOCH));
    mesh.position.set(position[0], position[1], position[2]);
    const ahead = eciToScene(circularOrbitEci(def, new Date(simTimeMs + 10000), EPOCH));
    zAxis.copy(mesh.position).normalize().negate();
    xAxis.set(ahead[0], ahead[1], ahead[2]).sub(mesh.position).normalize();
    yAxis.crossVectors(zAxis, xAxis).normalize();
    xAxis.crossVectors(yAxis, zAxis).normalize();
    mesh.quaternion.setFromRotationMatrix(basis.makeBasis(xAxis, yAxis, zAxis));
  }

  for (const { mesh } of satellites.values()) {
    const wings = mesh.userData.wings;
    if (!wings || wings.length === 0) continue;
    mesh.getWorldQuaternion(qTmp).invert();
    localSun.copy(sunDirection).applyQuaternion(qTmp);
    const angle = Math.atan2(localSun.z, localSun.y);
    for (const wing of wings) {
      wing.rotation.x = angle;
    }
  }

  if (followId) {
    const satPos = satellites.get(followId).mesh.getWorldPosition(tmpTarget);
    tmpDelta.copy(satPos).sub(controls.target);
    controls.target.add(tmpDelta);
    camera.position.add(tmpDelta);
  }

  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);

  clockEl.textContent = `${simTime.toISOString().slice(0, 19).replace('T', ' ')} UTC · ${speed.toLocaleString('en-US')}×`;
  if (now - lastLiveUpdate > 250) {
    lastLiveUpdate = now;
    updateLiveInfo();
  }
}

selectSatellite('meteosat-12');
requestAnimationFrame(animate);
