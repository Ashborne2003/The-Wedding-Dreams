import * as THREE from 'three';
import { DecorPresetId } from '@/lib/decorStudioTypes';
import {
  buildCandleCluster,
  buildCrystalChandelier,
  buildFabricSwag,
  buildFairyLightCurtain,
  buildFloorUplightCanister,
  buildFloralArchRing,
  buildFloralCluster,
  buildFloralUrn,
  buildLayeredArchPanel,
  buildOrnatePillar,
  buildPleatedDrape,
  buildRoyalSideChair,
  buildRoyalSofa,
  buildStagePlatform,
  buildWalkwayCarpet,
  DecorMaterialPalette,
  seededRand,
} from './sharedBuilders';

export interface PresetBuildResult {
  root: THREE.Group;
  chandeliersGroup: THREE.Group;
  chandelierAnchors: THREE.Group[];
  floralUrnsGroup: THREE.Group;
  urnAnchors: THREE.Group[];
  floorCandlesGroup: THREE.Group;
  fairyLightsGroup: THREE.Group;
  walkwayCarpetGroup: THREE.Group;
  chandelierLights: THREE.PointLight[];
  uplightPositions: THREE.Vector3[];
  stageFocalTarget: THREE.Vector3;
  animatedFlames: THREE.Object3D[];
  animatedFairyBulbs: THREE.Mesh[];
  dispose: () => void;
}

function createEmptyPresetContainers() {
  const root = new THREE.Group();
  const structureGroup = new THREE.Group();
  const chandeliersGroup = new THREE.Group();
  const floralUrnsGroup = new THREE.Group();
  const floorCandlesGroup = new THREE.Group();
  const fairyLightsGroup = new THREE.Group();
  const walkwayCarpetGroup = new THREE.Group();

  root.add(
    structureGroup,
    chandeliersGroup,
    floralUrnsGroup,
    floorCandlesGroup,
    fairyLightsGroup,
    walkwayCarpetGroup
  );

  return {
    root,
    structureGroup,
    chandeliersGroup,
    floralUrnsGroup,
    floorCandlesGroup,
    fairyLightsGroup,
    walkwayCarpetGroup,
  };
}

function disposeGroupGeometries(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
      if (obj.geometry) {
        geometries.add(obj.geometry);
      }
    }
  });
  geometries.forEach((g) => g.dispose());
}

/**
 * Helper to place a chandelier inside `chandeliersGroup` anchored at its ceiling point.
 */
function placeChandelier(
  palette: DecorMaterialPalette,
  parent: THREE.Group,
  anchors: THREE.Group[],
  lights: THREE.PointLight[],
  pos: [number, number, number],
  tiers: 2 | 3,
  dropLength = 1.35
) {
  const { group, light } = buildCrystalChandelier(palette, {
    tiers,
    dropLength,
  });
  group.position.set(...pos);
  parent.add(group);
  anchors.push(group);
  lights.push(light);
}

/**
 * Helper to place a floral urn inside `floralUrnsGroup` anchored at its floor base.
 */
function placeUrn(
  palette: DecorMaterialPalette,
  parent: THREE.Group,
  anchors: THREE.Group[],
  pos: [number, number, number],
  seed: number
) {
  const urn = buildFloralUrn(palette, { seed });
  urn.position.set(...pos);
  parent.add(urn);
  anchors.push(urn);
}

/**
 * Helper to place candle clusters cleanly.
 */
function placeCandles(
  palette: DecorMaterialPalette,
  parent: THREE.Group,
  flames: THREE.Object3D[],
  positions: [number, number, number][]
) {
  for (const pos of positions) {
    const { group, flames: clusterFlames } = buildCandleCluster(palette);
    group.position.set(...pos);
    parent.add(group);
    flames.push(...clusterFlames);
  }
}

/* ==========================================================================
   PRESET 1: ARCHED PANELS STAGE
   ========================================================================== */
