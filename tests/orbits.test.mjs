import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EARTH_RADIUS_KM,
  GEO_ALTITUDE_KM,
  circularOrbitEci,
  circularOrbitEciAtU,
  eciToScene,
  geoEci,
  gmstRadians,
  kmToSceneUnits,
  latLonToScene,
  orbitalPeriodMinutes,
  orbitPathScene,
  subSatellitePoint
} from '../src/orbits.js';
import { EPOCH, SPACECRAFT, getPeriodMinutes } from '../src/fleet.js';

const RAD_TO_DEG = 180 / Math.PI;

function assertVectorClose(actual, expected, tolerance = 1e-9) {
  assert.equal(actual.length, expected.length);
  for (let i = 0; i < actual.length; i++) {
    assert.ok(
      Math.abs(actual[i] - expected[i]) <= tolerance,
      `component ${i}: ${actual[i]} != ${expected[i]} (tol ${tolerance})`
    );
  }
}

test('latLonToScene maps cardinal points like a THREE.SphereGeometry texture', () => {
  const r = 2;
  assertVectorClose(latLonToScene(0, 0, r), [r, 0, 0]);
  assertVectorClose(latLonToScene(0, 90, r), [0, 0, -r]);
  assertVectorClose(latLonToScene(0, -90, r), [0, 0, r]);
  assertVectorClose(latLonToScene(0, 180, r), [-r, 0, 0]);
  assertVectorClose(latLonToScene(90, 0, r), [0, r, 0]);
  assertVectorClose(latLonToScene(-90, 0, r), [0, -r, 0]);
});

test('gmstRadians matches the J2000 reference value', () => {
  const j2000 = new Date('2000-01-01T12:00:00Z');
  const deg = gmstRadians(j2000) * RAD_TO_DEG;
  assert.ok(Math.abs(deg - 280.46061837) < 1e-6, `gmst ${deg}`);
});

test('gmstRadians advances 0.98564736629 degrees per day', () => {
  const day = 86400000;
  const start = new Date('2026-12-01T00:00:00Z');
  const g1 = gmstRadians(start) * RAD_TO_DEG;
  const g2 = gmstRadians(new Date(start.getTime() + day)) * RAD_TO_DEG;
  const delta = (((g2 - g1) % 360) + 360) % 360;
  assert.ok(Math.abs(delta - 0.98564736629) < 1e-6, `delta ${delta}`);
});

test('eciToScene maps ECI z (north) to scene +Y', () => {
  assertVectorClose(eciToScene([0, 0, 7000]), [0, kmToSceneUnits(7000), 0]);
  assertVectorClose(eciToScene([7000, 0, 0]), [kmToSceneUnits(7000), 0, 0]);
  assertVectorClose(eciToScene([0, 7000, 0]), [0, 0, -kmToSceneUnits(7000)]);
});

test('orbitalPeriodMinutes reproduces published Metop, Sentinel-3 and Sentinel-6 periods', () => {
  const metop = orbitalPeriodMinutes(817);
  assert.ok(metop > 100.5 && metop < 102, `Metop period ${metop}`);
  const sentinel3 = orbitalPeriodMinutes(814.5);
  assert.ok(sentinel3 > 100 && sentinel3 < 102, `Sentinel-3 period ${sentinel3}`);
  const sentinel6 = orbitalPeriodMinutes(1336);
  assert.ok(sentinel6 > 110 && sentinel6 < 114, `Sentinel-6 period ${sentinel6}`);
  const geo = orbitalPeriodMinutes(GEO_ALTITUDE_KM);
  assert.ok(Math.abs(geo - 1436.068) < 1, `GEO period ${geo}`);
});

