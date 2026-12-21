# Add a shelter concept

1. Save your own sketch here as `YYYY-MM-DD-short-name.png`, `.jpg`, `.svg` or `.pdf`. Keep original scans. Include a front view, plan view and section if possible.
2. Add a matching Markdown note. Specify at least one measured length, the units, material, assembly order, top opening, wall profile, hole pattern, fasteners and embedment. Mark inferred dimensions and any part that should stay unchanged.
3. First try the **Build** tab and export a matching JSON design. To implement a new family of shapes, extend the catalogue in `src/lab/design.js` and its solid generator in `src/lab/assembly.js`. Dropping a drawing here does not run an automatic conversion or upload it to a service.
4. Keep internal coordinates in meters with +Y up and the original bed at zero. Share the new geometry with the BOM, upright CAD export, slot tests and clearance model. Verify the clipped loading area in `src/environment/forces.js` and check contact in Rapier. Include a regression test for the new part.
5. Test small, nominal and extreme settings with `npm test`. Check `npm run build`, the exploded view, and the scale of a known dimension in a slicer. Record a screenshot and exported JSON next to the sketch.