export function buildArchedStagePreset(
  palette: DecorMaterialPalette
): PresetBuildResult {
  const containers = createEmptyPresetContainers();
  const {
    root,
    structureGroup,
    chandeliersGroup,
    floralUrnsGroup,
    floorCandlesGroup,
    fairyLightsGroup,
    walkwayCarpetGroup,
  } = containers;

  const chandelierAnchors: THREE.Group[] = [];
  const urnAnchors: THREE.Group[] = [];
  const chandelierLights: THREE.PointLight[] = [];
  const animatedFlames: THREE.Object3D[] = [];
  const animatedFairyBulbs: THREE.Mesh[] = [];
  const uplightPositions: THREE.Vector3[] = [];

  const stageZ = -2.4;
  const stageH = 0.46;

  // Stage Riser Platform
  const platform = buildStagePlatform(palette, {
    width: 8.8,
    depth: 4.5,
    height: stageH,
    stepCount: 2,
    stepWidth: 3.4,
  });
  platform.position.set(0, 0, stageZ);
  structureGroup.add(platform);

  // Stage top central carpet rug under sofa
  const stageRug = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.015, 2.3),
    palette.carpetMat
  );
  stageRug.position.set(0, stageH + 0.008, stageZ + 0.25);
  stageRug.receiveShadow = true;
  structureGroup.add(stageRug);

  const stageRugBorder = new THREE.Mesh(
    new THREE.BoxGeometry(4.56, 0.012, 2.46),
    palette.carpetBorderMat
  );
  stageRugBorder.position.set(0, stageH + 0.005, stageZ + 0.25);
  structureGroup.add(stageRugBorder);

  // Plush Couple Sofa
  const sofa = buildRoyalSofa(palette);
  sofa.position.set(0, stageH, stageZ + 0.15);
  structureGroup.add(sofa);

  // Layered Royal Arches Backdrop
  const centerArch = buildLayeredArchPanel(palette, {
    width: 3.3,
    height: 4.5,
    depth: 0.22,
    withInnerDrape: true,
  });
  centerArch.position.set(0, stageH, stageZ - 1.55);
  structureGroup.add(centerArch);

  for (const side of [-1, 1]) {
    const midArch = buildLayeredArchPanel(palette, {
      width: 2.3,
      height: 3.9,
      depth: 0.18,
      withInnerDrape: true,
    });
    midArch.position.set(side * 2.25, stageH, stageZ - 1.25);
    midArch.rotation.y = -side * 0.14;
    structureGroup.add(midArch);

    const wingArch = buildLayeredArchPanel(palette, {
      width: 1.85,
      height: 3.3,
      depth: 0.16,
      withInnerDrape: true,
    });
    wingArch.position.set(side * 3.65, stageH, stageZ - 0.72);
    wingArch.rotation.y = -side * 0.34;
    structureGroup.add(wingArch);
  }

  // Side Floral Arches framing the couple zone
  for (const side of [-1, 1]) {
    const floralArch = buildFloralArchRing(palette, {
      radius: 1.65,
      tubeRadius: 0.16,
      arcStart: -0.1,
      arcEnd: Math.PI + 0.1,
      bloomCount: 68,
      seed: side === -1 ? 301 : 302,
    });
    floralArch.position.set(side * 2.35, stageH + 1.5, stageZ - 0.45);
    floralArch.rotation.y = -side * 0.22;
    structureGroup.add(floralArch);

    // Floral arch pedestal columns
    for (const offset of [-1.62, 1.62]) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.1, 1.52, 12),
        palette.goldTrimMat
      );
      col.position.set(
        side * 2.35 + Math.cos(side * -0.22) * offset,
        stageH + 0.76,
        stageZ - 0.45 - Math.sin(side * -0.22) * offset
      );
      col.castShadow = true;
      structureGroup.add(col);
    }
  }

  // Ambient Backdrop Uplights
  const uplightCoords: [number, number, number][] = [
    [-2.4, stageH, stageZ - 1.0],
    [-0.9, stageH, stageZ - 1.28],
    [0.9, stageH, stageZ - 1.28],
    [2.4, stageH, stageZ - 1.0],
  ];
  for (const [ux, uy, uz] of uplightCoords) {
    const canister = buildFloorUplightCanister(palette);
    canister.position.set(ux, uy, uz);
    structureGroup.add(canister);
    uplightPositions.push(new THREE.Vector3(ux, uy + 0.3, uz));
  }

  // Subtle overhead rigging bar for chandeliers
  const rigBeam = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 0.1, 0.12),
    palette.goldTrimMat
  );
  rigBeam.position.set(0, 5.45, stageZ + 0.25);
  chandeliersGroup.add(rigBeam);

  // Modular: Chandeliers
  placeChandelier(
    palette,
    chandeliersGroup,
    chandelierAnchors,
    chandelierLights,
    [0, 5.4, stageZ + 0.25],
    3,
    1.35
  );
  placeChandelier(
    palette,
    chandeliersGroup,
    chandelierAnchors,
    chandelierLights,
    [-2.4, 5.4, stageZ + 0.25],
    2,
    1.15
  );
  placeChandelier(
    palette,
    chandeliersGroup,
    chandelierAnchors,
    chandelierLights,
    [2.4, 5.4, stageZ + 0.25],
    2,
    1.15
  );

  // Modular: Floral Urns
  placeUrn(palette, floralUrnsGroup, urnAnchors, [-4.15, 0, -0.35], 11);
  placeUrn(palette, floralUrnsGroup, urnAnchors, [4.15, 0, -0.35], 12);
  placeUrn(palette, floralUrnsGroup, urnAnchors, [-1.75, 0, 1.35], 13);
  placeUrn(palette, floralUrnsGroup, urnAnchors, [1.75, 0, 1.35], 14);

  // Modular: Floor Candles
  placeCandles(palette, floorCandlesGroup, animatedFlames, [
    [-2.35, 0, 0.05],
    [2.35, 0, 0.05],
    [-1.45, 0, 2.55],
    [1.45, 0, 2.55],
    [-1.45, 0, 5.1],
    [1.45, 0, 5.1],
  ]);

  // Modular: Fairy Light Curtain
  const fairy = buildFairyLightCurtain(palette, {
    width: 7.4,
    height: 4.1,
    baseY: stageH + 0.15,
    z: stageZ - 1.72,
    strands: 16,
    bulbsPerStrand: 7,
  });
  fairyLightsGroup.add(fairy.group);
  animatedFairyBulbs.push(...fairy.bulbs);

  // Modular: Walkway Carpet
  const walkway = buildWalkwayCarpet(palette, {
    width: 2.05,
    length: 8.2,
    startZ: 0.72,
  });
  walkwayCarpetGroup.add(walkway);

  return {
    root,
    chandeliersGroup,
    chandelierAnchors,
    floralUrnsGroup,
    urnAnchors,
    floorCandlesGroup,
    fairyLightsGroup,
    walkwayCarpetGroup,
    chandelierLights,
    uplightPositions,
    stageFocalTarget: new THREE.Vector3(0, 1.8, stageZ),
    animatedFlames,
    animatedFairyBulbs,
    dispose: () => disposeGroupGeometries(root),
  };
}

