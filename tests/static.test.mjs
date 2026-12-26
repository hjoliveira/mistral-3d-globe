import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('all browser sources parse as ES modules', () => {
  const files = readdirSync(path.join(root, 'src')).filter((f) => f.endsWith('.js'));
  assert.ok(files.length >= 4, 'expected at least 4 source files');
  for (const file of files) {
    execFileSync(process.execPath, ['--check', path.join(root, 'src', file)]);
  }
});

test('index.html local references exist and import map pins three.js', () => {
  const html = readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const ref = match[1];
    if (ref.startsWith('http')) continue;
    assert.ok(existsSync(path.join(root, ref)), `missing local reference ${ref}`);
  }
  const mapMatch = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
  assert.ok(mapMatch, 'import map missing');
  const importMap = JSON.parse(mapMatch[1]);
  assert.match(importMap.imports.three, /three@[0-9]+\.[0-9]+\.[0-9]+/);
  assert.match(importMap.imports['three/addons/'], /three@[0-9]+\.[0-9]+\.[0-9]+/);
});

test('Earth day and night textures are bundled locally', () => {
  for (const name of ['earth-blue-marble.jpg', 'earth-night.jpg']) {
    const texture = path.join(root, 'assets', name);
    assert.ok(existsSync(texture), `assets/${name} missing`);
    assert.ok(readFileSync(texture).length > 50000, `${name} looks truncated`);
  }
});

test('earth shader blends day and night textures along the terminator', () => {
  const globe = readFileSync(path.join(root, 'src', 'globe.js'), 'utf8');
  assert.match(globe, /dayTexture/);
  assert.match(globe, /nightTexture/);
  assert.match(globe, /smoothstep/);
  assert.match(globe, /colorspace_fragment/);
  const main = readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
  assert.match(main, /assets\/earth-night\.jpg/);
});

test('collapsible menu wiring is present', () => {
  const html = readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(html, /id="menu-toggle"/);
  assert.match(html, /aria-controls="sidebar"/);
  const main = readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
  assert.match(main, /menu-collapsed/);
  assert.match(main, /getElementById\('menu-toggle'\)/);
  const css = readFileSync(path.join(root, 'styles.css'), 'utf8');
  assert.match(css, /body\.menu-collapsed #sidebar/);
  assert.match(css, /body\.menu-collapsed #menu-toggle/);
});

test('free camera button stops following and returns to the globe view', () => {
  const main = readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
  assert.ok(
    main.includes("infoEl.querySelector('.unfollow').addEventListener('click', () => setView(GLOBE_VIEW))"),
    'unfollow button should call setView(GLOBE_VIEW)'
  );
});

test('visible sun is aligned with the directional light', () => {
  const globe = readFileSync(path.join(root, 'src', 'globe.js'), 'utf8');
  assert.match(globe, /export function createSun/);
  const main = readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
  assert.match(main, /createSun\(\)/);
  assert.match(main, /sun\.position\.copy\(sunLight\.position\)/);
});
