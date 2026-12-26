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

test('Earth texture is bundled locally', () => {
  const texture = path.join(root, 'assets', 'earth-blue-marble.jpg');
  assert.ok(existsSync(texture), 'assets/earth-blue-marble.jpg missing');
  assert.ok(readFileSync(texture).length > 100000, 'texture looks truncated');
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