/* ==========================================================================
   PRESET 2: CHANDELIER DARBAR
   ========================================================================== */
export function buildChandelierDarbarPreset(
  palette: DecorMaterialPalette
): PresetBuildResult {
  const containers = createEmptyPresetContainers();
  const {
    root,
    structureGroup,
    chandeliersGroup,
    floralUrnsGroup,
    floorCandlesGroup,
    fairyLightsGroup,
    walkwayCarpetGroup,
  } = containers;

  const chandelierAnchors: THREE.Group[] = [];
  const urnAnchors: THREE.Group[] = [];
  const chandelierLights: THREE.PointLight[] = [];
  const animatedFlames: THREE.Object3D[] = [];
  const animatedFairyBulbs: THREE.Mesh[] = [];
  const uplightPositions: THREE.Vector3[] = [];

  const stageZ = -2.35;
  const stageH = 0.42;
  const canopyY = 5.25;

  // Stage Riser Platform
  const platform = buildStagePlatform(palette, {
    width: 9.2,
    depth: 5.0,
    height: stageH,
    stepCount: 2,
    stepWidth: 3.6,
  });
  platform.position.set(0, 0, stageZ);
  structureGroup.add(platform);

  // Central stage carpet under seating
  const stageCarpet = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.015, 3.0),
    palette.carpetMat
  );
  stageCarpet.position.set(0, stageH + 0.008, stageZ + 0.15);
  stageCarpet.receiveShadow = true;
  structureGroup.add(stageCarpet);

  // Grand Pleated Draped Backdrop Wall
  const backDrape = buildPleatedDrape(palette.drapeMat, 8.6, 4.7, 16, 0.075);
  backDrape.position.set(0, stageH + 2.35, stageZ - 2.05);
  structureGroup.add(backDrape);

  // Accent side curtain panels
  for (const side of [-1, 1]) {
    const sideAccent = buildPleatedDrape(
      palette.drapeAccentMat,
      1.6,
      4.7,
      5,
      0.06
    );
    sideAccent.position.set(side * 3.4, stageH + 2.35, stageZ - 1.92);
    structureGroup.add(sideAccent);
  }

  // 4 Ornate Fluted Pillars supporting the Darbar Canopy
  const pillarCoords: [number, number][] = [
    [-4.1, stageZ - 1.9],
    [4.1, stageZ - 1.9],
    [-4.1, stageZ + 1.9],
    [4.1, stageZ + 1.9],
  ];
  for (const [px, pz] of pillarCoords) {
    const pillar = buildOrnatePillar(
      palette,
      canopyY - stageH,
      0.22,
      true
    );
    pillar.position.set(px, stageH, pz);
    structureGroup.add(pillar);
  }

  // Overhead Canopy Cornice Beams
  const frontBeam = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 0.24, 0.28),
    palette.goldTrimMat
  );
  frontBeam.position.set(0, canopyY, stageZ + 1.9);
  structureGroup.add(frontBeam);

  const backBeam = frontBeam.clone();
  backBeam.position.set(0, canopyY, stageZ - 1.9);
  structureGroup.add(backBeam);

  for (const side of [-1, 1]) {
    const sideBeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.24, 4.1),
      palette.goldTrimMat
    );
    sideBeam.position.set(side * 4.1, canopyY, stageZ);
    structureGroup.add(sideBeam);
  }

  // Grand Draped Canopy Swags (Front, Mid, and Side Ceiling Swags)
  for (const zOff of [-1.7, -0.5, 0.7, 1.85]) {
    const swag = buildFabricSwag(palette.drapeMat, 8.2, 0.55, 0.65);
    swag.position.set(0, canopyY - 0.05, stageZ + zOff);
    structureGroup.add(swag);
  }

  // Floral cornice garland across front beam
  const corniceFloral = buildFloralCluster(palette, {
    radius: 0.42,
    count: 20,
    seed: 55,
    bloomSize: 0.1,
  });
  corniceFloral.scale.set(2.4, 0.55, 0.6);
  corniceFloral.position.set(0, canopyY - 0.05, stageZ + 2.05);
  structureGroup.add(corniceFloral);

  // Regal Velvet Couple Sofa + 2 Side Chairs + Low Center Table
  const sofa = buildRoyalSofa(palette);
  sofa.position.set(0, stageH, stageZ - 0.55);
  structureGroup.add(sofa);

  for (const side of [-1, 1]) {
    const chair = buildRoyalSideChair(palette);
    chair.position.set(side * 2.15, stageH, stageZ + 0.15);
    chair.rotation.y = -side * 0.48;
    structureGroup.add(chair);
  }

  // Center low coffee table
  const tableTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.58, 0.04, 24),
    palette.stageDeckMat
  );
  tableTop.position.set(0, stageH + 0.36, stageZ + 0.65);
  tableTop.castShadow = true;
  structureGroup.add(tableTop);

  const tableBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.34, 0.34, 16),
    palette.goldTrimMat
  );
  tableBase.position.set(0, stageH + 0.17, stageZ + 0.65);
  structureGroup.add(tableBase);

  // Uplights at pillar bases
  for (const [ux, uz] of [
    [-3.1, stageZ - 1.7],
    [-1.1, stageZ - 1.7],
    [1.1, stageZ - 1.7],
    [3.1, stageZ - 1.7],
  ]) {
    const canister = buildFloorUplightCanister(palette);
    canister.position.set(ux, stageH, uz);
    structureGroup.add(canister);
    uplightPositions.push(new THREE.Vector3(ux, stageH + 0.3, uz));
  }

  // Modular: Tiered Crystal Chandeliers
  placeChandelier(
    palette,
    chandeliersGroup,
    chandelierAnchors,
    chandelierLights,
    [0, canopyY - 0.06, stageZ + 0.15],
    3,
    1.55
  );
  placeChandelier(
    palette,
    chandeliersGroup,
    chandelierAnchors,
    chandelierLights,
    [-2.45, canopyY - 0.06, stageZ + 0.35],
    2,
    1.25
  );
  placeChandelier(
    palette,
    chandeliersGroup,
    chandelierAnchors,
    chandelierLights,
    [2.45, canopyY - 0.06, stageZ + 0.35],
    2,
    1.25
  );
  // Aisle chandelier
  placeChandelier(
    palette,
    chandeliersGroup,
    chandelierAnchors,
    chandelierLights,
    [0, canopyY + 0.1, 3.3],
    2,
    1.35
  );

  // Modular: Floral Urns
  placeUrn(palette, floralUrnsGroup, urnAnchors, [-4.3, 0, 0.35], 21);
  placeUrn(palette, floralUrnsGroup, urnAnchors, [4.3, 0, 0.35], 22);
  placeUrn(palette, floralUrnsGroup, urnAnchors, [-1.85, 0, 2.0], 23);
  placeUrn(palette, floralUrnsGroup, urnAnchors, [1.85, 0, 2.0], 24);

  // Modular: Candle Clusters
  placeCandles(palette, floorCandlesGroup, animatedFlames, [
    [-2.45, 0, 0.4],
    [2.45, 0, 0.4],
    [-1.5, 0, 3.2],
    [1.5, 0, 3.2],
    [-1.5, 0, 5.8],
    [1.5, 0, 5.8],
  ]);

  // Modular: Fairy Lights Curtain
  const fairy = buildFairyLightCurtain(palette, {
    width: 8.2,
    height: 4.3,
    baseY: stageH + 0.2,
    z: stageZ - 1.92,
    strands: 18,
    bulbsPerStrand: 8,
  });
  fairyLightsGroup.add(fairy.group);
  animatedFairyBulbs.push(...fairy.bulbs);

  // Modular: Grand Aisle Carpet
  const walkway = buildWalkwayCarpet(palette, {
    width: 2.2,
    length: 8.4,
    startZ: 0.98,
  });
  walkwayCarpetGroup.add(walkway);

  return {
    root,
    chandeliersGroup,
    chandelierAnchors,
    floralUrnsGroup,
    urnAnchors,
    floorCandlesGroup,
    fairyLightsGroup,
    walkwayCarpetGroup,
    chandelierLights,
    uplightPositions,
    stageFocalTarget: new THREE.Vector3(0, 1.9, stageZ),
    animatedFlames,
    animatedFairyBulbs,
    dispose: () => disposeGroupGeometries(root),
  };
}

