# Mangrove Lab engineering notes

Use the browser to compare designs, spot weak parts and plan physical tests. It combines mesh measurements, a reduced-order water and wind load model, empirical soil resistance and a rigid-body simulation. A green status means the configured thresholds held during this particular trial. Field performance and seedling survival remain unverified.

## What to measure

Start with one documented prototype, one planting site and one seedling species. Save the design JSON with every test. Record the units, IDs, dates, measurement uncertainty and any changes to the test fixture.

| Input | Minimum useful evidence | Where it goes |
| --- | --- | --- |
| Site and datum | Nearest estuary, location, surveyed installation bed relative to a named datum, slope and time zone. Include the connection between the site and gauge zero. | Setup and Trials |
| Coastal history | Local levels, near-bed velocities and directions, sensor elevations, wave height, period and direction, salinity, water and air temperature, wind and rainfall. Include ordinary, spring and storm conditions where available. | [Site template](../public/site-template.csv) |
| Build | Dimensioned plan and section, openings, wall thickness, joint details, bamboo outside and inside diameters, stake positions, lengths and actual embedment | Build, Setup and [sketches](sketches/README.md) |
| Material batches | Dry coir, binder and other ingredient masses, preparation and curing method, dimensions, dry mass, saturated mass, soak duration, apparent submerged weight and swelling. Measure connected pore volume and permeability if possible. | Materials and soak saturation |
| Mechanical tests | Wet elastic modulus, tensile, bending and joint failure forces or strengths. Include dry controls and retained properties after exposure. | One recipe for each tested condition |
| Anchoring | Lateral and pullout force versus displacement at several embedments in representative mud. Record slope, spacing, soil state, erosion, deposition and wrack over time. | Soil, grip and hazard controls |
| Flow and protection | Steady drag, apparent weight and inside velocity at fixed depths, flow directions and speeds, with replicate trials. Repeat with the bare seedling or an instrumented surrogate. Include an independent check set. | [Validation template](../public/validation-template.csv) |
| Biology | Species, age, stem diameter, height, root radius, canopy spread, bending stiffness EI, inside and outside temperatures, acceptable inundation, bending, shade and heat exposure | Growth and protection inputs, project acceptance criteria |

If resources are limited, prioritise the site datum and flow record, actual dimensions, dry and soaked weights, submerged force, one series of stake pull tests and measured inside/outside speeds. Published material values can guide ranges but cannot determine the performance of a particular coir and starch batch.

## Import a site record

Use **Trials → Import site CSV**. Keep the [template](../public/site-template.csv) header exactly. Its five rows are synthetic examples. Supply 2–9,000 complete numeric rows, up to 3 MB. Use a decimal point. Start at hour 0 and increase strictly. Align instruments to the same clock and datum before importing. Split gaps into separate runs. The app interpolates between rows, taking the short arc for directions.

| Field | Definition |
| --- | --- |
| `hour` | Elapsed hours, fractional values allowed |
| `water` | Signed mean surface elevation in metres relative to the initial planting bed. Scour and siltation shift the bed separately. Negative levels represent exposure on a flat bed. |
| `velocity`, `wind` | Horizontal current and wind speeds in m/s |
| `direction`, `windDir`, `waveDir` | Travel **towards** in degrees clockwise from north. Add 180° modulo 360 to meteorological wind-from directions. |
| `rain` | Rainfall rate in mm/h |
| `air`, `temp` | Air and water temperature in °C |
| `salinity` | Practical salinity |
| `wave`, `period` | Wave height in **centimetres**, period in seconds. Use zero height and a valid period for still water. |

This series replaces the selected tide and weather history. Avoid duplicating surge or waves already resolved in your data. Browser versions and exported JSON may contain your uploaded observations. Sharing a URL omits the series and can expose material notes and design values.

## Public examples and data provenance

[Source URLs, queries and metadata](../src/data/sources.csv) accompany the small CSV extracts in `src/data/`. No account, token or network call is required to run the sandbox.

- **UHSLC and NOAA NCEI Joint Archive for Sea Level**. Research Quality Data Set hourly levels for Kelang 140, Penang 144, Cendering 320 and Sandakan 389. Each station has 720 hourly samples from 1 November 2022 00:00 to 30 November 23:00 Malaysia time (UTC+08). Source millimetres are stored as metres. Replay subtracts each station's own monthly mean, then the selected bed offset. The default offset of +25 cm is hypothetical. Gauge zeros differ, and local inundation requires a survey and site transfer. These records contain residuals including meteorological effects. UHSLC permits free redistribution and disclaims warranty and legal use. See its [metadata](https://uhslc.soest.hawaii.edu/erddap/info/global_hourly_rqds/index.html).
- **NASA POWER**. Hourly 2 m temperature, corrected precipitation and 10 m wind at the Kelang grid point (3.05° N, 101.3583° E) over the same month. These gridded estimates replace those three controls. Direction stays user-specified.
- **NOAA NCEI Integrated Surface Database**. Subang 486470-99999, 719 FM-15 and 69 FM-16 reports. Use the latest report less than 90 minutes old, with a reported gust preferred over sustained wind. Available directions are rotated from meteorological bearings. Missing reports flag a fallback to the configured conditions. Rain stays scenario-driven or manual. This inland airport cannot establish shoreline wind or local waves.
- **NOAA CO-OPS**. The independent 480-sample current direction test uses station mi0201, Miami LB1, Florida, bin 1 on 9–10 October 2024 UTC. Its cm/s and bearing conventions provide a software check only. The Malaysian scenarios never use those speeds.

