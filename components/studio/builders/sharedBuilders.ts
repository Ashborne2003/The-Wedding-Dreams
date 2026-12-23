import * as THREE from 'three';

export interface DecorMaterialPalette {
  drapeMat: THREE.MeshStandardMaterial;
  drapeAccentMat: THREE.MeshStandardMaterial;
  flowerPrimaryMat: THREE.MeshStandardMaterial;
  flowerSecondaryMat: THREE.MeshStandardMaterial;
  foliageMat: THREE.MeshStandardMaterial;
  accentFabricMat: THREE.MeshPhysicalMaterial;
  carpetMat: THREE.MeshStandardMaterial;
  carpetBorderMat: THREE.MeshStandardMaterial;
  goldTrimMat: THREE.MeshStandardMaterial;
  ivoryStructureMat: THREE.MeshStandardMaterial;
  stageDeckMat: THREE.MeshPhysicalMaterial;
  crystalMat: THREE.MeshPhysicalMaterial;
  chandelierGlowMat: THREE.MeshStandardMaterial;
  candleWaxMat: THREE.MeshStandardMaterial;
  candleFlameMat: THREE.MeshStandardMaterial;
  glassHurricaneMat: THREE.MeshPhysicalMaterial;
  fairyBulbMat: THREE.MeshStandardMaterial;
  uplightLensMat: THREE.MeshStandardMaterial;
  copperMat: THREE.MeshStandardMaterial;
  neonTubeMat: THREE.MeshStandardMaterial;
  neonPlaqueMat: THREE.MeshStandardMaterial;
  neonPlaqueTexture: THREE.CanvasTexture;
  dispose: () => void;
}

function createNeonPlaqueTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Deep velvet backdrop
    const bgGrad = ctx.createRadialGradient(512, 256, 40, 512, 256, 520);
    bgGrad.addColorStop(0, '#2B1319');
    bgGrad.addColorStop(1, '#120A0C');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Delicate antique gold inner border
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.72)';
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);

    ctx.strokeStyle = 'rgba(255, 224, 178, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 42, canvas.width - 84, canvas.height - 84);

    // Glow text
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.save();
    ctx.shadowColor = '#FF99B8';
    ctx.shadowBlur = 28;
    ctx.fillStyle = '#FFF5F7';
    ctx.font = 'italic 600 94px Georgia, "Times New Roman", serif';
    ctx.fillText('Shubh Vivah', 512, 215);
    ctx.restore();

    ctx.save();
    ctx.shadowColor = '#F5B841';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#FBE8B6';
    ctx.font = '600 32px Georgia, "Times New Roman", serif';
    ctx.fillText('THE WEDDING DREAMS® ATELIER', 512, 330);
    ctx.restore();

    // Small ornamental flourish
    ctx.strokeStyle = '#E5B85C';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(310, 278);
    ctx.lineTo(714, 278);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createDecorMaterialPalette(): DecorMaterialPalette {
  const neonPlaqueTexture = createNeonPlaqueTexture();

  const drapeMat = new THREE.MeshStandardMaterial({
    color: '#F6EFE2',
    roughness: 0.78,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const drapeAccentMat = new THREE.MeshStandardMaterial({
    color: '#E7DCC8',
    roughness: 0.72,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });

  const flowerPrimaryMat = new THREE.MeshStandardMaterial({
    color: '#F9A8D4',
    roughness: 0.56,
    metalness: 0.02,
  });

  const flowerSecondaryMat = new THREE.MeshStandardMaterial({
    color: '#FDE68A',
    roughness: 0.6,
    metalness: 0.02,
  });

  const foliageMat = new THREE.MeshStandardMaterial({
    color: '#345E3B',
    roughness: 0.72,
    metalness: 0.04,
  });

  const accentFabricMat = new THREE.MeshPhysicalMaterial({
    color: '#7A1620',
    roughness: 0.76,
    metalness: 0.04,
    sheen: 0.85,
    sheenRoughness: 0.38,
    sheenColor: new THREE.Color('#FFE9DF'),
  });

  const carpetMat = new THREE.MeshStandardMaterial({
    color: '#7A1620',
    roughness: 0.88,
    metalness: 0.02,
  });

  const carpetBorderMat = new THREE.MeshStandardMaterial({
    color: '#D4AF37',
    roughness: 0.38,
    metalness: 0.72,
  });

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: '#D4AF37',
    roughness: 0.25,
    metalness: 0.86,
  });

  const ivoryStructureMat = new THREE.MeshStandardMaterial({
    color: '#F5EFE4',
    roughness: 0.36,
    metalness: 0.06,
  });

  const stageDeckMat = new THREE.MeshPhysicalMaterial({
    color: '#EFE8DB',
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 0.72,
    clearcoatRoughness: 0.12,
  });

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: '#FFFFFF',
    roughness: 0.06,
    metalness: 0.12,
    transparent: true,
    opacity: 0.86,
    emissive: '#FFE8B6',
    emissiveIntensity: 0.22,
  });

  const chandelierGlowMat = new THREE.MeshStandardMaterial({
    color: '#FFF6D8',
    emissive: '#FFD88A',
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });

  const candleWaxMat = new THREE.MeshStandardMaterial({
    color: '#FAF3E4',
    roughness: 0.62,
  });

  const candleFlameMat = new THREE.MeshStandardMaterial({
    color: '#FFE08C',
    emissive: '#FF9A2E',
    emissiveIntensity: 2.6,
    roughness: 0.1,
  });

  const glassHurricaneMat = new THREE.MeshPhysicalMaterial({
    color: '#FFFFFF',
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });

  const fairyBulbMat = new THREE.MeshStandardMaterial({
    color: '#FFF5CF',
    emissive: '#FFC864',
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });

  const uplightLensMat = new THREE.MeshStandardMaterial({
    color: '#FFE8C2',
    emissive: '#FFBE6B',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  const copperMat = new THREE.MeshStandardMaterial({
    color: '#B85D38',
    roughness: 0.34,
    metalness: 0.78,
  });

  const neonTubeMat = new THREE.MeshStandardMaterial({
    color: '#FFF0F5',
    emissive: '#FF8FB1',
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });

  const neonPlaqueMat = new THREE.MeshStandardMaterial({
    map: neonPlaqueTexture,
    emissiveMap: neonPlaqueTexture,
    emissive: new THREE.Color('#FFD9E2'),
    emissiveIntensity: 0.85,
    roughness: 0.35,
    metalness: 0.1,
  });

  const materials = [
    drapeMat,
    drapeAccentMat,
    flowerPrimaryMat,
    flowerSecondaryMat,
    foliageMat,
    accentFabricMat,
    carpetMat,
    carpetBorderMat,
    goldTrimMat,
    ivoryStructureMat,
    stageDeckMat,
    crystalMat,
    chandelierGlowMat,
    candleWaxMat,
    candleFlameMat,
    glassHurricaneMat,
    fairyBulbMat,
    uplightLensMat,
    copperMat,
    neonTubeMat,
    neonPlaqueMat,
  ];

  return {
    drapeMat,
    drapeAccentMat,
    flowerPrimaryMat,
    flowerSecondaryMat,
    foliageMat,
    accentFabricMat,
    carpetMat,
    carpetBorderMat,
    goldTrimMat,
    ivoryStructureMat,
    stageDeckMat,
    crystalMat,
    chandelierGlowMat,
    candleWaxMat,
    candleFlameMat,
    glassHurricaneMat,
    fairyBulbMat,
    uplightLensMat,
    copperMat,
    neonTubeMat,
    neonPlaqueMat,
    neonPlaqueTexture,
    dispose: () => {
      neonPlaqueTexture.dispose();
      materials.forEach((m) => m.dispose());
    },
  };
}

/**
 * Deterministic pseudo-random helper so procedural floral clusters look lush and consistent
 * without jittering across re-builds.
 */
export function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Builds a raised stage platform with glossy deck, antique gold trim, and front steps.
 */
export function buildStagePlatform(
  palette: DecorMaterialPalette,
  options: {
    width: number;
    depth: number;
    height: number;
    stepCount?: number;
    stepWidth?: number;
  }
): THREE.Group {
  const { width, depth, height, stepCount = 2, stepWidth = 3.2 } = options;
  const group = new THREE.Group();

  // Main riser body
  const baseGeo = new THREE.BoxGeometry(width, height - 0.04, depth);
  const baseMesh = new THREE.Mesh(baseGeo, palette.ivoryStructureMat);
  baseMesh.position.y = (height - 0.04) / 2;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // Glossy stage top deck
  const deckGeo = new THREE.BoxGeometry(width + 0.04, 0.045, depth + 0.04);
  const deckMesh = new THREE.Mesh(deckGeo, palette.stageDeckMat);
  deckMesh.position.y = height - 0.02;
  deckMesh.receiveShadow = true;
  group.add(deckMesh);

  // Gold perimeter trim band near top and base
  const topTrimGeo = new THREE.BoxGeometry(width + 0.08, 0.045, depth + 0.08);
  const topTrim = new THREE.Mesh(topTrimGeo, palette.goldTrimMat);
  topTrim.position.y = height - 0.05;
  group.add(topTrim);

  const bottomTrimGeo = new THREE.BoxGeometry(
    width + 0.06,
    0.04,
    depth + 0.06
  );
  const bottomTrim = new THREE.Mesh(bottomTrimGeo, palette.goldTrimMat);
  bottomTrim.position.y = 0.02;
  group.add(bottomTrim);

  // Front steps
  for (let i = 0; i < stepCount; i++) {
    const stepH = (height * (stepCount - i)) / (stepCount + 1);
    const stepD = 0.42;
    const w = stepWidth + i * 0.45;
    const stepGeo = new THREE.BoxGeometry(w, stepH, stepD);
    const stepMesh = new THREE.Mesh(stepGeo, palette.ivoryStructureMat);
    stepMesh.position.set(0, stepH / 2, depth / 2 + stepD / 2 + i * stepD);
    stepMesh.castShadow = true;
    stepMesh.receiveShadow = true;
    group.add(stepMesh);

    const nosingGeo = new THREE.BoxGeometry(w + 0.04, 0.03, stepD + 0.04);
    const nosing = new THREE.Mesh(nosingGeo, palette.goldTrimMat);
    nosing.position.set(0, stepH - 0.015, depth / 2 + stepD / 2 + i * stepD);
    group.add(nosing);
  }

  return group;
}

/**
 * Builds a pleated vertical drape panel using sinusoidal vertex displacement.
 */
export function buildPleatedDrape(
  material: THREE.Material,
  width: number,
  height: number,
  pleats = 8,
  amplitude = 0.06
): THREE.Mesh {
  const segX = Math.max(18, pleats * 5);
  const geo = new THREE.PlaneGeometry(width, height, segX, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const u = (x / width + 0.5) * Math.PI * 2 * pleats;
    pos.setZ(i, Math.sin(u) * amplitude);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds a sweeping catenary fabric swag between two X points at a ceiling height.
 */
export function buildFabricSwag(
  material: THREE.Material,
  spanWidth: number,
  sagDepth: number,
  depthThickness = 0.45
): THREE.Mesh {
  const curvePoints: THREE.Vector3[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = (t - 0.5) * spanWidth;
    const y = -Math.sin(t * Math.PI) * sagDepth;
    curvePoints.push(new THREE.Vector3(x, y, 0));
  }
  const curve = new THREE.CatmullRomCurve3(curvePoints);
  const tubeGeo = new THREE.TubeGeometry(curve, 24, depthThickness * 0.22, 8, false);
  tubeGeo.scale(1, 0.65, 1.35);
  const mesh = new THREE.Mesh(tubeGeo, material);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Builds a Maharaja-inspired plush couple sofa centered at floor y=0.
 */
export function buildRoyalSofa(palette: DecorMaterialPalette): THREE.Group {
  const sofa = new THREE.Group();

  // Carved gold base plinth + cabriole legs
  const frameGeo = new THREE.BoxGeometry(2.35, 0.14, 0.88);
  const frame = new THREE.Mesh(frameGeo, palette.goldTrimMat);
  frame.position.y = 0.22;
  frame.castShadow = true;
  sofa.add(frame);

  const legGeo = new THREE.CylinderGeometry(0.045, 0.025, 0.2, 10);
  const legOffsets: [number, number][] = [
    [-1.08, -0.36],
    [1.08, -0.36],
    [-1.08, 0.36],
    [1.08, 0.36],
    [0, -0.36],
    [0, 0.36],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(legGeo, palette.goldTrimMat);
    leg.position.set(lx, 0.1, lz);
    leg.castShadow = true;
    sofa.add(leg);
  }

  // Velvet seat cushion
  const seatGeo = new THREE.BoxGeometry(2.16, 0.22, 0.82);
  const seat = new THREE.Mesh(seatGeo, palette.accentFabricMat);
  seat.position.set(0, 0.39, 0.02);
  seat.castShadow = true;
  seat.receiveShadow = true;
  sofa.add(seat);

  // Crowned high backrest (extruded arch silhouette)
  const backShape = new THREE.Shape();
  backShape.moveTo(-1.12, 0);
  backShape.lineTo(-1.12, 0.62);
  backShape.quadraticCurveTo(-0.55, 0.88, 0, 0.98);
  backShape.quadraticCurveTo(0.55, 0.88, 1.12, 0.62);
  backShape.lineTo(1.12, 0);
  backShape.closePath();

  const backGeo = new THREE.ExtrudeGeometry(backShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.03,
    bevelThickness: 0.03,
  });
  const backCushion = new THREE.Mesh(backGeo, palette.accentFabricMat);
  backCushion.position.set(0, 0.38, -0.39);
  backCushion.castShadow = true;
  sofa.add(backCushion);

  // Gold crest rim behind backrest
  const rimGeo = new THREE.ExtrudeGeometry(backShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.025,
    bevelThickness: 0.02,
  });
  const goldRim = new THREE.Mesh(rimGeo, palette.goldTrimMat);
  goldRim.scale.set(1.04, 1.05, 1);
  goldRim.position.set(0, 0.37, -0.44);
  goldRim.castShadow = true;
  sofa.add(goldRim);

  // Rolled armrests
  const armGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.78, 14);
  armGeo.rotateX(Math.PI / 2);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(armGeo, palette.accentFabricMat);
    arm.position.set(side * 1.06, 0.56, 0);
    arm.castShadow = true;
    sofa.add(arm);

    const bolster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.52, 12),
      palette.drapeMat
    );
    bolster.rotation.x = Math.PI / 2;
    bolster.position.set(side * 0.85, 0.57, 0.03);
    sofa.add(bolster);
  }

  // Two plush throw cushions
  const pillowGeo = new THREE.BoxGeometry(0.28, 0.26, 0.09);
  for (const side of [-1, 1]) {
    const pillow = new THREE.Mesh(pillowGeo, palette.drapeAccentMat);
    pillow.position.set(side * 0.62, 0.61, -0.18);
    pillow.rotation.set(-0.22, side * -0.2, side * 0.08);
    sofa.add(pillow);
  }

  return sofa;
}

