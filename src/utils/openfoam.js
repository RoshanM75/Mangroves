// OpenCFD OpenFOAM v1912. This is an offline, fixed-geometry steady flow
// experiment with a rigid lid. No solver binaries are bundled with the site.
import { STLExporter } from 'three/addons/exporters/STLExporter.js'
import { zipSync, strToU8 } from 'three/addons/libs/fflate.module.js'
import { fabricationModel } from './cadExport.js'
import { density } from '../environment/scenarios.js'
import { sleeveGeometry } from './geometry.js'
import { canJoin } from './cadExport.js'

export function openFoamCase({ p, env, model, design, d, parts }) {
  const files = {}
  function add(path, contents) {
    files[path] = strToU8(contents)
  }
  function dict(path, text, type = 'dictionary') {
    add(
      path,
      'FoamFile\n{\n version 2.0;\n format ascii;\n class ' +
        type +
        ';\n object ' +
        path.split('/').pop() +
        ';\n}\n' +
        text +
        '\n',
    )
  }
  const depth = env.water - env.scour * 0.01
  if (depth < 0.05 || depth > 3 || !env.velocity)
    throw Error('Use 0.05–3 m water depth and a nonzero current')
  const sleeve = canJoin(design, p) ? sleeveGeometry(d) : null
  const assembly = fabricationModel(d, parts, sleeve)
  assembly.rotation.set(Math.PI / 2, ((env.direction - 90) * Math.PI) / 180, 0, 'XYZ')
  assembly.position.z = -env.scour * 0.01
  assembly.updateMatrixWorld(true)
  files['constant/triSurface/shelter.stl'] = new Uint8Array(
    new STLExporter().parse(assembly, { binary: true }).buffer,
  )
  sleeve?.dispose()
  assembly.children.forEach((m) => m.material.dispose())
  const height = Number(depth.toFixed(5))
  const probes = [-0.55, 0, 0.38]
    .map((x) => '(' + x + ' 0.001 ' + Math.min(height * 0.45, 0.12) + ')')
    .join(' ')
  const rho = density(p.salinity, p.temp)
  dict(
    'system/controlDict',
    `application simpleFoam;
startFrom startTime;
startTime 0;
stopAt endTime;
endTime 400;
deltaT 1;
writeControl timeStep;
writeInterval 100;
writePrecision 9;
runTimeModifiable true;
functions
{
    resistance
    {
        type forces;
        libs ("libforces.so");
        patches ("shelter.*");
        rho rhoInf;
        rhoInf ${rho};
        CofR (0 0 0);
        writeControl timeStep;
        writeInterval 1;
    }
    stemProbes
    {
        type probes;
        libs ("libsampling.so");
        writeControl timeStep;
        writeInterval 1;
        fields (U p);
        probeLocations (${probes});
    }
}`,
  )
  dict(
    'system/blockMeshDict',
    `scale 1;
vertices
(
 (-1.2 -0.8 0) (2.8 -0.8 0) (2.8 0.8 0) (-1.2 0.8 0)
 (-1.2 -0.8 ${height}) (2.8 -0.8 ${height}) (2.8 0.8 ${height}) (-1.2 0.8 ${height})
);
blocks (hex (0 1 2 3 4 5 6 7) (80 32 ${Math.max(3, Math.ceil(height / 0.05))}) simpleGrading (1 1 1));
edges ();
boundary (
 inlet { type patch; faces ((0 4 7 3)); }
 outlet { type patch; faces ((1 2 6 5)); }
 bed { type wall; faces ((0 3 2 1)); }
 free { type patch; faces ((4 5 6 7) (0 1 5 4) (2 3 7 6)); }
);
mergePatchPairs ();`,
  )
  dict(
    'system/snappyHexMeshDict',
    `castellatedMesh true;
snap true;
addLayers false;
geometry { shelter.stl { type triSurfaceMesh; name shelter; } }
castellatedMeshControls {
 maxLocalCells 900000;
 maxGlobalCells 1800000;
 minRefinementCells 0;
 nCellsBetweenLevels 3;
 features ();
 refinementSurfaces { shelter { level (4 4); patchInfo { type wall; } } }
 resolveFeatureAngle 30;
 refinementRegions {}
 locationInMesh (-0.923 0.271 ${height * 0.417});
 allowFreeStandingZoneFaces true;
}
snapControls {
 nSmoothPatch 3;
 tolerance 1.5;
 nSolveIter 30;
 nRelaxIter 5;
 nFeatureSnapIter 6;
 implicitFeatureSnap true;
 explicitFeatureSnap false;
 multiRegionFeatureSnap false;
}
addLayersControls { relativeSizes true; layers {}; }
meshQualityControls
{
 #includeEtc "caseDicts/mesh/generation/meshQualityDict.cfg"
 maxBoundarySkewness 3.4;
 maxInternalSkewness 3.4;
}
mergeTolerance 1e-6;`,
  )
  dict(
    'system/fvSchemes',
    `ddtSchemes { default steadyState; }
gradSchemes { default cellLimited Gauss linear 1; }
divSchemes {
 default none;
 div(phi,U) bounded Gauss upwind;
 div(phi,k) bounded Gauss upwind;
 div(phi,omega) bounded Gauss upwind;
 div((nuEff*dev2(T(grad(U))))) Gauss linear;
}
laplacianSchemes { default Gauss linear limited 0.5; }
interpolationSchemes { default linear; }
snGradSchemes { default limited 0.5; }
wallDist { method meshWave; }`,
  )
  dict(
    'system/fvSolution',
    `solvers {
 p { solver GAMG; tolerance 1e-7; relTol 0.05; smoother GaussSeidel; }
 "(U|k|omega)" { solver smoothSolver; smoother symGaussSeidel; tolerance 1e-7; relTol 0.05; }
}
SIMPLE { nNonOrthogonalCorrectors 1; }
relaxationFactors { fields { p 0.3; } equations { U 0.65; k 0.6; omega 0.6; } }`,
  )
  dict('constant/transportProperties', 'transportModel Newtonian;\nnu [0 2 -1 0 0 0 0] 1e-6;')
  dict(
    'constant/turbulenceProperties',
    'simulationType RAS;\nRAS { RASModel kOmegaSST; turbulence on; printCoeffs on; }',
  )
  const speed = env.velocity,
    k = 1.5 * (speed * 0.05) ** 2
  for (const [key, dim, value, wall] of [
    ['U', '1 -1', '(' + speed + ' 0 0)', 'noSlip'],
    ['p', '2 -2', '0', 'zeroGradient'],
    ['k', '2 -2', k, 'kqRWallFunction'],
    ['omega', '0 -1', Math.sqrt(k) / (0.09 ** 0.25 * 0.012), 'omegaWallFunction'],
    ['nut', '2 -1', 0, 'nutkWallFunction'],
  ]) {
    const field = 'value uniform ' + value + ';'
    dict(
      '0/' + key,
      `dimensions [0 ${dim} 0 0 0 0];
internalField uniform ${value};
boundaryField {
 inlet { type ${key === 'p' ? 'zeroGradient' : key === 'nut' ? 'calculated' : 'fixedValue'}; ${field} }
 outlet { type ${key === 'p' ? 'fixedValue' : key === 'nut' ? 'calculated' : 'zeroGradient'}; ${field} }
 "(bed|shelter.*)" { type ${wall}; ${field} }
 free { type slip; }
}`,
      key === 'U' ? 'volVectorField' : 'volScalarField',
    )
  }
  add(
    'README.txt',
    `Mangrove Lab | steady channel screening case
Use an OpenCFD v1912 shell in the extracted directory.
1. blockMesh
2. snappyHexMesh -overwrite
3. checkMesh
4. Inspect the mesh, especially web thickness, openings, solid connections and probe locations. Refine as required.
5. simpleFoam
6. Inspect postProcessing/resistance and postProcessing/stemProbes. Verify residuals, mass balance, y+, domain independence and grid convergence.

STL is in metres. Z points up. X follows a current toward ${env.direction} degrees at ${speed} m/s. Flat no-slip bed, ${height} m rigid lid, slip sides, 5% inlet turbulence and 12 mm turbulence length. Water kinematic viscosity is fixed at 1e-6 m2/s. Pressure is kinematic. The probes sample upstream, near the stem axis and in the wake. Velocities at the nominal stem exclude the plant itself.
This template resolves explicit openings. The remaining material is treated as impermeable. No waves, bed slope, debris, moving structure, growth or free-surface effects. Validate against flume tests. Cases with too little depth, thin or disconnected parts may need manual remeshing.`,
  )
  return zipSync(files)
}