One month cannot establish design extremes or return periods. Water elevation alone cannot determine a horizontal current. Supply local near-bed current and wave data separately. The six named weather and tide stress tests are constructed in [scenarios.js](../src/environment/scenarios.js). For example, the flash flood adds 1.4 m in one hour and the rapid ebb reverses the current. Rain drives the visual rain field. User-entered rates and the scenario control bed change and water levels. The app has no watershed runoff solver.

## How to interpret the calculations

### Geometry, mass and buoyancy

The world uses metres, kilograms, seconds and +Y up. East is +X and north is −Z. A circular sleeve has 24 facets. A tapered sleeve has eight. Aperture cuts, editing transforms and removed parts are shared by the assembly, CAD and physical calculations. The opening slider is a target. Minimum webs, pattern and layout constrain the actual holes.

1. Integrate triangle areas and signed tetrahedral volumes per part. Sum the manufactured pieces, including mating faces. This is a parts list. Intersecting parts can double-count volume, projected area and displacement. Connection warnings use bounding boxes and cannot prove manufacturability. Inspect the solids before relying on a result.
2. Dry mass is the sum of dry bulk density times unswollen volume at the selected age. Wet mass adds the selected fraction of bound water gain. Free water in connected pores is excluded from bound mass. Soak is a prescribed state. Thickness and stake radius change with swelling and age. Strength inputs describe the tested condition. The assumed linear loss over 24 months and squared retention factor on joint capacity require ageing tests.
3. Clip the actual triangle surfaces at the waterline and sloping bed in the current pose, integrating submerged volumes and first moments. Exclude buried volume and the flooded open pore fraction. Use atmospheric UNESCO EOS-80 water density from practical salinity and temperature. The water force acts upward at the combined centre of displaced volume.
4. **Buoyancy** is `ρwater × 9.81 × Vdisplaced`. **Net downward force** is `mwet × 9.81 − buoyancy`. A negative result indicates uplift. The open shelter interior, perforations and hollow stake bore do not displace water. Trapped air, pore pressure within soil and transient absorption require separate measurements. For a sanity check, 1 litre displacing fresh water at 1,000 kg/m³ gives 9.81 N upward.

### Current, waves, debris and soil

- Water drag on each part is `½ ρ Cd multiplier Aeffective |u| u`. Relative velocity combines the current, wave orbital velocity and body point motion. Projected wetted triangle area, material permeability, wrack closure and a downstream load factor determine effective area. Force acts at the projected centre. Above-water wind uses 1.225 kg/m³ air density. Wake shielding and drag coefficients require measurement.
- For the porous path, superficial speed `q` solves `½ρU² = μt q/k + ½ρR q²`, with viscosity 0.001 Pa·s, wall thickness `t`, permeability `k` in m² and empirical resistance `R`. This is a pressure-loss approximation. Separate perforations exist in the mesh. Projected faces can shadow one another, and the browser does not resolve individual turbulent jets.
- The linear wave model solves `ω² = g k tanh(k h)` for wavenumber. It adds surface elevation, depth-dependent orbital speed and an inertia term on stakes. It limits height to 0.78 times water depth and flags high height-to-depth ratios. Treat shallow, breaking and irregular waves as outside the validated range. A manual surge is a 1.25 s half-sine pressure pulse referenced to 0.05 m². Floating debris is a rigid-body impact with simplified flotation.
- Per-stake lateral resistance scales with pressure times diameter times embedded length. Pullout scales with adhesion times wetted perimeter times embedment. Grip, spacing, ageing and joint limits modify capacities. Soil springs and damping act at embedded locations. Bearing supports downward load while anchored. The dynamic solver uses triangular colliders and approximate box inertias about part mass centres. It treats the assembly as one rigid body. No flexible fracture or separate joint separation is solved.
- Combined anchor demand is the Euclidean norm of lateral, uplift and overturning load-to-capacity ratios. Beam stress, direct stress and joint demand screen the weakest part. Release follows a ratio over 1 for more than 0.15 s, zero lateral restraint, tilt over 30°, or base displacement over the greater of 40 mm and 55% of initial depth. These are screening rules. The peak survived water force needs another 0.5 s without failure. It excludes wind and collision impulse.
- Bed and wrack rates are prescribed. While wet, the model erodes above 0.3 m/s, otherwise deposits. Bed change is bounded at ±30 cm. Wrack increases while wet. No sediment mass balance, vegetation feedback or heat-driven change in material strength is assumed.