/**
 * Builds a matching royal velvet side chair centered at floor y=0.
 */
export function buildRoyalSideChair(palette: DecorMaterialPalette): THREE.Group {
  const chair = new THREE.Group();

  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.16, 0.72),
    palette.accentFabricMat
  );
  seat.position.y = 0.42;
  seat.castShadow = true;
  chair.add(seat);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.09, 0.76),
    palette.goldTrimMat
  );
  frame.position.y = 0.31;
  chair.add(frame);

  const legGeo = new THREE.CylinderGeometry(0.035, 0.02, 0.29, 8);
  for (const [lx, lz] of [
    [-0.34, -0.32],
    [0.34, -0.32],
    [-0.34, 0.32],
    [0.34, 0.32],
  ]) {
    const leg = new THREE.Mesh(legGeo, palette.goldTrimMat);
    leg.position.set(lx, 0.145, lz);
    leg.castShadow = true;
    chair.add(leg);
  }

  const back = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.76, 0.12),
    palette.accentFabricMat
  );
  back.position.set(0, 0.84, -0.3);
  back.castShadow = true;
  chair.add(back);

  const backRim = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.82, 0.05),
    palette.goldTrimMat
  );
  backRim.position.set(0, 0.84, -0.35);
  chair.add(backRim);

  return chair;
}

