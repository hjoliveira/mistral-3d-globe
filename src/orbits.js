export const EARTH_RADIUS_KM = 6371;
export const EARTH_MU_KM3_S2 = 398600.4418;
export const GEO_ALTITUDE_KM = 35786;
export const KM_PER_SCENE_UNIT = EARTH_RADIUS_KM;

const DEG = Math.PI / 180;

export function kmToSceneUnits(km) {
  return km / KM_PER_SCENE_UNIT;
}

export function latLonToScene(latDeg, lonDeg, radius) {
  const phi = (90 - latDeg) * DEG;
  const theta = (lonDeg + 180) * DEG;
  return [
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  ];
}

export function julianDate(date) {
  return date.getTime() / 86400000 + 2440587.5;
}

export function gmstRadians(date) {
  const daysSinceJ2000 = julianDate(date) - 2451545.0;
  let deg = 280.46061837 + 360.98564736629 * daysSinceJ2000;
  deg = ((deg % 360) + 360) % 360;
  return deg * DEG;
}

export function eciToScene(eciKm) {
  const [x, y, z] = eciKm;
  return [kmToSceneUnits(x), kmToSceneUnits(z), kmToSceneUnits(-y)];
}

export function orbitalPeriodMinutes(altitudeKm) {
  const a = EARTH_RADIUS_KM + altitudeKm;
  return (2 * Math.PI * Math.sqrt((a * a * a) / EARTH_MU_KM3_S2)) / 60;
}

export function circularOrbitEciAtU(elements, u) {
  const a = EARTH_RADIUS_KM + elements.altitudeKm;
  const i = elements.inclinationDeg * DEG;
  const raan = elements.raanDeg * DEG;
  const cosU = Math.cos(u);
  const sinU = Math.sin(u);
  const cosI = Math.cos(i);
  const sinI = Math.sin(i);
  const cosO = Math.cos(raan);
  const sinO = Math.sin(raan);
  return [
    a * (cosO * cosU - sinO * sinU * cosI),
    a * (sinO * cosU + cosO * sinU * cosI),
    a * sinU * sinI
  ];
}

export function circularOrbitEci(elements, date, epoch) {
  const periodSeconds = orbitalPeriodMinutes(elements.altitudeKm) * 60;
  const meanMotion = (2 * Math.PI) / periodSeconds;
  const elapsedSeconds = (date.getTime() - epoch.getTime()) / 1000;
  const u = elements.phaseDeg * DEG + meanMotion * elapsedSeconds;
  return circularOrbitEciAtU(elements, u);
}

export function orbitPathScene(elements, segments = 256) {
  const points = [];
  for (let k = 0; k <= segments; k++) {
    const u = (k / segments) * 2 * Math.PI;
    points.push(eciToScene(circularOrbitEciAtU(elements, u)));
  }
  return points;
}

export function subSatellitePoint(eciKm, date) {
  const theta = gmstRadians(date);
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const x = eciKm[0] * cosT + eciKm[1] * sinT;
  const y = -eciKm[0] * sinT + eciKm[1] * cosT;
  const z = eciKm[2];
  const r = Math.hypot(x, y, z);
  return {
    latDeg: Math.asin(z / r) / DEG,
    lonDeg: Math.atan2(y, x) / DEG,
    altitudeKm: r - EARTH_RADIUS_KM
  };
}

export function geoEci(longitudeDeg, date, altitudeKm = GEO_ALTITUDE_KM) {
  const r = EARTH_RADIUS_KM + altitudeKm;
  const theta = gmstRadians(date);
  const lon = longitudeDeg * DEG;
  const xEcef = r * Math.cos(lon);
  const yEcef = r * Math.sin(lon);
  return [
    xEcef * Math.cos(theta) - yEcef * Math.sin(theta),
    xEcef * Math.sin(theta) + yEcef * Math.cos(theta),
    0
  ];
}