### Seedling and trial duration

The live clearance check intersects plant geometry with the current shelter meshes and samples leaf burial on the bed. Daily direct light uses 24 sun directions at five positions. It omits clouds and diffuse light. Full submergence uses the highest plant vertex. Overtopping uses the upper bounds of the moving panels, rim and cap. Heat accumulates degree-hours above the selected reference while the plant is not fully submerged. The inside air offset and heat threshold must be measured for the species and site.

Internal velocity is a screen estimate. With effective solidity `s`, covered stem fraction `c` and resistance `R`, the model uses `K = R s² / max(0.05, 1−s)²` and `Uinside = Uoutside (1−c + c/√(1+K))`. Stem deflection uses a uniformly loaded cantilever, `wL⁴/(8EI)`, with 12 mm reference diameter, drag coefficient 1.1 and wetted length `L`. Compare with the same unprotected stem. The approximation becomes unreliable for large deflections, complex bypass flow or a detached shelter.

Rapier uses 1/60 s steps. Weather, tide, exposure, bed and wrack advance with the timeline rate. Zero rate freezes the environmental clock. Individual waves and body dynamics remain in simulation seconds. Matched comparisons use the current plant and environment with each saved design in its installed pose. They sample at most 15 minutes apart and at four phases when there are waves. They report the first threshold crossing, without the live release delay, transient impacts or subsequent motion. Short events can be missed. Use a live trial for transient behaviour.

## Fit coefficients and check errors

1. Set the exact assembly, salinity, temperature, soak, bed and wrack state used in the experiment. Keep them fixed throughout one [validation file](../public/validation-template.csv). Use steady runs with no wind or waves and the assembly held in place.
2. Supply 3–100 rows. Enter `fit` for at least two wetted calibration cases and `check` for at least one separate case. Use different speeds and depths. Record water level in metres, speed in m/s, travel direction in degrees, measured drag magnitude in N, internal speed in m/s, and signed net downward force in N. Fill every field and tare the instrument and fixture. Reserve separate runs for checking before fitting.
3. In **Trials → Flume calibration**, load the file. The tool fits a global drag multiplier by least squares, bounded to 0.05–5, and searches screen resistance from 0 to 100 in increments of 0.1. Review the independent mean absolute errors for drag, internal speed and net downward force. Apparent weight is checked independently of the fit.
4. Apply the fit only if errors are acceptable for the intended use. Keep the source data and report the tested range with the design. The coefficients remain editable and may cease to apply after changing geometry or material. Repeat the checks for new conditions. Never infer a safety factor from a single successful run.

## Optional OpenFOAM check

Select **Export → OpenFOAM** at a positive current and 0.05–3 m water depth. Extract the ZIP and use an OpenCFD v1912 environment in that directory.

```sh
blockMesh
snappyHexMesh -overwrite
checkMesh
```

Inspect the mesh and probe positions, then run `simpleFoam`. The case uses metres, +Z up, +X along flow, a no-slip flat bed, a rigid lid, slip sides and a stationary shelter. The k–ω SST case resolves meshed apertures, treats the remaining material as impermeable and omits the plant, waves, debris and bed slope. Inspect `postProcessing/resistance` and `postProcessing/stemProbes`. Verify continuity, residual histories, wall resolution, mesh and domain independence, then compare with flume measurements.

The example export at 0.25 m depth, 0.45 m/s towards 90° passed `checkMesh` with 173,299 cells. A 60-iteration test produced forces, moments and three velocity probes using Debian OpenFOAM 1912.200626-1+b1. Another package revision (1912.200626-3+b1) had a function-object initialisation issue in the test environment. The smoke test verifies the file workflow only. It does not establish convergence or validate any other design.

## Further references

- [UNESCO 1983, Algorithms for computation of fundamental properties of seawater](https://unesdoc.unesco.org/ark:/48223/pf0000059832) for EOS-80.
- [NASA Glenn drag equation](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-equation/), [OpenFOAM porous pressure jump](https://cpp.openfoam.org/v10/classFoam_1_1porousBafflePressureFvPatchField.html#details) and [net loading by flow angle](https://www.mdpi.com/2077-1312/11/6/1148) for model context. These references do not establish coefficients for this shelter.
- [METMalaysia weather phenomena](https://www.met.gov.my/en/pendidikan/fenomena-cuaca/) and [Awang, 2010](https://hdl.handle.net/10289/4280) for regional context.