/**
 * Builds an ornate fluted pillar with pedestal base, gold capital, and optional fabric wrap.
 */
export function buildOrnatePillar(
  palette: DecorMaterialPalette,
  height: number,
  radius = 0.2,
  withDrapeWrap = true
): THREE.Group {
  const pillar = new THREE.Group();

  // Pedestal base
  const basePlinth = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 3.1, 0.36, radius * 3.1),
    palette.ivoryStructureMat
  );
  basePlinth.position.y = 0.18;
  basePlinth.castShadow = true;
  basePlinth.receiveShadow = true;
  pillar.add(basePlinth);

  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.45, radius * 1.65, 0.14, 16),
    palette.goldTrimMat
  );
  baseRing.position.y = 0.43;
  pillar.add(baseRing);

  // Main shaft
  const shaftH = Math.max(1, height - 0.86);
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.92, radius, shaftH, 16),
    palette.ivoryStructureMat
  );
  shaft.position.y = 0.5 + shaftH / 2;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  pillar.add(shaft);

  // Capital
  const capRing = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.6, radius * 1.05, 0.2, 16),
    palette.goldTrimMat
  );
  capRing.position.y = height - 0.26;
  pillar.add(capRing);

  const abacus = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 3.0, 0.16, radius * 3.0),
    palette.ivoryStructureMat
  );
  abacus.position.y = height - 0.08;
  abacus.castShadow = true;
  pillar.add(abacus);

  // Gathered drape sash wrap
  if (withDrapeWrap) {
    const drapeTube = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.08, radius * 1.24, shaftH * 0.88, 14),
      palette.drapeMat
    );
    drapeTube.position.y = 0.5 + shaftH * 0.48;
    drapeTube.castShadow = true;
    pillar.add(drapeTube);

    const sash = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.15, 0.045, 8, 20),
      palette.goldTrimMat
    );
    sash.rotation.x = Math.PI / 2;
    sash.position.y = height * 0.42;
    pillar.add(sash);
  }

  return pillar;
}

