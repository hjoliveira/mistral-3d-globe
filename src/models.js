import * as THREE from 'three';
import { MODEL_RECIPES } from './recipes.js';

let panelTexture = null;

function getPanelTexture() {
  if (panelTexture) return panelTexture;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0a1a30';
  ctx.fillRect(0, 0, 256, 256);
  const cells = 8;
  const size = 256 / cells;
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const shade = 30 + Math.floor(Math.random() * 25);
      ctx.fillStyle = `rgb(15, ${shade + 20}, ${shade + 70})`;
      ctx.fillRect(col * size + 1.5, row * size + 1.5, size - 3, size - 3);
    }
  }
  ctx.strokeStyle = 'rgba(150, 180, 220, 0.4)';
  ctx.lineWidth = 1;
  for (let k = 0; k <= cells; k++) {
    ctx.beginPath();
    ctx.moveTo(k * size, 0);
    ctx.lineTo(k * size, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, k * size);
    ctx.lineTo(256, k * size);
    ctx.stroke();
  }
  panelTexture = new THREE.CanvasTexture(canvas);
  panelTexture.colorSpace = THREE.SRGBColorSpace;
  panelTexture.wrapS = THREE.RepeatWrapping;
  panelTexture.wrapT = THREE.RepeatWrapping;
  return panelTexture;
}

function createMaterials() {
  const panelMap = getPanelTexture();
  return {
    foil: new THREE.MeshStandardMaterial({ color: 0xc9a24b, metalness: 0.85, roughness: 0.35 }),
    silver: new THREE.MeshStandardMaterial({ color: 0xcfd4da, metalness: 0.7, roughness: 0.35 }),
    white: new THREE.MeshStandardMaterial({ color: 0xe8e8e8, metalness: 0.15, roughness: 0.6 }),
    panel: new THREE.MeshStandardMaterial({
      color: panelMap ? 0xffffff : 0x16345c,
      map: panelMap,
      metalness: 0.4,
      roughness: 0.5,
      emissive: 0x0a1a33
    })
  };
}

function buildBody(body, materials) {
  const material = materials[body.material] || materials.silver;
  if (body.shape === 'cylinder') {
    return new THREE.Mesh(
      new THREE.CylinderGeometry(body.radius, body.radius, body.height, 32),
      material
    );
  }
  return new THREE.Mesh(new THREE.BoxGeometry(...body.size), material);
}

function buildWing(config, halfX, materials) {
  const wing = new THREE.Group();
  wing.position.x = config.side * (halfX + 0.05);
  const panelLength = config.length / config.panels;
  for (let i = 0; i < config.panels; i++) {
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(panelLength * 0.96, 0.02, config.width),
      materials.panel
    );
    panel.position.x = config.side * (i + 0.5) * panelLength;
    wing.add(panel);
  }
  return wing;
}

function buildDish(radius, material) {
  const group = new THREE.Group();
  const dish = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.15, radius * 0.35, 24, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xf0f0f0,
      metalness: 0.2,
      roughness: 0.5,
      side: THREE.DoubleSide
    })
  );
  group.add(dish);
  const feed = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.05, radius * 0.05, radius * 0.5, 8),
    material
  );
  feed.position.y = -radius * 0.25;
  group.add(feed);
  group.rotation.x = Math.PI / 2;
  return group;
}

export function buildSpacecraftModel(key) {
  const recipe = MODEL_RECIPES[key];
  if (!recipe) throw new Error(`Unknown spacecraft model recipe: ${key}`);
  const materials = createMaterials();
  const group = new THREE.Group();

  group.add(buildBody(recipe.body, materials));

  if (recipe.band) {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(recipe.band.radius, recipe.band.radius, recipe.band.height, 32),
      materials[recipe.band.material] || materials.panel
    );
    group.add(band);
  }

  const halfX = recipe.body.shape === 'box' ? recipe.body.size[0] / 2 : recipe.body.radius;
  const wings = (recipe.wings || []).map((config) => {
    const wing = buildWing(config, halfX, materials);
    group.add(wing);
    return wing;
  });

  if (recipe.dish) {
    const dish = buildDish(recipe.dish.radius, materials.silver);
    dish.position.z = recipe.dish.offset;
    group.add(dish);
  }

  for (const box of recipe.boxes || []) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(...box.size),
      materials[box.material] || materials.white
    );
    mesh.position.set(...box.position);
    group.add(mesh);
  }

  group.userData.wings = wings;
  return group;
}