test('circular orbit position repeats after exactly one period', () => {
  for (const sat of SPACECRAFT.filter((s) => s.kind === 'LEO')) {
    const p0 = circularOrbitEci(sat, EPOCH, EPOCH);
    const p1 = circularOrbitEci(
      sat,
      new Date(EPOCH.getTime() + getPeriodMinutes(sat) * 60000),
      EPOCH
    );
    assertVectorClose(p0, p1, 0.01);
    const radius = Math.hypot(...p0);
    assert.ok(
      Math.abs(radius - (EARTH_RADIUS_KM + sat.altitudeKm)) < 1e-6,
      `${sat.id} radius ${radius}`
    );
  }
});

test('maximum geocentric latitude matches inclination', () => {
  for (const sat of SPACECRAFT.filter((s) => s.kind === 'LEO')) {
    let maxLat = 0;
    for (let k = 0; k < 720; k++) {
      const eci = circularOrbitEciAtU(sat, (k / 720) * 2 * Math.PI);
      const lat = Math.asin(eci[2] / Math.hypot(...eci)) * RAD_TO_DEG;
      maxLat = Math.max(maxLat, Math.abs(lat));
    }
    const expected = Math.min(sat.inclinationDeg, 180 - sat.inclinationDeg);
    assert.ok(
      Math.abs(maxLat - expected) < 0.01,
      `${sat.id} max lat ${maxLat} != ${expected}`
    );
  }
});

test('geostationary sub-satellite point stays fixed over its longitude', () => {
  for (const lon of [0, 45.5, -75]) {
    for (const hours of [0, 3, 6, 12, 24, 48]) {
      const date = new Date(EPOCH.getTime() + hours * 3600000);
      const sub = subSatellitePoint(geoEci(lon, date), date);
      assert.ok(Math.abs(sub.lonDeg - lon) < 1e-9, `lon ${sub.lonDeg} != ${lon}`);
      assert.ok(Math.abs(sub.latDeg) < 1e-9, `lat ${sub.latDeg}`);
      assert.ok(Math.abs(sub.altitudeKm - GEO_ALTITUDE_KM) < 1e-6);
    }
  }
});

test('rotating the Earth group by GMST keeps GEO satellites over their longitude', () => {
  const date = new Date('2026-12-26T18:00:00Z');
  const theta = gmstRadians(date);
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const geoRadius = kmToSceneUnits(EARTH_RADIUS_KM + GEO_ALTITUDE_KM);
  for (const lon of [0, 45.5, -120]) {
    const local = latLonToScene(0, lon, geoRadius);
    const rotated = [
      local[0] * cos + local[2] * sin,
      local[1],
      -local[0] * sin + local[2] * cos
    ];
    assertVectorClose(rotated, eciToScene(geoEci(lon, date)), 1e-9);
  }
});

test('orbitPathScene is closed and stays at constant radius', () => {
  const sat = SPACECRAFT.find((s) => s.id === 'metop-b');
  const path = orbitPathScene(sat, 128);
  assert.equal(path.length, 129);
  assertVectorClose(path[0], path[path.length - 1], 1e-12);
  const expectedRadius = kmToSceneUnits(EARTH_RADIUS_KM + sat.altitudeKm);
  for (const point of path) {
    assert.ok(Math.abs(Math.hypot(...point) - expectedRadius) < 1e-9);
  }
});

test('fleet data is well formed', () => {
  const ids = new Set();
  for (const sat of SPACECRAFT) {
    assert.ok(!ids.has(sat.id), `duplicate id ${sat.id}`);
    ids.add(sat.id);
    assert.ok(sat.altitudeKm > 0);
    assert.ok(getPeriodMinutes(sat) > 0);
    assert.match(sat.color, /^#[0-9a-f]{6}$/i);
    if (sat.kind === 'GEO') {
      assert.equal(typeof sat.longitudeDeg, 'number');
    } else {
      assert.equal(typeof sat.raanDeg, 'number');
      assert.equal(typeof sat.phaseDeg, 'number');
    }
  }
  assert.ok(SPACECRAFT.some((s) => s.kind === 'GEO'));
  assert.ok(SPACECRAFT.some((s) => s.kind === 'LEO'));
});
