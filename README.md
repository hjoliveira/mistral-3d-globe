# EUMETSAT 3D Globe

An interactive, web-based 3D globe showing **EUMETSAT spacecraft in orbit around the Earth**.
Built with [Three.js](https://threejs.org/) as a fully static site — no build step, no backend,
no API keys.

![Spacecraft](https://img.shields.io/badge/spacecraft-10-blue) ![Three.js](https://img.shields.io/badge/three.js-r160-orange)

## Features

- **Textured 3D Earth** (NASA Blue Marble, bundled locally) with an atmospheric glow and a starfield.
- **Visible Sun**: a glowing sun disk with a soft corona, placed along the directional light's
  direction so the scene lighting and the Sun agree; the Earth occludes it when passing in front.
- **Day/night cycle with city lights**: a custom shader blends the day texture with a bundled NASA
  Black Marble night texture along a soft terminator, with a warm sunset tint; the cycle follows
  the simulation clock as the Earth rotates.
- **Geostationary fleet**: Meteosat-12 at 0° and Meteosat-9 at 45.5°E (IODC), fixed above the
  equator at 35,786 km, with the geostationary belt drawn as a ring.
- **Low-Earth-orbit fleet**: Metop-B, Metop-C and Metop-SG-A1 plus Sentinel-3A, Sentinel-3B and
  Sentinel-3C in sun-synchronous polar orbits, and Sentinel-6 Michael Freilich and Sentinel-6B
  in a 66° inclined altimetry orbit.
- **Detailed procedural models**: per-family spacecraft geometry — MSG's cylindrical drum with
  body-mounted solar panels, MTG and Sentinel-6 twin wings, Metop/Metop-SG and Sentinel-3 single
  arrays — with solar-cell textures, gold-foil and white materials, nadir-pointing antennas and
  Sun-tracking solar wings.
- **Physically consistent animation**: the Earth rotates at the sidereal rate (GMST), LEO
  spacecraft propagate along their orbit planes, and GEO spacecraft stay fixed over their
  longitude. Distances are to scale (spacecraft body sizes are exaggerated for visibility).
- **Interactive UI**: click a spacecraft in the list or in the 3D scene to see mission facts and
  its live sub-satellite point; follow a spacecraft with the camera; toggle orbit tracks and
  labels; collapse the sidebar menu; adjust simulation speed (1× to 6000×), pause, or reset to
  the current time.
- **Camera presets**: globe view and a top-down view of the full geostationary belt.

## Run it

Any static file server works. For example:

```bash
python3 -m http.server 8080
# or: npm run serve
```

Then open <http://localhost:8080>. Opening `index.html` via `file://` does not work because
ES modules require HTTP.

An internet connection is needed to load Three.js itself from the jsDelivr CDN (pinned to
r160 via an import map in `index.html`); the Earth texture is bundled in `assets/`.

## Deploy

A GitHub Actions workflow (`.github/workflows/pages.yml`) runs the test suite on every pull
request and on pushes to `main`, and deploys the site automatically once tests pass on `main`.
The deploy job is skipped for pull requests and only holds `pages: write` / `id-token: write`
permissions. One-time setup for deployment:

1. In the repository, go to **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.

The site is then published at `https://<owner>.github.io/mistral-3d-globe/`. The workflow can
also be triggered manually via **Actions → Deploy to GitHub Pages → Run workflow**. Only the
files the app needs (`index.html`, `styles.css`, `src/`, `assets/`) are uploaded.

Note: GitHub Pages on a private repository requires GitHub Pro; on the free plan the repository
must be public. All app paths are relative, so the project-site subpath works without changes,
and deploying this project site does not affect any other Pages site (such as a personal
`<owner>.github.io` site).

## Controls

| Control | Effect |
| --- | --- |
| Drag / scroll | Orbit / zoom the camera |
| ✕ / ☰ button (top left) | Collapse / expand the sidebar menu |
| Click a spacecraft (list or 3D model) | Open its info panel with live position |
| Follow | Lock the camera target onto a moving spacecraft |
| Free camera | Stop following and return to the globe view |
| Speed slider | Simulation speed: 1×, 60×, 300×, 1200×, 6000× |
| Pause / Reset to now | Freeze time / jump back to the current UTC time |
| Orbit tracks / Labels | Show or hide orbit lines and name labels |
| Globe view / GEO belt view | Camera presets |

## Spacecraft data

Orbit figures are the published nominal values (rounded); sources are the EUMETSAT mission
pages, WMO OSCAR, CEOS/eoPortal and Wikipedia. Statuses were last verified on 26 December 2026; they are curated static data, not a live feed,
and can drift out of date.

| Spacecraft | Orbit | Altitude | Inclination | Notes |
| --- | --- | --- | --- | --- |
| Meteosat-12 (MTG-I1) | Geostationary | 35,786 km | 0° | Prime full-disc imager at 0°, launched Dec 2022 |
| Meteosat-9 (MSG-2) | Geostationary | 35,786 km | 0° | Indian Ocean Data Coverage at 45.5°E |
| Metop-B | Sun-synchronous polar | 817 km | 98.7° | Morning orbit, 09:30 LST descending node |
| Metop-C | Sun-synchronous polar | 817 km | 98.7° | Same plane as Metop-B |
| Metop-SG-A1 | Sun-synchronous polar | 824 km | 98.7° | Launched Aug 2025, commissioning |
| Sentinel-3A | Sun-synchronous polar | 814.5 km | 98.65° | Ocean/land monitoring, 10:00 LST descending node |
| Sentinel-3B | Sun-synchronous polar | 814.5 km | 98.65° | Same plane as Sentinel-3A, ~140° out of phase |
| Sentinel-3C | Sun-synchronous polar | 815 km | 98.6° | Launched Sep 2026, commissioning |
| Sentinel-6 Michael Freilich | LEO | 1336 km | 66° | Ocean altimetry, non-sun-synchronous |
| Sentinel-6B | LEO | 1336 km | 66° | Operational since 30 Oct 2026 |

## Model and limitations

This is a visualisation, not an orbit-determination tool:

- LEO orbits are **circular Keplerian orbits** (period derived from altitude via
  `T = 2π√(a³/μ)`), not SGP4 propagations of live TLEs.
- **RAAN and in-orbit phasing are illustrative**, chosen to spread the fleet out visually;
  the real spacecraft phasing changes over time. Sun-synchronous RAAN precession and orbital
  perturbations (drag, J2, …) are not modelled.
- Earth rotation uses the standard GMST polynomial; GEO spacecraft are ideal geostationary
  (zero inclination and eccentricity).
- The Sun's direction is fixed in the inertial frame, so there is no seasonal terminator tilt;
  the day/night cycle comes from Earth's rotation.
- Sub-satellite points are geocentric, not geodetic.
- The visible Sun is a stylized billboard at a fixed direction (angular size exaggerated), not an
  astronomical ephemeris; seasonal solar motion is not modelled.
- Spacecraft geometry is a **stylized approximation** of each family, not an engineering model.
  Attitude is simplified: LEO spacecraft point their antenna face at Earth and rotate their solar
  wings toward the Sun; GEO spacecraft keep a fixed nadir orientation. Sizes remain exaggerated
  for visibility.

## Project structure

```
index.html          import map (Three.js r160), layout, sidebar and info panel
styles.css          dark glass UI
src/main.js         scene setup, render loop, time simulation, attitude, UI wiring, camera follow
src/globe.js        Three.js factories: Earth, atmosphere, starfield, sun, spacecraft, orbit lines
src/models.js       procedural spacecraft geometry, materials, solar-cell panel texture
src/recipes.js      per-family model dimensions (pure data)
src/orbits.js       pure math: GMST, ECI↔scene transforms, circular-orbit propagation
src/fleet.js        spacecraft catalogue (data only, references model recipes)
assets/             bundled NASA Blue Marble Earth texture
tests/              Node test suite (no dependencies)
```

## Tests

```bash
npm test        # or: node --test
```

The suite covers the orbital math (GMST reference values, period derivation, orbit closure,
inclination vs. maximum latitude, GEO longitude invariance under Earth rotation, scene-frame
consistency), fleet data integrity, JavaScript syntax of every browser module, and the
local references in `index.html`. Requires Node 18+; no npm dependencies.

## Credits

- Earth textures: **NASA Blue Marble** (day) and **NASA Black Marble** (night lights), bundled via
  the [three-globe](https://github.com/vasturiano/three-globe) example assets (jsDelivr).
- Rendered with [Three.js](https://threejs.org/) r160 (MIT), loaded from jsDelivr.
- Mission facts: [EUMETSAT](https://www.eumetsat.int/), [WMO OSCAR](https://space.oscar.wmo.int/),
  [eoPortal](https://www.eoportal.org/), [CEOS EO Handbook](https://database.eohandbook.com/).

This is an unofficial visualisation and is not affiliated with or endorsed by EUMETSAT.