/* ==========================================================================
   PRESET 3: ROYAL 4-PILLAR MANDAP
   ========================================================================== */
export function buildRoyalMandapPreset(
  palette: DecorMaterialPalette
): PresetBuildResult {
  const containers = createEmptyPresetContainers();
  const {
    root,
    structureGroup,
    chandeliersGroup,
    floralUrnsGroup,
    floorCandlesGroup,
    fairyLightsGroup,
    walkwayCarpetGroup,
  } = containers;

  const chandelierAnchors: THREE.Group[] = [];
  const urnAnchors: THREE.Group[] = [];
  const chandelierLights: THREE.PointLight[] = [];
  const animatedFlames: THREE.Object3D[] = [];
  const animatedFairyBulbs: THREE.Mesh[] = [];
  const uplightPositions: THREE.Vector3[] = [];

  const mandapZ = -2.25;
  const stageH = 0.45;
  const pillarSpan = 2.25;
  const beamY = 4.3;

  // Raised Square Mandap Vedi Platform
  const platform = buildStagePlatform(palette, {
    width: 5.8,
    depth: 5.8,
    height: stageH,
    stepCount: 2,
    stepWidth: 2.9,
  });
  platform.position.set(0, 0, mandapZ);
  structureGroup.add(platform);

  // Vedi woven central carpet
  const vediRug = new THREE.Mesh(
    new THREE.BoxGeometry(4.3, 0.015, 4.3),
    palette.carpetMat
  );
  vediRug.position.set(0, stageH + 0.008, mandapZ);
  vediRug.receiveShadow = true;
  structureGroup.add(vediRug);

  // 4 Draped Mandap Pillars with Spiral Floral Garlands
  const pillarOffsets: [number, number][] = [
    [-pillarSpan, mandapZ - pillarSpan],
    [pillarSpan, mandapZ - pillarSpan],
    [-pillarSpan, mandapZ + pillarSpan],
    [pillarSpan, mandapZ + pillarSpan],
  ];

  const garlandBloomGeo = new THREE.IcosahedronGeometry(0.085, 1);

  pillarOffsets.forEach(([px, pz], idx) => {
    const pillar = buildOrnatePillar(palette, beamY - stageH, 0.19, true);
    pillar.position.set(px, stageH, pz);
    structureGroup.add(pillar);

    // Spiral floral garland wrapping each pillar
    const spiralSteps = 22;
    for (let i = 0; i < spiralSteps; i++) {
      const t = i / (spiralSteps - 1);
      const angle = t * Math.PI * 4 + idx;
      const gy = stageH + 0.55 + t * (beamY - stageH - 0.9);
      const gr = 0.23;
      const mat =
        i % 2 === 0 ? palette.flowerPrimaryMat : palette.flowerSecondaryMat;
      const bloom = new THREE.Mesh(garlandBloomGeo, mat);
      bloom.position.set(
        px + Math.cos(angle) * gr,
        gy,
        pz + Math.sin(angle) * gr
      );
      structureGroup.add(bloom);
    }

    // Uplight at base of each pillar
    const canister = buildFloorUplightCanister(palette);
    canister.position.set(px * 0.82, stageH, pz + (pz > mandapZ ? -0.35 : 0.35));
    structureGroup.add(canister);
    uplightPositions.push(
      new THREE.Vector3(px * 0.82, stageH + 0.3, pz + (pz > mandapZ ? -0.35 : 0.35))
    );
  });

  // 4 Upper Cornice Beams + Scalloped Toran Valances
  const beamLen = pillarSpan * 2 + 0.45;
  for (const side of [-1, 1]) {
    const zBeam = new THREE.Mesh(
      new THREE.BoxGeometry(beamLen, 0.22, 0.24),
      palette.goldTrimMat
    );
    zBeam.position.set(0, beamY, mandapZ + side * pillarSpan);
    structureGroup.add(zBeam);

    const xBeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.22, beamLen),
      palette.goldTrimMat
    );
    xBeam.position.set(side * pillarSpan, beamY, mandapZ);
    structureGroup.add(xBeam);

    // Floral swags along front & back beams
    const beamSwag = buildFabricSwag(palette.drapeAccentMat, pillarSpan * 2, 0.38, 0.4);
    beamSwag.position.set(0, beamY - 0.08, mandapZ + side * (pillarSpan + 0.08));
    structureGroup.add(beamSwag);
  }

  // Hanging Floral Strings (vertical mogra/genda garlands with gold bells)
  const stringBloomGeo = new THREE.SphereGeometry(0.052, 6, 6);
  const bellGeo = new THREE.ConeGeometry(0.05, 0.08, 10);
  const rand = seededRand(88);

  const beamSides: { axis: 'x' | 'z'; fixed: number }[] = [
    { axis: 'z', fixed: mandapZ + pillarSpan },
    { axis: 'z', fixed: mandapZ - pillarSpan },
    { axis: 'x', fixed: -pillarSpan },
    { axis: 'x', fixed: pillarSpan },
  ];

  beamSides.forEach((b) => {
    const count = 9;
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const offset = (t - 0.5) * (pillarSpan * 1.85);
      const drop = 0.48 + Math.sin(t * Math.PI) * 0.32;
      const sx = b.axis === 'z' ? offset : b.fixed;
      const sz = b.axis === 'z' ? b.fixed : mandapZ + offset;

      const beads = 4;
      for (let k = 0; k < beads; k++) {
        const bead = new THREE.Mesh(
          stringBloomGeo,
          (k + i) % 2 === 0
            ? palette.flowerPrimaryMat
            : palette.flowerSecondaryMat
        );
        bead.position.set(sx, beamY - 0.16 - k * (drop / beads), sz);
        bead.scale.setScalar(0.85 + rand() * 0.3);
        structureGroup.add(bead);
      }

      const bell = new THREE.Mesh(bellGeo, palette.goldTrimMat);
      bell.position.set(sx, beamY - 0.18 - drop, sz);
      structureGroup.add(bell);
    }
  });

  // Domed Rajasthani Chhatri Canopy Top + Gold Kalash Finial
  const roofBase = new THREE.Mesh(
    new THREE.BoxGeometry(beamLen + 0.1, 0.18, beamLen + 0.1),
    palette.ivoryStructureMat
  );
  roofBase.position.set(0, beamY + 0.16, mandapZ);
  roofBase.castShadow = true;
  structureGroup.add(roofBase);

  // Draped ceiling interior under dome
  const canopyCloth = new THREE.Mesh(
    new THREE.ConeGeometry(pillarSpan * 1.35, 0.85, 4),
    palette.drapeMat
  );
  canopyCloth.rotation.y = Math.PI / 4;
  canopyCloth.position.set(0, beamY + 0.6, mandapZ);
  structureGroup.add(canopyCloth);

  // Turned Lotus Dome via LatheGeometry
  const domePoints = [
    new THREE.Vector2(1.95, 0.0),
    new THREE.Vector2(1.9, 0.2),
    new THREE.Vector2(1.55, 0.65),
    new THREE.Vector2(0.95, 1.1),
    new THREE.Vector2(0.32, 1.35),
    new THREE.Vector2(0.0, 1.45),
  ];
  const domeGeo = new THREE.LatheGeometry(domePoints, 24);
  const domeMesh = new THREE.Mesh(domeGeo, palette.ivoryStructureMat);
  domeMesh.position.set(0, beamY + 0.25, mandapZ);
  domeMesh.castShadow = true;
  structureGroup.add(domeMesh);

  // Gold Dome Rib Rings & Kalash Finial
  const domeRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.94, 0.055, 10, 36),
    palette.goldTrimMat
  );
  domeRing.rotation.x = Math.PI / 2;
  domeRing.position.set(0, beamY + 0.28, mandapZ);
  structureGroup.add(domeRing);

  const kalashPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.18, 0.04),
    new THREE.Vector2(0.24, 0.18),
    new THREE.Vector2(0.1, 0.34),
    new THREE.Vector2(0.14, 0.44),
    new THREE.Vector2(0.03, 0.62),
    new THREE.Vector2(0.0, 0.72),
  ];
  const kalash = new THREE.Mesh(
    new THREE.LatheGeometry(kalashPoints, 16),
    palette.goldTrimMat
  );
  kalash.position.set(0, beamY + 1.66, mandapZ);
  structureGroup.add(kalash);

  // Central Havan Kund (stepped sacred fire pit)
  const kundGroup = new THREE.Group();
  kundGroup.position.set(0, stageH, mandapZ);
  const kundSteps = [
    { w: 0.96, h: 0.09, y: 0.045 },
    { w: 0.76, h: 0.09, y: 0.135 },
    { w: 0.56, h: 0.1, y: 0.23 },
  ];
  for (const ks of kundSteps) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(ks.w, ks.h, ks.w),
      palette.copperMat
    );
    step.position.y = ks.y;
    step.castShadow = true;
    kundGroup.add(step);
  }
  const emberBed = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.04, 0.4),
    palette.candleFlameMat
  );
  emberBed.position.y = 0.27;
  kundGroup.add(emberBed);

  for (const [fx, fz, fh] of [
    [0, 0, 0.24],
    [-0.08, 0.05, 0.17],
    [0.09, -0.04, 0.18],
  ]) {
    const fire = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, fh, 7),
      palette.candleFlameMat
    );
    fire.position.set(fx, 0.29 + fh / 2, fz);
    kundGroup.add(fire);
    animatedFlames.push(fire);
  }
  structureGroup.add(kundGroup);

  // 4 Low Royal Gaddi Seating Cushions around Havan Kund
  const gaddiPositions: { x: number; z: number; rotY: number }[] = [
    { x: -1.18, z: mandapZ - 0.15, rotY: Math.PI / 2 },
    { x: 1.18, z: mandapZ - 0.15, rotY: -Math.PI / 2 },
    { x: -0.65, z: mandapZ - 1.25, rotY: 0 },
    { x: 0.65, z: mandapZ - 1.25, rotY: 0 },
  ];
  for (const gp of gaddiPositions) {
    const gaddi = new THREE.Group();
    gaddi.position.set(gp.x, stageH, gp.z);
    gaddi.rotation.y = gp.rotY;

    const cushion = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.15, 0.68),
      palette.accentFabricMat
    );
    cushion.position.y = 0.09;
    cushion.castShadow = true;
    gaddi.add(cushion);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.04, 0.72),
      palette.goldTrimMat
    );
    trim.position.y = 0.025;
    gaddi.add(trim);

    const bolster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.66, 12),
      palette.drapeMat
    );
    bolster.rotation.z = Math.PI / 2;
    bolster.position.set(0, 0.22, -0.22);
    gaddi.add(bolster);

    structureGroup.add(gaddi);
  }

  // Modular: Chandeliers (central dome chandelier + 2 front entrance chandeliers)
  placeChandelier(
    palette,
    chandeliersGroup,
    chandelierAnchors,
    chandelierLights,
    [0, beamY + 0.12, mandapZ],
    2,
    1.15
  );
  placeChandelier(
    palette,
    chandeliersGroup,
    chandelierAnchors,
    chandelierLights,
    [-2.5, beamY - 0.15, mandapZ + pillarSpan + 0.55],
    2,
    1.05
  );
  placeChandelier(
    palette,
    chandeliersGroup,
    chandelierAnchors,
    chandelierLights,
    [2.5, beamY - 0.15, mandapZ + pillarSpan + 0.55],
    2,
    1.05
  );

  // Modular: Floral Urns
  placeUrn(palette, floralUrnsGroup, urnAnchors, [-3.35, 0, mandapZ + 2.75], 31);
  placeUrn(palette, floralUrnsGroup, urnAnchors, [3.35, 0, mandapZ + 2.75], 32);
  placeUrn(palette, floralUrnsGroup, urnAnchors, [-1.75, 0, 2.25], 33);
  placeUrn(palette, floralUrnsGroup, urnAnchors, [1.75, 0, 2.25], 34);

  // Modular: Candle Clusters
  placeCandles(palette, floorCandlesGroup, animatedFlames, [
    [-1.9, 0, 1.35],
    [1.9, 0, 1.35],
    [-1.45, 0, 3.65],
    [1.45, 0, 3.65],
    [-1.45, 0, 6.0],
    [1.45, 0, 6.0],
  ]);

  // Modular: Fairy Light Curtain behind rear mandap span
  const fairy = buildFairyLightCurtain(palette, {
    width: 4.5,
    height: 3.6,
    baseY: stageH + 0.15,
    z: mandapZ - pillarSpan - 0.12,
    strands: 12,
    bulbsPerStrand: 7,
  });
  fairyLightsGroup.add(fairy.group);
  animatedFairyBulbs.push(...fairy.bulbs);

  // Modular: Walkway Carpet
  const walkway = buildWalkwayCarpet(palette, {
    width: 1.95,
    length: 7.7,
    startZ: 1.5,
  });
  walkwayCarpetGroup.add(walkway);

  return {
    root,
    chandeliersGroup,
    chandelierAnchors,
    floralUrnsGroup,
    urnAnchors,
    floorCandlesGroup,
    fairyLightsGroup,
    walkwayCarpetGroup,
    chandelierLights,
    uplightPositions,
    stageFocalTarget: new THREE.Vector3(0, 1.8, mandapZ),
    animatedFlames,
    animatedFairyBulbs,
    dispose: () => disposeGroupGeometries(root),
  };
}