/**
 * Builds a lush procedural floral cluster around local (0, 0, 0).
 */
export function buildFloralCluster(
  palette: DecorMaterialPalette,
  options: {
    radius: number;
    count: number;
    seed?: number;
    bloomSize?: number;
    includeFoliage?: boolean;
  }
): THREE.Group {
  const {
    radius,
    count,
    seed = 42,
    bloomSize = 0.11,
    includeFoliage = true,
  } = options;
  const rand = seededRand(seed);
  const group = new THREE.Group();
  const bloomGeo = new THREE.IcosahedronGeometry(bloomSize, 1);
  const leafGeo = new THREE.ConeGeometry(bloomSize * 0.65, bloomSize * 1.9, 5);

  for (let i = 0; i < count; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const r = radius * (0.45 + rand() * 0.55);

    const mat =
      rand() > 0.38 ? palette.flowerPrimaryMat : palette.flowerSecondaryMat;
    const bloom = new THREE.Mesh(bloomGeo, mat);
    const scale = 0.72 + rand() * 0.58;
    bloom.scale.setScalar(scale);
    bloom.position.set(
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.cos(phi) * 0.75,
      r * Math.sin(phi) * Math.sin(theta)
    );
    bloom.castShadow = true;
    group.add(bloom);

    if (includeFoliage && i % 3 === 0) {
      const leaf = new THREE.Mesh(leafGeo, palette.foliageMat);
      leaf.position.copy(bloom.position).multiplyScalar(1.06);
      leaf.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
      group.add(leaf);
    }
  }

  return group;
}

/**
 * Builds a floral arch along a semicircular or horseshoe curve in the XY plane.
 */
