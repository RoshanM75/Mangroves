# Mangrove Lab

A browser-based design and load-testing sandbox for a seedling shelter. Build a shelter from individual parts, assign materials and run two designs through the same estuary conditions. The starting geometry follows the coir sleeve and bamboo stakes in the concept. Use the results for comparative screening until you have calibrated them against a physical prototype.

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

For the optional headless integration tests, run `npm run test:browser` and `npm run test:studio` after building. Each uses a locally installed Chromium at `/usr/bin/chromium` or the executable given by `CHROMIUM_PATH`. They serve the built app on a local project subpath and check desktop and mobile controls, storms, debris, failure, CAD files, JSON, material editing, undo, saved comparisons and site import. The pinned Rapier compatibility package can log a WebAssembly initialization deprecation warning.

### GitHub Pages

[Open Mangrove Lab](https://roshanm75.github.io/Mangroves/)

GitHub Pages publishes from the root of `main`. Vite uses `src/index.html` for development. The root `index.html` and `site/` are generated production files. After editing the app, run `npm run build:pages` and commit those outputs with the source changes. GitHub publishes the update when the commit lands on `main`. The separate `npm run build` command produces a portable `dist/` folder for local testing. Run `npm run test:studio -- --pages` after `npm run build:pages` to check the exact root HTML and generated assets at `/Mangroves/`.

All rendering, textures, physics and file generation run locally. The dependencies are open source. Vite writes package notices to `dist/third-party-licenses.md` during the build. Additional notices are in `public/licenses`. No paid API, account key, analytics or remote model is used. GitHub applies its own Codespaces compute and storage allowances. Check your plan and stop unused codespaces to conserve quota.

## Review a design

1. In **Setup**, set the sleeve dimensions and stake length. Pick a growth stage, then adjust the plant. Use **Grid**, **X-ray**, the exploded view or the focus button to inspect the fit. Red highlights flag contact or burial. The 95 mm planting tool and stack of five are clearance estimates.
2. In **Build**, choose a square, hexagonal, circular or tapered body. Pick an aperture pattern. Select a part in the list or in 3D. Use the move or rotate handles, snap, or enter exact values. Try removing one panel, duplicating a stake, and adding a mesh insert, brace, rib, fastener, cap, ring or root guard. Check the assembly warnings. Removing a part changes the solid model, mass, loads, collision surfaces and exports. Finish editing to resume physics.
3. In **Materials**, start from a preset, name a recipe and enter measured properties and their source. Optional ingredient percentages use dry mass and must total 100%. Choose the assignment and **Save & apply recipe**. A selected part can have its own material. The default library contains concept estimates. Changing the recipe percentages alone cannot establish strength or permeability.
4. In **Trials**, save a named version. Edit the design, select the saved version for comparison, choose a scenario and run both. Compare peak force, moment, anchor and strength demand, light, exposure and water speed around the stem. Check the unprotected reference as well. Use the results download to inspect the time series. **Undo** and **Redo** also work with Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z outside text inputs.
5. Try **Thunderstorm**, **Northeast monsoon**, **Hot low tide**, **Flash flood**, **Rapid ebb** or **Spring tides**. These are synthetic stress tests. For observations select **Gauge replay**, a station, the start hour in November 2022 and an assumed bed elevation. Select weather separately. Set current and wave conditions in **Setup**. For a measured deployment, import a [site CSV](public/site-template.csv) instead.
6. In the live viewport, trigger a surge or launch debris. Reset to rerun. Changing a physical input starts a new trial. Inspection toggles preserve the trial. The timeline rate accelerates weather and water levels, while rigid bodies and individual waves advance in simulation seconds. For longer intervals, use the matched comparison.

**Share** copies a URL with parameters, recipes and the assembly. Avoid sensitive notes in shared links. Versions are stored in this browser. A local site series is omitted from the URL. Use **Export** and import the JSON in **Trials** for the full design and site records. Simulation history, camera and the pinned baseline are not restored. Older links and parameter-only specifications use the default assembly.

## Calibration and fabrication

Read the [engineering notes](docs/engineering.md) for input units, [field measurements](docs/engineering.md#what-to-measure), calibration, public data, formulas, assumptions and OpenFOAM instructions. The [validation template](public/validation-template.csv) is intentionally incomplete until you enter measured forces and velocities.

- JSON contains design inputs, installed dimensions, part-level materials and ingredient masses, warnings, estimated loads, seedling clearance and the maximum survived water force.
- Binary STL uses millimetres with +Z up. GLB uses metres with +Y up and named parts. Exports use the assembled geometry at the chosen age and soak level. Reset both for a new, dry fabrication drawing. Check overlapping or disconnected parts, webs, clearances, stock and print bed size in CAD or a slicer before fabrication.
- The OpenFOAM ZIP is a starting case for an external steady-flow simulation. Its STL uses metres. No CFD solver or external service runs inside the browser.

## Code map

| Area | Source |
| --- | --- |
| Controls, HUD and viewport | `src/App.jsx`, `src/components/Parameters.jsx`, `src/components/studio/` |
| Editable parts, recipes, clearance and versions | `src/lab/design.js`, `src/lab/assembly.js`, `src/lab/workspace.js` |
| Hydrostatics, flow, soil and Rapier stepping | `src/environment/immersion.js`, `forces.js`, `support.js`, `TidalEnvironment.jsx` |
| Weather, tides and observations | `src/environment/scenarios.js`, [source records](src/data/sources.csv) |
| Matched comparisons and calibration | `src/lab/compare.js`, `src/lab/calibration.js` |
| CAD, specification and OpenFOAM | `src/utils/cadExport.js`, `exportConfig.js`, `openfoam.js` |

See the [sketch guide](docs/sketches/README.md) to contribute another concept.
