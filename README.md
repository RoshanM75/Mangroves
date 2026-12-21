# Mangrove Lab

A browser-based design and load-testing sandbox for a seedling shelter. Adjust a six-panel coir sleeve, inspect the propagule and roots, and compare anchoring under changing estuary conditions.

![Assembled and exploded shelter reconstruction](docs/current-render.png)

The image above is a reconstruction from the supplied inline concept, rendered with the sandbox. The original PNG bytes were unavailable in the checkout. The drawing showed a faceted coir and tapioca starch sleeve, lower ports, a reduced opening, and two bamboo stakes. Its annotations mentioned *Rhizophora*, *Avicennia* and *Nypa*. The seedling is a generic growth reference. Starting dimensions, densities and coefficients are estimates.

## Run

Use Node.js 22.12+ or 24, npm and a browser with WebGL 2.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. In GitHub Codespaces the dev container installs dependencies and forwards port 3000. Run `npm run dev` and open the private forwarded port. Vite binds to all interfaces and accepts the Codespace's exact forwarded hostname. Keep development ports private.

```sh
npm test
npm run build
npm run preview
```

For the optional headless integration test, run `npm run test:browser` after building. It uses a locally installed Chromium at `/usr/bin/chromium` or the executable given by `CHROMIUM_PATH`. It serves the built app on a local project subpath, runs a storm, changes growth, reads all three downloads and checks mobile controls and failure detection. The pinned Rapier compatibility package can log a WebAssembly initialization deprecation warning.

### GitHub Pages

The Vite base is relative. Publish the **contents of dist/** at the repository's Pages root, including the assets, notices and sprout icon. For a manual deployment from a local clone, build and publish the output to a dedicated Pages branch using your team's normal deployment process. In Settings → Pages select that branch and its root folder. The project URL would then be `https://roshanm75.github.io/Mangroves/`. No deployment or external service is required for local testing.

All rendering, textures, physics and file generation run locally. The dependencies are open source. Vite writes package notices to `dist/third-party-licenses.md` during the build. Additional notices are in `public/licenses`. No paid API, account key, analytics or remote model is used. GitHub applies its own Codespaces compute and storage allowances. Check your plan and stop unused codespaces to conserve quota.

## Run a comparison

1. Start with **Shelter geometry** and **Anchoring**. The width and opening measure across opposing hexagon flats. Click a number to type or use the slider. Opening and insertion are limited by wall land and stake length. Height measures the sleeve including its collar, excluding the stakes.
2. Under **Seedling growth**, select a stage to initialize the stem, canopy and root sliders. Adjust them independently. Red components indicate contact. Use **Grid** for 5 cm squares and a 1 cm ruler, **X-ray** for buried roots, or **Explode** to separate fabrication parts. The focus button fits the current design.
3. In **Team Compare**, pin a blue wireframe at the installed position. Change a dimension and inspect the difference. **Share** copies the current configuration as URL parameters. Use a deployed URL for access by other people. Camera pose, transient motion, event history and pinned comparisons stay local.
4. In **Tidal environment**, raise water to 0.25 m, keep current at 0.45 m/s, and trigger a surge. Repeat with weaker grip, 10 cm scour and 75% clogging. Driftwood follows the surface and can hit the walls or stakes. At high water it can float over the shelter. A dry bed requires raising the water before launching debris.
5. The circular arrow by the surge control restarts the current test. Changing fabrication dimensions, material or age also starts a fresh trial. Live water, current, soil and hazard changes keep the same trial and peak. The circular arrow by **Parameters** restores all defaults.
6. **Field & Lifecycle** tests a 95 mm tool envelope, weathering and the height of five sleeves with stakes removed. Only the reduced collar can nest. If the rim has less than 1 mm radial clearance, the pitch is one full sleeve height.

## Interpreting the estimates

These are comparative screening calculations. Calibrate them with measured buoyancy, pullout and flume tests before field decisions. The model omits flexible fracture, erosion transport, turbulent flow, water absorption and site-specific growth.

| Quantity | Model |
| --- | --- |
| Units | Three.js and Rapier use meters, kilograms, seconds, +Y up and a fixed 1/60 s step. Input and output units appear in the interface and JSON. |
| Mass and flotation | Integrate oriented triangles for area and volume. Sum each part including mating faces. Multiply by material density and use 640 kg/m³ for bamboo. Clip solids between the center bed height and waterline. Net downward load equals weight minus displaced water weight at 1,025 kg/m³. Negative values indicate lift. The BOM describes the upright configuration. |
| Flow and surge | Drag uses ½ρ Cᴅ A v² with Cᴅ = 1.2 and oscillating speed. The wet projected envelope subtracts the wetted fraction of the slot zone. Clogging closes gaps and adds up to 45% drag. Surge is a 1.25 s half-sine normalized to the selected impulse on 0.05 m². Force acts at mid-depth. |
| Anchoring | A compound rigid body uses wall and stake collision proxies. Three spring joints per stake model soil restraint. Local embedment accounts for slope and bed change. Resistance uses 0.6–7 kPa nominal pressure times embedded projected area, slope factor and squared remaining thickness fraction. Static bearing supports downward weight until release. Debris uses a buoyant rigid cylinder. |
| Failure | Release follows zero restraint, more than 0.15 s of excessive equivalent load, 30° tilt or displacement over the greater of 4 cm and 55% of original insertion. Overturning increases demand in proportion to load height. Displacement is the 3D motion of the sleeve base center. A failed body stops at the test boundary. Peak force requires surviving an additional 0.5 s. |
| Growth and light | Sample the curved blades, root paths and stem against the moving wall, rounded ports and collar. Burial uses the local sloped sediment plane. Daily light estimates direct access at five interior points over 24 irradiance-weighted half-hour samples. Time of day changes instantaneous shadows. It does not change the daily average. |
| Weathering | Preset loss over 24 months scales thickness and stiffness. Root radius grows up to 1.5×. No protective force is attributed to roots without measured coupling. The coir preset represents a compressed composite. PLA loss is an illustrative scenario, not a marine degradation claim. |

## Fabrication and extension

**Export** in the header and **Fabrication & Export** in the panel use the assembled design at the selected age. Inspection transforms, environmental objects, plant, removable ties, tool, ghost copies and simulated displacement are excluded.

- JSON includes every control, units, clearance, telemetry, current dimensions and maximum survived force.
- Binary STL uses **millimeters, +Z up**. The uninterrupted sleeve and each stake form separate closed solids. Split shells in the slicer and place each part on the bed before printing. Verify minimum webs, nozzle size, supports, print volume and stock size. The full-scale default assembly spans 570 mm vertically.
- GLB uses **meters, +Y up** with separate named panels, collar and stakes. Both formats contain triangle meshes. Use the JSON to reproduce the parametric model.

The Leva schema lives in `src/components/Parameters.jsx`, presets and URL validation in `src/config.js`, and geometry, collision and export helpers in `src/utils`. The Rapier test lives in `src/environment/TidalEnvironment.jsx` with force equations in `loads.js`. See [the sketch guide](docs/sketches/README.md) to add another concept.