export function buildFloralArchRing(
  palette: DecorMaterialPalette,
  options: {
    radius: number;
    tubeRadius?: number;
    arcStart?: number;
    arcEnd?: number;
    bloomCount?: number;
    seed?: number;
  }
): THREE.Group {
  const {
    radius,
    tubeRadius = 0.16,
    arcStart = 0,
    arcEnd = Math.PI,
    bloomCount = 85,
    seed = 101,
  } = options;
  const rand = seededRand(seed);
  const group = new THREE.Group();

  // Structural brass ring frame
  const arcSpan = arcEnd - arcStart;
  const frameGeo = new THREE.TorusGeometry(radius, 0.032, 8, 48, arcSpan);
  const frame = new THREE.Mesh(frameGeo, palette.goldTrimMat);
  frame.rotation.z = arcStart;
  group.add(frame);

  const bloomGeo = new THREE.IcosahedronGeometry(tubeRadius * 0.75, 1);
  const leafGeo = new THREE.ConeGeometry(tubeRadius * 0.45, tubeRadius * 1.4, 5);

  for (let i = 0; i < bloomCount; i++) {
    const t = i / Math.max(1, bloomCount - 1);
    const angle = arcStart + t * arcSpan;
    const radialJitter = (rand() - 0.5) * tubeRadius * 1.3;
    const zJitter = (rand() - 0.5) * tubeRadius * 1.4;
    const r = radius + radialJitter;

    const mat =
      rand() > 0.35 ? palette.flowerPrimaryMat : palette.flowerSecondaryMat;
    const bloom = new THREE.Mesh(bloomGeo, mat);
    bloom.scale.setScalar(0.65 + rand() * 0.65);
    bloom.position.set(Math.cos(angle) * r, Math.sin(angle) * r, zJitter);
    bloom.castShadow = true;
    group.add(bloom);

    if (i % 3 === 0) {
      const leaf = new THREE.Mesh(leafGeo, palette.foliageMat);
      leaf.position.set(
        Math.cos(angle) * (r + tubeRadius * 0.55),
        Math.sin(angle) * (r + tubeRadius * 0.55),
        zJitter * 1.1
      );
      leaf.rotation.set(rand() * 2, rand() * 2, angle + Math.PI / 2);
      group.add(leaf);
    }
  }

  return group;
}

/**
 * Builds a pedestal floral urn with origin at its floor base (0, 0, 0) for clean scaling.
 */
export function buildFloralUrn(
  palette: DecorMaterialPalette,
  options: { scale?: number; seed?: number } = {}
): THREE.Group {
  const { scale = 1, seed = 77 } = options;
  const urnGroup = new THREE.Group();

  // Pedestal column
  const pedestal = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.58, 0.42),
    palette.ivoryStructureMat
  );
  pedestal.position.y = 0.29;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  urnGroup.add(pedestal);

  const pedestalTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.05, 0.48),
    palette.goldTrimMat
  );
  pedestalTrim.position.y = 0.58;
  urnGroup.add(pedestalTrim);

  // Turned amphora urn profile via LatheGeometry
  const urnPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.14, 0.06),
    new THREE.Vector2(0.07, 0.14),
    new THREE.Vector2(0.24, 0.34),
    new THREE.Vector2(0.28, 0.5),
    new THREE.Vector2(0.22, 0.58),
    new THREE.Vector2(0.27, 0.64),
  ];
  const urnGeo = new THREE.LatheGeometry(urnPoints, 20);
  const urnMesh = new THREE.Mesh(urnGeo, palette.goldTrimMat);
  urnMesh.position.y = 0.6;
  urnMesh.castShadow = true;
  urnGroup.add(urnMesh);

  // Overflowing floral bouquet dome
  const bouquet = buildFloralCluster(palette, {
    radius: 0.36,
    count: 26,
    seed,
    bloomSize: 0.095,
  });
  bouquet.position.y = 1.38;
  urnGroup.add(bouquet);

  urnGroup.scale.setScalar(scale);
  return urnGroup;
}

/**
 * Builds a tiered hanging crystal chandelier with origin at its ceiling attachment (0, 0, 0).
 * Scaling expands downward and outward from the ceiling hook!
 */
export function buildCrystalChandelier(
  palette: DecorMaterialPalette,
  options: { tiers?: 2 | 3; dropLength?: number } = {}
): { group: THREE.Group; light: THREE.PointLight } {
  const { tiers = 3, dropLength = 1.4 } = options;
  const group = new THREE.Group();

  // Ceiling canopy & hanging rod
  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.1, 14),
    palette.goldTrimMat
  );
  canopy.position.y = -0.05;
  group.add(canopy);

  const chainLen = Math.max(0.25, dropLength * 0.35);
  const chain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, chainLen, 8),
    palette.goldTrimMat
  );
  chain.position.y = -chainLen / 2;
  group.add(chain);

  const bodyTopY = -chainLen;
  const tierRadii = tiers === 3 ? [0.68, 0.48, 0.28] : [0.5, 0.3];
  const prismGeo = new THREE.OctahedronGeometry(0.055, 0);
  prismGeo.scale(0.65, 2.1, 0.65);
  const bulbGeo = new THREE.SphereGeometry(0.045, 8, 8);

  tierRadii.forEach((radius, tierIdx) => {
    const tierY = bodyTopY - tierIdx * 0.34;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.024, 8, 28),
      palette.goldTrimMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = tierY;
    group.add(ring);

    const crystalCount = Math.round(radius * 26);
    for (let i = 0; i < crystalCount; i++) {
      const a = (i / crystalCount) * Math.PI * 2;
      const cx = Math.cos(a) * radius;
      const cz = Math.sin(a) * radius;

      const crystal = new THREE.Mesh(prismGeo, palette.crystalMat);
      crystal.position.set(cx, tierY - 0.13, cz);
      group.add(crystal);

      if (i % 3 === 0) {
        const bulb = new THREE.Mesh(bulbGeo, palette.chandelierGlowMat);
        bulb.position.set(cx * 0.88, tierY + 0.04, cz * 0.88);
        group.add(bulb);
      }
    }
  });

  // Bottom crystal finial drop
  const finial = new THREE.Mesh(prismGeo, palette.crystalMat);
  finial.scale.set(1.4, 1.5, 1.4);
  finial.position.y = bodyTopY - (tierRadii.length - 1) * 0.34 - 0.3;
  group.add(finial);

  const light = new THREE.PointLight('#FFD79A', 3.5, 9.5, 1.6);
  light.position.set(0, bodyTopY - 0.35, 0);
  group.add(light);

  return { group, light };
}

