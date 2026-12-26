import * as THREE from 'three';
import { EARTH_RADIUS_KM, GEO_ALTITUDE_KM, kmToSceneUnits } from './orbits.js';
import { buildSpacecraftModel } from './models.js';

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

export function createEarth(dayTexture, nightTexture, sunPosition) {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 64),
    new THREE.ShaderMaterial({
      uniforms: {
        dayTexture: { value: dayTexture },
        nightTexture: { value: nightTexture },
        sunDirection: { value: sunPosition.clone().normalize() }
      },
      vertexShader: [
        'varying vec2 vUv;',
        'varying vec3 vWorldNormal;',
        'void main() {',
        '  vUv = uv;',
        '  vWorldNormal = normalize(mat3(modelMatrix) * normal);',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D dayTexture;',
        'uniform sampler2D nightTexture;',
        'uniform vec3 sunDirection;',
        'varying vec2 vUv;',
        'varying vec3 vWorldNormal;',
        'void main() {',
        '  vec3 normal = normalize(vWorldNormal);',
        '  float cosAngle = dot(normal, sunDirection);',
        '  float dayMix = smoothstep(-0.35, 0.45, cosAngle);',
        '  vec3 dayColor = texture2D(dayTexture, vUv).rgb;',
        '  vec3 nightColor = texture2D(nightTexture, vUv).rgb;',
        '  float diffuse = max(cosAngle, 0.0);',
        '  vec3 dayLit = dayColor * (0.20 + 0.90 * diffuse);',
        '  vec3 nightLit = nightColor * 1.25 + dayColor * 0.10;',
        '  vec3 color = mix(nightLit, dayLit, dayMix);',
        '  float d = (cosAngle - 0.03) / 0.30;',
        '  float sunset = exp(-d * d);',
        '  color += vec3(1.0, 0.42, 0.14) * sunset * 0.07;',
        '  gl_FragColor = vec4(color, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'
      ].join('\n')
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

  const model = buildSpacecraftModel(sat.model);
  model.scale.setScalar(isGeo ? 0.06 : 0.02);
  group.add(model);

  const hitArea = new THREE.Mesh(
    new THREE.SphereGeometry(isGeo ? 0.2 : 0.08, 8, 6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitArea.userData.satelliteId = sat.id;
  group.add(hitArea);

  group.userData.hitArea = hitArea;
  group.userData.wings = model.userData.wings;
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

function createSunTexture(stops) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [offset, color] of stops) {
    gradient.addColorStop(offset, color);
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createSun() {
  const group = new THREE.Group();
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSunTexture([
        [0, 'rgba(255, 240, 200, 0.55)'],
        [0.25, 'rgba(255, 200, 120, 0.18)'],
        [1, 'rgba(255, 180, 80, 0)']
      ]),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  glow.scale.setScalar(200);
  const core = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSunTexture([
        [0, 'rgba(255, 255, 255, 1)'],
        [0.35, 'rgba(255, 248, 225, 1)'],
        [0.55, 'rgba(255, 225, 160, 0.85)'],
        [1, 'rgba(255, 200, 110, 0)']
      ]),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  core.scale.setScalar(50);
  group.add(glow, core);
  return group;
}
