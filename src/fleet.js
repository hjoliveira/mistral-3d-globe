import { GEO_ALTITUDE_KM, orbitalPeriodMinutes } from './orbits.js';

export const EPOCH = new Date('2026-12-01T00:00:00Z');

export const SIDEREAL_DAY_MINUTES = 1436.068;

export const SPACECRAFT = [
  {
    id: 'meteosat-12',
    model: 'mtg',
    name: 'Meteosat-12',
    subtitle: 'MTG-I1 · prime imager at 0°',
    kind: 'GEO',
    color: '#ffd166',
    status: 'Operational',
    longitudeDeg: 0,
    altitudeKm: GEO_ALTITUDE_KM,
    inclinationDeg: 0,
    description:
      'First Meteosat Third Generation imager, launched 13 December 2022. Prime operational satellite at 0° longitude, delivering full-disc imagery every 10 minutes and carrying the Lightning Imager.'
  },
  {
    id: 'meteosat-9',
    model: 'msg',
    name: 'Meteosat-9',
    subtitle: 'MSG-2 · Indian Ocean Data Coverage',
    kind: 'GEO',
    color: '#f4a261',
    status: 'Operational (IODC)',
    longitudeDeg: 45.5,
    altitudeKm: GEO_ALTITUDE_KM,
    inclinationDeg: 0,
    description:
      'Meteosat Second Generation satellite (launched 22 December 2005). Provides the Indian Ocean Data Coverage service from 45.5°E, where it was relocated in 2022.'
  },
  {
    id: 'metop-b',
    model: 'metop',
    name: 'Metop-B',
    subtitle: 'EUMETSAT Polar System · morning orbit',
    kind: 'LEO',
    color: '#6ee7b7',
    status: 'Operational',
    altitudeKm: 817,
    inclinationDeg: 98.7,
    raanDeg: 40,
    phaseDeg: 0,
    description:
      'Sun-synchronous polar orbiter launched 17 September 2012. Flies at 817 km with a 09:30 local-time descending node, circling Earth about 14 times per day.'
  },
  {
    id: 'metop-c',
    model: 'metop',
    name: 'Metop-C',
    subtitle: 'EUMETSAT Polar System · morning orbit',
    kind: 'LEO',
    color: '#34d399',
    status: 'Operational',
    altitudeKm: 817,
    inclinationDeg: 98.7,
    raanDeg: 40,
    phaseDeg: 180,
    description:
      'Third and final Metop satellite, launched 7 November 2018. Identical to Metop-B and flying in the same sun-synchronous morning orbit at 817 km.'
  },
  {
    id: 'metop-sg-a1',
    model: 'metopsg',
    name: 'Metop-SG-A1',
    subtitle: 'EPS-SG · carries Copernicus Sentinel-5',
    kind: 'LEO',
    color: '#7dd3fc',
    status: 'Commissioning',
    altitudeKm: 824,
    inclinationDeg: 98.7,
    raanDeg: 40,
    phaseDeg: 90,
    description:
      'First Metop Second Generation satellite, launched 13 August 2025 on Ariane 6. Carries IASI-NG, METimage, Microwave Sounder, Sentinel-5 and more, in the same mid-morning orbit as Metop.'
  },
  {
    id: 'sentinel-3a',
    model: 'sentinel3',
    name: 'Sentinel-3A',
    subtitle: 'Copernicus · ocean & land monitoring',
    kind: 'LEO',
    color: '#fda4af',
    status: 'Operational',
    altitudeKm: 814.5,
    inclinationDeg: 98.65,
    raanDeg: 70,
    phaseDeg: 0,
    description:
      'First Copernicus Sentinel-3 satellite, launched 16 February 2016 and operated by EUMETSAT. Sun-synchronous orbit at 814.5 km with a 10:00 local-time descending node; carries OLCI, SLSTR and the SRAL radar altimeter.'
  },
  {
    id: 'sentinel-3b',
    model: 'sentinel3',
    name: 'Sentinel-3B',
    subtitle: 'Copernicus · ocean & land monitoring',
    kind: 'LEO',
    color: '#fb7185',
    status: 'Operational',
    altitudeKm: 814.5,
    inclinationDeg: 98.65,
    raanDeg: 70,
    phaseDeg: 140,
    description:
      'Second Sentinel-3 satellite, launched 25 April 2018. Flies in the same 814.5 km sun-synchronous orbit as Sentinel-3A, about 140° out of phase, doubling ocean and land coverage.'
  },
  {
    id: 'sentinel-3c',
    model: 'sentinel3',
    name: 'Sentinel-3C',
    subtitle: 'Copernicus · commissioning',
    kind: 'LEO',
    color: '#f43f5e',
    status: 'Commissioning',
    altitudeKm: 815,
    inclinationDeg: 98.6,
    raanDeg: 70,
    phaseDeg: 250,
    description:
      'Third Sentinel-3 satellite, launched 15 September 2026 on Vega-C and currently in commissioning. Will secure continuity of the mission and eventually take over from Sentinel-3A.'
  },
  {
    id: 'sentinel-6mf',
    model: 'sentinel6',
    name: 'Sentinel-6 Michael Freilich',
    subtitle: 'Ocean altimetry · EUMETSAT/NASA/NOAA/ESA/CNES',
    kind: 'LEO',
    color: '#c4b5fd',
    status: 'Operational',
    altitudeKm: 1336,
    inclinationDeg: 66,
    raanDeg: 150,
    phaseDeg: 0,
    description:
      'Radar altimetry reference mission launched 21 November 2020. Maps sea-surface height in a non-sun-synchronous orbit at 1336 km with 66° inclination.'
  },
  {
    id: 'sentinel-6b',
    model: 'sentinel6',
    name: 'Sentinel-6B',
    subtitle: 'Ocean altimetry · operational since 30 Oct 2026',
    kind: 'LEO',
    color: '#a78bfa',
    status: 'Operational',
    altitudeKm: 1336,
    inclinationDeg: 66,
    raanDeg: 150,
    phaseDeg: 120,
    description:
      'Second Sentinel-6 altimetry satellite, launched November 2025. Entered operational service on 30 October 2026 and is set to become the reference mission for high-precision ocean altimetry, flying in the same 1336 km / 66° orbit as Sentinel-6 Michael Freilich.'
  }
];

export function getPeriodMinutes(sat) {
  return sat.kind === 'GEO' ? SIDEREAL_DAY_MINUTES : orbitalPeriodMinutes(sat.altitudeKm);
}