/**
 * Builds a cluster of 3 warm pillar candles inside glass hurricanes on a brass tray.
 */
export function buildCandleCluster(
  palette: DecorMaterialPalette
): { group: THREE.Group; flames: THREE.Object3D[] } {
  const group = new THREE.Group();
  const flames: THREE.Object3D[] = [];

  const tray = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.24, 0.025, 18),
    palette.goldTrimMat
  );
  tray.position.y = 0.012;
  tray.receiveShadow = true;
  group.add(tray);

  const candleConfigs: { x: number; z: number; h: number }[] = [
    { x: 0, z: -0.04, h: 0.28 },
    { x: -0.1, z: 0.07, h: 0.2 },
    { x: 0.1, z: 0.06, h: 0.15 },
  ];

  const flameGeo = new THREE.ConeGeometry(0.02, 0.055, 8);

  for (const cfg of candleConfigs) {
    const wax = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.044, cfg.h, 12),
      palette.candleWaxMat
    );
    wax.position.set(cfg.x, 0.025 + cfg.h / 2, cfg.z);
    group.add(wax);

    const flame = new THREE.Mesh(flameGeo, palette.candleFlameMat);
    flame.position.set(cfg.x, 0.025 + cfg.h + 0.032, cfg.z);
    group.add(flame);
    flames.push(flame);

    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.064, 0.064, cfg.h + 0.1, 14, 1, true),
      palette.glassHurricaneMat
    );
    glass.position.set(cfg.x, 0.025 + (cfg.h + 0.1) / 2, cfg.z);
    group.add(glass);
  }

  return { group, flames };
}

/**
 * Builds a fairy light curtain backdrop of vertical twinkling warm bulbs.
 */
export function buildFairyLightCurtain(
  palette: DecorMaterialPalette,
  options: {
    width: number;
    height: number;
    baseY: number;
    z: number;
    strands?: number;
    bulbsPerStrand?: number;
  }
): { group: THREE.Group; bulbs: THREE.Mesh[] } {
  const {
    width,
    height,
    baseY,
    z,
    strands = 14,
    bulbsPerStrand = 7,
  } = options;
  const group = new THREE.Group();
  const bulbs: THREE.Mesh[] = [];

  const bulbGeo = new THREE.SphereGeometry(0.032, 6, 6);
  const wireMat = palette.goldTrimMat;

  for (let s = 0; s < strands; s++) {
    const t = strands === 1 ? 0.5 : s / (strands - 1);
    const x = (t - 0.5) * width;
    const strandZ = z + Math.sin(t * Math.PI) * 0.15;

    const wire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.004, height, 4),
      wireMat
    );
    wire.position.set(x, baseY + height / 2, strandZ);
    group.add(wire);

    for (let b = 0; b < bulbsPerStrand; b++) {
      const by = baseY + ((b + 0.6) / bulbsPerStrand) * height;
      const bulb = new THREE.Mesh(bulbGeo, palette.fairyBulbMat);
      bulb.position.set(x, by, strandZ);
      group.add(bulb);
      bulbs.push(bulb);
    }
  }

  return { group, bulbs };
}

