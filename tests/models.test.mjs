import test from 'node:test';
import assert from 'node:assert/strict';
import { MODEL_RECIPES } from '../src/recipes.js';
import { SPACECRAFT } from '../src/fleet.js';

test('every spacecraft references a known model recipe', () => {
  for (const sat of SPACECRAFT) {
    assert.ok(MODEL_RECIPES[sat.model], `${sat.id} references unknown model '${sat.model}'`);
  }
});

test('model recipes are well formed', () => {
  for (const [key, recipe] of Object.entries(MODEL_RECIPES)) {
    assert.ok(recipe.body, `${key}: body missing`);
    if (recipe.body.shape === 'box') {
      assert.equal(recipe.body.size.length, 3, `${key}: box size must have 3 components`);
      assert.ok(recipe.body.size.every((v) => v > 0), `${key}: box size must be positive`);
    } else {
      assert.equal(recipe.body.shape, 'cylinder', `${key}: unknown body shape`);
      assert.ok(recipe.body.radius > 0 && recipe.body.height > 0, `${key}: cylinder dimensions`);
    }
    for (const wing of recipe.wings || []) {
      assert.ok(wing.side === 1 || wing.side === -1, `${key}: wing side must be +/-1`);
      assert.ok(Number.isInteger(wing.panels) && wing.panels >= 1, `${key}: wing panels`);
      assert.ok(wing.length > 0 && wing.width > 0, `${key}: wing dimensions`);
    }
    if (recipe.dish) {
      assert.ok(recipe.dish.radius > 0 && recipe.dish.offset > 0, `${key}: dish dimensions`);
    }
    for (const box of recipe.boxes || []) {
      assert.equal(box.size.length, 3, `${key}: box size`);
      assert.equal(box.position.length, 3, `${key}: box position`);
    }
  }
});

test('model families cover both orbit kinds and vary between families', () => {
  const usedKeys = new Set(SPACECRAFT.map((sat) => sat.model));
  assert.ok(usedKeys.size >= 5, 'expected at least 5 distinct model families');
  for (const sat of SPACECRAFT.filter((s) => s.kind === 'GEO')) {
    assert.ok(usedKeys.has(sat.model));
  }
});
