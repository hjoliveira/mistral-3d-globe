import * as THREE from 'three';
import { EARTH_RADIUS_KM, GEO_ALTITUDE_KM, kmToSceneUnits } from './orbits.js';

export function createStarfield(count = 4000) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const u = Math.random() * 2 - 1;
    const phi = Math.random() * Math.PI * 2;
    const radius = 400 + Math.random() * 100;
    const s = Math.sqrt(1 - u * u);
    positions[i * 3] = radius * s * Math.cos(phi);
    positions[i * 3 + 1] = radius * u;
    positions[i * 3 + 2] = radius * s * Math.sin(phi);
    color.setHSL(0.55 + Math.random() * 0.08, Math.random() * 0.3, 0.45 + Math.random() * 0.5);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: 1.6,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    depthWrite: false
  });
  return new THREE.Points(geometry, material);
}

export function createEarth(texture) {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 64),
    new THREE.MeshPhongMaterial({
      map: texture,
      shininess: 12,
      specular: new THREE.Color(0x333333)
    })
  );
  group.add(mesh);

  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.18, 64, 48),
    new THREE.ShaderMaterial({
      vertexShader: [
        'varying vec3 vNormal;',
        'void main() {',
        '  vNormal = normalize(normalMatrix * normal);',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'varying vec3 vNormal;',
        'void main() {',
        '  float intensity = pow(0.62 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 4.0);',
        '  gl_FragColor = vec4(0.35, 0.6, 1.0, 1.0) * intensity;',
        '}'
      ].join('\n'),
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false
    })
  );
  group.add(atmosphere);
  return group;
}

export function createSpacecraftMesh(sat) {
  const group = new THREE.Group();
  const isGeo = sat.kind === 'GEO';
  const scale = isGeo ? 3.2 : 1;

  const marker = new THREE.Mesh(
    new THREE.SphereGeometry(isGeo ? 0.05 : 0.018, 16, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(sat.color) })
  );
  group.add(marker);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.016 * scale, 0.016 * scale, 0.024 * scale),
    new THREE.MeshStandardMaterial({ color: 0xd8d8d8, metalness: 0.6, roughness: 0.4 })
  );
  group.add(body);

  const panelGeometry = new THREE.BoxGeometry(0.05 * scale, 0.0015 * scale, 0.018 * scale);
  const panelMaterial = new THREE.MeshStandardMaterial({
    color: 0x16345c,
    metalness: 0.3,
    roughness: 0.6,
    emissive: 0x0a1a33
  });
  const leftPanel = new THREE.Mesh(panelGeometry, panelMaterial);
  leftPanel.position.x = -0.036 * scale;
  const rightPanel = new THREE.Mesh(panelGeometry, panelMaterial);
  rightPanel.position.x = 0.036 * scale;
  group.add(leftPanel, rightPanel);

  const hitArea = new THREE.Mesh(
    new THREE.SphereGeometry(isGeo ? 0.16 : 0.06, 8, 6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitArea.userData.satelliteId = sat.id;
  group.add(hitArea);

  group.userData.marker = marker;
  group.userData.hitArea = hitArea;
  return group;
}

export function createOrbitLine(pointsScene, color, opacity = 0.5) {
  const points = pointsScene.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity
  });
  return new THREE.Line(geometry, material);
}

export function createGeoRing() {
  const radius = kmToSceneUnits(EARTH_RADIUS_KM + GEO_ALTITUDE_KM);
  const points = [];
  const segments = 256;
  for (let k = 0; k <= segments; k++) {
    const angle = (k / segments) * 2 * Math.PI;
    points.push(new THREE.Vector3(radius * Math.cos(angle), 0, radius * Math.sin(angle)));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color: 0x9aa4b2,
    transparent: true,
    opacity: 0.35
  });
  return new THREE.Line(geometry, material);
}