/**
 * Builds a grand ceremonial aisle walkway carpet with antique gold borders.
 */
export function buildWalkwayCarpet(
  palette: DecorMaterialPalette,
  options: { width: number; length: number; startZ: number }
): THREE.Group {
  const { width, length, startZ } = options;
  const group = new THREE.Group();
  const centerZ = startZ + length / 2;

  const runner = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.018, length),
    palette.carpetMat
  );
  runner.position.set(0, 0.009, centerZ);
  runner.receiveShadow = true;
  group.add(runner);

  // Gold borders on both sides and far end
  const borderWidth = 0.09;
  for (const side of [-1, 1]) {
    const sideBorder = new THREE.Mesh(
      new THREE.BoxGeometry(borderWidth, 0.022, length),
      palette.carpetBorderMat
    );
    sideBorder.position.set(
      side * (width / 2 - borderWidth / 2),
      0.011,
      centerZ
    );
    sideBorder.receiveShadow = true;
    group.add(sideBorder);
  }

  const endBorder = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.022, borderWidth),
    palette.carpetBorderMat
  );
  endBorder.position.set(0, 0.011, startZ + length - borderWidth / 2);
  group.add(endBorder);

  return group;
}

/**
 * Builds sleek architectural floor uplight canisters.
 */
export function buildFloorUplightCanister(
  palette: DecorMaterialPalette
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.09, 0.12, 12),
    palette.goldTrimMat
  );
  body.position.y = 0.06;
  g.add(body);

  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.065, 12),
    palette.uplightLensMat
  );
  lens.rotation.x = -Math.PI / 2;
  lens.position.y = 0.122;
  g.add(lens);

  return g;
}

/**
 * Helper to build a Mughal/royal arch panel frame + solid backing or hollow arch.
 */
export function buildLayeredArchPanel(
  palette: DecorMaterialPalette,
  options: {
    width: number;
    height: number;
    depth?: number;
    withInnerDrape?: boolean;
  }
): THREE.Group {
  const { width, height, depth = 0.18, withInnerDrape = true } = options;
  const group = new THREE.Group();
  const halfW = width / 2;
  const springY = height * 0.58;

  // Outer arch panel silhouette with central arched cutout
  const outer = new THREE.Shape();
  outer.moveTo(-halfW, 0);
  outer.lineTo(-halfW, height);
  outer.lineTo(halfW, height);
  outer.lineTo(halfW, 0);
  outer.lineTo(halfW * 0.76, 0);
  outer.lineTo(halfW * 0.76, springY);
  outer.quadraticCurveTo(halfW * 0.65, height * 0.88, 0, height * 0.92);
  outer.quadraticCurveTo(-halfW * 0.65, height * 0.88, -halfW * 0.76, springY);
  outer.lineTo(-halfW * 0.76, 0);
  outer.closePath();

  const panelGeo = new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.02,
    bevelThickness: 0.02,
  });
  const panelMesh = new THREE.Mesh(panelGeo, palette.ivoryStructureMat);
  panelMesh.castShadow = true;
  panelMesh.receiveShadow = true;
  group.add(panelMesh);

  // Gold arch trim outline
  const trimPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-halfW * 0.76, 0.04, depth + 0.02),
    new THREE.Vector3(-halfW * 0.76, springY, depth + 0.02),
    new THREE.Vector3(-halfW * 0.42, height * 0.82, depth + 0.02),
    new THREE.Vector3(0, height * 0.91, depth + 0.02),
    new THREE.Vector3(halfW * 0.42, height * 0.82, depth + 0.02),
    new THREE.Vector3(halfW * 0.76, springY, depth + 0.02),
    new THREE.Vector3(halfW * 0.76, 0.04, depth + 0.02),
  ]);
  const trimGeo = new THREE.TubeGeometry(trimPath, 32, 0.032, 8, false);
  const trimMesh = new THREE.Mesh(trimGeo, palette.goldTrimMat);
  group.add(trimMesh);

  if (withInnerDrape) {
    const innerDrape = buildPleatedDrape(
      palette.drapeMat,
      width * 0.75,
      height * 0.9,
      9,
      0.045
    );
    innerDrape.position.set(0, height * 0.45, -0.02);
    group.add(innerDrape);
  }

  return group;
}