/* ==========================================================================
   PRESET 4: FLORAL ARCH SELFIE POINT
   ========================================================================== */
export function buildSelfiePointPreset(
  palette: DecorMaterialPalette
): PresetBuildResult {
  const containers = createEmptyPresetContainers();
  const {
    root,
    structureGroup,
    chandeliersGroup,
    floralUrnsGroup,
    floorCandlesGroup,
    fairyLightsGroup,
    walkwayCarpetGroup,
  } = containers;

  const chandelierAnchors: THREE.Group[] = [];
  const urnAnchors: THREE.Group[] = [];
  const chandelierLights: THREE.PointLight[] = [];
  const animatedFlames: THREE.Object3D[] = [];
  const animatedFairyBulbs: THREE.Mesh[] = [];
  const uplightPositions: THREE.Vector3[] = [];

  const focalZ = -2.2;
  const stageH = 0.24;

  // Circular Stepped Photo Podium
  const podium = new THREE.Mesh(
    new THREE.CylinderGeometry(3.35, 3.45, stageH, 48),
    palette.ivoryStructureMat
  );
  podium.position.set(0, stageH / 2, focalZ);
  podium.receiveShadow = true;
  podium.castShadow = true;
  structureGroup.add(podium);

  const podiumTop = new THREE.Mesh(
    new THREE.CylinderGeometry(3.3, 3.3, 0.03, 48),
    palette.stageDeckMat
  );
  podiumTop.position.set(0, stageH + 0.015, focalZ);
  podiumTop.receiveShadow = true;
  structureGroup.add(podiumTop);

  const podiumGoldRim = new THREE.Mesh(
    new THREE.TorusGeometry(3.36, 0.035, 10, 48),
    palette.goldTrimMat
  );
  podiumGoldRim.rotation.x = Math.PI / 2;
  podiumGoldRim.position.set(0, stageH, focalZ);
  structureGroup.add(podiumGoldRim);

  // Inner circular accent rug
  const roundRug = new THREE.Mesh(
    new THREE.CylinderGeometry(1.95, 1.95, 0.015, 36),
    palette.carpetMat
  );
  roundRug.position.set(0, stageH + 0.032, focalZ + 0.2);
  roundRug.receiveShadow = true;
  structureGroup.add(roundRug);

  // Statement Circular / Horseshoe Floral Photo Frame
  const archFrame = buildFloralArchRing(palette, {
    radius: 2.25,
    tubeRadius: 0.22,
    arcStart: -Math.PI * 0.22,
    arcEnd: Math.PI * 1.22,
    bloomCount: 118,
    seed: 404,
  });
  archFrame.position.set(0, stageH + 2.15, focalZ - 0.72);
  structureGroup.add(archFrame);

  // Lush asymmetrical corner floral sprays on the frame
  const leftSpray = buildFloralCluster(palette, {
    radius: 0.45,
    count: 26,
    seed: 405,
    bloomSize: 0.11,
  });
  leftSpray.position.set(-1.95, stageH + 3.45, focalZ - 0.6);
  structureGroup.add(leftSpray);

  const rightSpray = buildFloralCluster(palette, {
    radius: 0.42,
    count: 24,
    seed: 406,
    bloomSize: 0.105,
  });
  rightSpray.position.set(2.15, stageH + 1.45, focalZ - 0.6);
  structureGroup.add(rightSpray);

  // Soft pleated drape wings behind the circular frame
  for (const side of [-1, 1]) {
    const wing = buildPleatedDrape(palette.drapeMat, 2.0, 3.9, 8, 0.06);
    wing.position.set(side * 2.1, stageH + 1.95, focalZ - 1.15);
    wing.rotation.y = -side * 0.28;
    structureGroup.add(wing);
  }

  // Illuminated Neon-Style Couple Backdrop Plaque
  const plaqueGroup = new THREE.Group();
  plaqueGroup.position.set(0, stageH + 2.65, focalZ - 1.05);

  const plaqueBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 1.15, 0.06),
    palette.neonPlaqueMat
  );
  plaqueGroup.add(plaqueBoard);

  const plaqueGoldFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.38, 1.23, 0.04),
    palette.goldTrimMat
  );
  plaqueGoldFrame.position.z = -0.025;
  plaqueGroup.add(plaqueGoldFrame);

  // Glowing neon perimeter halo tube around plaque
  const haloTube = new THREE.Mesh(
    new THREE.TorusGeometry(1.48, 0.024, 8, 48),
    palette.neonTubeMat
  );
  haloTube.scale.set(0.92, 0.56, 1);
  haloTube.position.z = 0.04;
  plaqueGroup.add(haloTube);

  structureGroup.add(plaqueGroup);

  // Vintage Couple Bench / Suspended Swing Frame
  const swingGroup = new THREE.Group();
  swingGroup.position.set(0, stageH, focalZ + 0.28);

  // Ornate A-frame / curved gold side supports
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.055, 2.45, 12),
      palette.goldTrimMat
    );
    post.position.set(side * 1.12, 1.22, 0);
    post.castShadow = true;
    swingGroup.add(post);

    const baseFoot = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.06, 0.72),
      palette.goldTrimMat
    );
    baseFoot.position.set(side * 1.12, 0.03, 0);
    swingGroup.add(baseFoot);

    // Suspension rods
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 1.85, 8),
      palette.goldTrimMat
    );
    rod.position.set(side * 0.88, 1.48, 0);
    swingGroup.add(rod);
  }

  const topCrossbar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 2.38, 12),
    palette.goldTrimMat
  );
  topCrossbar.rotation.z = Math.PI / 2;
  topCrossbar.position.set(0, 2.45, 0);
  swingGroup.add(topCrossbar);

  // Suspended bench seat & velvet cushions
  const benchBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.86, 0.1, 0.72),
    palette.goldTrimMat
  );
  benchBase.position.set(0, 0.56, 0);
  benchBase.castShadow = true;
  swingGroup.add(benchBase);

  const benchCushion = new THREE.Mesh(
    new THREE.BoxGeometry(1.78, 0.14, 0.66),
    palette.accentFabricMat
  );
  benchCushion.position.set(0, 0.66, 0);
  swingGroup.add(benchCushion);

  const benchBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.78, 0.54, 0.1),
    palette.accentFabricMat
  );
  benchBack.position.set(0, 0.94, -0.28);
  benchBack.rotation.x = -0.1;
  swingGroup.add(benchBack);

  for (const side of [-1, 1]) {
    const bolster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.48, 10),
      palette.drapeMat
    );
    bolster.rotation.x = Math.PI / 2;
    bolster.position.set(side * 0.72, 0.78, 0.02);
    swingGroup.add(bolster);
  }

  structureGroup.add(swingGroup);

  // Uplights illuminating the circular floral arch
  for (const [ux, uz] of [
    [-1.7, focalZ - 0.5],
    [0, focalZ - 0.9],
    [1.7, focalZ - 0.5],
  ]) {
    const canister = buildFloorUplightCanister(palette);
    canister.position.set(ux, stageH + 0.02, uz);
    structureGroup.add(canister);
    uplightPositions.push(new THREE.Vector3(ux, stageH + 0.3, uz));
  }

  // Modular: Overhead petite crystal chandeliers on flanking brackets
  for (const side of [-1, 1]) {
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.055, 4.35, 10),
      palette.goldTrimMat
    );
    mast.position.set(side * 3.15, 2.175, focalZ + 0.5);
    chandeliersGroup.add(mast);

    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.85, 8),
      palette.goldTrimMat
    );
    arm.rotation.z = Math.PI / 2;
    arm.position.set(side * 2.75, 4.32, focalZ + 0.5);
    chandeliersGroup.add(arm);

    placeChandelier(
      palette,
      chandeliersGroup,
      chandelierAnchors,
      chandelierLights,
      [side * 2.38, 4.32, focalZ + 0.5],
      2,
      0.95
    );
  }

  // Modular: Side Floral Urns
  placeUrn(palette, floralUrnsGroup, urnAnchors, [-3.05, 0, focalZ + 1.55], 41);
  placeUrn(palette, floralUrnsGroup, urnAnchors, [3.05, 0, focalZ + 1.55], 42);
  placeUrn(palette, floralUrnsGroup, urnAnchors, [-1.75, 0, 2.2], 43);
  placeUrn(palette, floralUrnsGroup, urnAnchors, [1.75, 0, 2.2], 44);

  // Modular: Warm Floor Candles
  placeCandles(palette, floorCandlesGroup, animatedFlames, [
    [-2.4, 0, 0.9],
    [2.4, 0, 0.9],
    [-1.4, 0, 2.95],
    [1.4, 0, 2.95],
    [-1.4, 0, 5.1],
    [1.4, 0, 5.1],
  ]);

  // Modular: Fairy Light Curtain behind the circular floral frame
  const fairy = buildFairyLightCurtain(palette, {
    width: 5.6,
    height: 4.1,
    baseY: stageH + 0.1,
    z: focalZ - 1.35,
    strands: 14,
    bulbsPerStrand: 7,
  });
  fairyLightsGroup.add(fairy.group);
  animatedFairyBulbs.push(...fairy.bulbs);

  // Modular: Walkway Carpet
  const walkway = buildWalkwayCarpet(palette, {
    width: 1.85,
    length: 7.4,
    startZ: 1.15,
  });
  walkwayCarpetGroup.add(walkway);

  return {
    root,
    chandeliersGroup,
    chandelierAnchors,
    floralUrnsGroup,
    urnAnchors,
    floorCandlesGroup,
    fairyLightsGroup,
    walkwayCarpetGroup,
    chandelierLights,
    uplightPositions,
    stageFocalTarget: new THREE.Vector3(0, 1.9, focalZ),
    animatedFlames,
    animatedFairyBulbs,
    dispose: () => disposeGroupGeometries(root),
  };
}

export function buildDecorPreset(
  presetId: DecorPresetId,
  palette: DecorMaterialPalette
): PresetBuildResult {
  switch (presetId) {
    case 'arched-stage':
      return buildArchedStagePreset(palette);
    case 'chandelier-darbar':
      return buildChandelierDarbarPreset(palette);
    case 'royal-mandap':
      return buildRoyalMandapPreset(palette);
    case 'selfie-point':
      return buildSelfiePointPreset(palette);
    default:
      return buildArchedStagePreset(palette);
  }
}
