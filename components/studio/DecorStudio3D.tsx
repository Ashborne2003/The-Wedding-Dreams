'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  CAMERA_ANGLE_OPTIONS,
  CameraAnglePreset,
  DecorPresetId,
  DecorStudioState,
  getAccentSwatchById,
  getFlowerThemeById,
  LightingMode,
} from '@/lib/decorStudioTypes';
import {
  createDecorMaterialPalette,
  DecorMaterialPalette,
} from './builders/sharedBuilders';
import { buildDecorPreset, PresetBuildResult } from './builders/presets';

export interface DecorStudio3DHandle {
  captureSnapshot: () => string | null;
  setCameraAngle: (angle: CameraAnglePreset) => void;
}

interface DecorStudio3DProps {
  state: DecorStudioState;
  cameraAngle?: CameraAnglePreset;
  cameraTrigger?: number;
  onEngineReady?: (handle: DecorStudio3DHandle | null) => void;
  className?: string;
}

function createMarbleFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#EAE2D3';
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle tile grid lines
    ctx.strokeStyle = 'rgba(182, 162, 130, 0.24)';
    ctx.lineWidth = 2;
    const step = 128;
    for (let i = 0; i <= 1024; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 1024);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(1024, i);
      ctx.stroke();
    }

    // Soft organic marble veining
    ctx.strokeStyle = 'rgba(255, 252, 245, 0.35)';
    ctx.lineWidth = 3;
    for (let v = 0; v < 18; v++) {
      ctx.beginPath();
      let x = (v * 173) % 1024;
      let y = (v * 97) % 1024;
      ctx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += ((v * 31 + s * 47) % 160) - 60;
        y += ((v * 53 + s * 29) % 160) - 50;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 6);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createStarfield(): {
  points: THREE.Points;
  geometry: THREE.BufferGeometry;
  material: THREE.PointsMaterial;
} {
  const count = 520;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = ((i * 137.508) % 360) * (Math.PI / 180);
    const phi = Math.acos(0.12 + ((i * 0.6180339) % 0.85));
    const r = 34 + (i % 7) * 1.4;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) + 1.5;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: '#FFF5DF',
    size: 0.19,
    transparent: true,
    opacity: 0.85,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geometry, material);
  return { points, geometry, material };
}

interface LightingRig {
  hemiLight: THREE.HemisphereLight;
  keyLight: THREE.DirectionalLight;
  fillLight: THREE.DirectionalLight;
  stageSpotLeft: THREE.SpotLight;
  stageSpotRight: THREE.SpotLight;
  uplightPool: THREE.PointLight[];
  starfield: THREE.Points;
  starMaterial: THREE.PointsMaterial;
  floorMat: THREE.MeshPhysicalMaterial;
  lawnMat: THREE.MeshStandardMaterial;
}

function applyMaterialState(
  palette: DecorMaterialPalette,
  state: DecorStudioState
) {
  // Drapes
  palette.drapeMat.color.set(state.drapeColor);
  const darkerDrape = new THREE.Color(state.drapeColor).multiplyScalar(0.84);
  palette.drapeAccentMat.color.copy(darkerDrape);

  // Flowers
  const flower = getFlowerThemeById(state.flowerTheme);
  palette.flowerPrimaryMat.color.set(flower.primaryHex);
  palette.flowerSecondaryMat.color.set(flower.secondaryHex);
  palette.foliageMat.color.set(flower.foliageHex);

  // Carpet & Sofa Accent
  const accent = getAccentSwatchById(state.accentColor);
  palette.accentFabricMat.color.set(accent.hex);
  palette.carpetMat.color.set(accent.hex);
  palette.carpetBorderMat.color.set(accent.carpetBorderHex);
}

function applyElementVisibilityAndScale(
  presetResult: PresetBuildResult,
  state: DecorStudioState
) {
  const { elements } = state;

  presetResult.chandeliersGroup.visible = elements.chandeliers.enabled;
  for (const anchor of presetResult.chandelierAnchors) {
    anchor.scale.setScalar(elements.chandeliers.scale);
  }

  presetResult.floralUrnsGroup.visible = elements.floralUrns.enabled;
  for (const anchor of presetResult.urnAnchors) {
    anchor.scale.setScalar(elements.floralUrns.scale);
  }

  presetResult.floorCandlesGroup.visible = elements.floorCandles.enabled;
  presetResult.fairyLightsGroup.visible = elements.fairyLights.enabled;
  presetResult.walkwayCarpetGroup.visible = elements.walkwayCarpet.enabled;
}

function applyLightingMode(
  mode: LightingMode,
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  rig: LightingRig,
  palette: DecorMaterialPalette,
  presetResult: PresetBuildResult | null,
  elements: DecorStudioState['elements']
) {
  const chandelierFactor = elements.chandeliers.enabled ? 1 : 0;

  if (mode === 'day') {
    scene.background = new THREE.Color('#EAE4D7');
    scene.fog = new THREE.FogExp2('#EAE4D7', 0.015);
    renderer.toneMappingExposure = 1.05;

    rig.hemiLight.color.set('#FFFDF8');
    rig.hemiLight.groundColor.set('#C9B99F');
    rig.hemiLight.intensity = 1.15;

    rig.keyLight.color.set('#FFF5E0');
    rig.keyLight.intensity = 2.45;
    rig.keyLight.position.set(10, 15, 11);

    rig.fillLight.color.set('#E2ECFA');
    rig.fillLight.intensity = 0.72;

    rig.stageSpotLeft.intensity = 0;
    rig.stageSpotRight.intensity = 0;
    rig.starfield.visible = false;

    rig.floorMat.color.set('#F2ECE1');
    rig.floorMat.roughness = 0.16;
    rig.lawnMat.color.set('#8CA37A');

    palette.chandelierGlowMat.emissiveIntensity = 0.6;
    palette.crystalMat.emissiveIntensity = 0.08;
    palette.candleFlameMat.emissiveIntensity = 1.2;
    palette.fairyBulbMat.emissiveIntensity = 0.75;
    palette.uplightLensMat.emissiveIntensity = 0.4;
    palette.neonTubeMat.emissiveIntensity = 0.9;
    palette.neonPlaqueMat.emissiveIntensity = 0.45;

    if (presetResult) {
      presetResult.chandelierLights.forEach((l) => {
        l.intensity = 0.6 * chandelierFactor;
      });
    }
    rig.uplightPool.forEach((l) => {
      l.intensity = 0.25;
    });
  } else if (mode === 'sunset') {
    scene.background = new THREE.Color('#E3AA86');
    scene.fog = new THREE.FogExp2('#DCA07E', 0.018);
    renderer.toneMappingExposure = 1.08;

    rig.hemiLight.color.set('#FFD8B8');
    rig.hemiLight.groundColor.set('#7A5648');
    rig.hemiLight.intensity = 0.92;

    rig.keyLight.color.set('#FFA35A');
    rig.keyLight.intensity = 2.5;
    rig.keyLight.position.set(-14, 7.5, 10);

    rig.fillLight.color.set('#D9A0B6');
    rig.fillLight.intensity = 0.68;

    rig.stageSpotLeft.intensity = 14;
    rig.stageSpotRight.intensity = 14;
    rig.stageSpotLeft.color.set('#FFD6A0');
    rig.stageSpotRight.color.set('#FFD6A0');
    rig.starfield.visible = false;

    rig.floorMat.color.set('#DFD3C2');
    rig.floorMat.roughness = 0.14;
    rig.lawnMat.color.set('#5F6F4E');

    palette.chandelierGlowMat.emissiveIntensity = 1.65;
    palette.crystalMat.emissiveIntensity = 0.22;
    palette.candleFlameMat.emissiveIntensity = 2.3;
    palette.fairyBulbMat.emissiveIntensity = 1.75;
    palette.uplightLensMat.emissiveIntensity = 1.35;
    palette.neonTubeMat.emissiveIntensity = 1.8;
    palette.neonPlaqueMat.emissiveIntensity = 0.78;

    if (presetResult) {
      presetResult.chandelierLights.forEach((l) => {
        l.intensity = 2.6 * chandelierFactor;
      });
    }
    rig.uplightPool.forEach((l, idx) => {
      const hasTarget =
        presetResult && idx < presetResult.uplightPositions.length;
      l.intensity = hasTarget ? 2.1 : 0;
      l.color.set('#FFBA75');
    });
  } else {
    // Night
    scene.background = new THREE.Color('#091022');
    scene.fog = new THREE.FogExp2('#091022', 0.02);
    renderer.toneMappingExposure = 1.16;

    rig.hemiLight.color.set('#283C6E');
    rig.hemiLight.groundColor.set('#1C1418');
    rig.hemiLight.intensity = 0.62;

    rig.keyLight.color.set('#8FA9E0');
    rig.keyLight.intensity = 0.72;
    rig.keyLight.position.set(8, 14, 12);

    rig.fillLight.color.set('#4D66A3');
    rig.fillLight.intensity = 0.42;

    rig.stageSpotLeft.intensity = 42;
    rig.stageSpotRight.intensity = 42;
    rig.stageSpotLeft.color.set('#FFE3BA');
    rig.stageSpotRight.color.set('#FFD8A6');
    rig.starfield.visible = true;

    rig.floorMat.color.set('#CFC6BA');
    rig.floorMat.roughness = 0.11;
    rig.lawnMat.color.set('#1D291E');

    palette.chandelierGlowMat.emissiveIntensity = 2.8;
    palette.crystalMat.emissiveIntensity = 0.36;
    palette.candleFlameMat.emissiveIntensity = 3.2;
    palette.fairyBulbMat.emissiveIntensity = 2.9;
    palette.uplightLensMat.emissiveIntensity = 2.4;
    palette.neonTubeMat.emissiveIntensity = 2.8;
    palette.neonPlaqueMat.emissiveIntensity = 1.1;

    if (presetResult) {
      presetResult.chandelierLights.forEach((l) => {
        l.intensity = 5.2 * chandelierFactor;
      });
    }
    rig.uplightPool.forEach((l, idx) => {
      const hasTarget =
        presetResult && idx < presetResult.uplightPositions.length;
      l.intensity = hasTarget ? 4.4 : 0;
      l.color.set('#FFB668');
    });
  }
}

export function DecorStudio3D({
  state,
  cameraAngle = 'front',
  cameraTrigger = 0,
  onEngineReady,
  className = '',
}: DecorStudio3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const stateRef = useRef<DecorStudioState>(state);
  const onEngineReadyRef = useRef(onEngineReady);

  useEffect(() => {
    onEngineReadyRef.current = onEngineReady;
  }, [onEngineReady]);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const paletteRef = useRef<DecorMaterialPalette | null>(null);
  const rigRef = useRef<LightingRig | null>(null);
  const activePresetIdRef = useRef<DecorPresetId | null>(null);
  const presetBuildRef = useRef<PresetBuildResult | null>(null);

  // Smooth camera transition targets
  const cameraAnimRef = useRef<{
    active: boolean;
    targetPos: THREE.Vector3;
    targetLookAt: THREE.Vector3;
  }>({
    active: false,
    targetPos: new THREE.Vector3(0, 3.3, 11.2),
    targetLookAt: new THREE.Vector3(0, 2.0, -2.2),
  });

  const triggerCameraAngle = (angle: CameraAnglePreset) => {
    const cfg =
      CAMERA_ANGLE_OPTIONS.find((c) => c.id === angle) ??
      CAMERA_ANGLE_OPTIONS[0];
    cameraAnimRef.current.targetPos.set(...cfg.position);
    cameraAnimRef.current.targetLookAt.set(...cfg.target);
    cameraAnimRef.current.active = true;
  };

  // Initialize Three.js WebGL engine once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
    } catch {
      queueMicrotask(() => {
        setWebglError(
          'WebGL 3D context could not be initialized on this device.'
        );
      });
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 140);
    camera.position.set(0, 3.3, 11.2);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.2;
    controls.maxDistance = 24;
    controls.minPolarAngle = 0.14;
    controls.maxPolarAngle = Math.PI / 2 - 0.04; // Never clip below floor
    controls.target.set(0, 2.0, -2.2);
    controls.update();
    controlsRef.current = controls;

    const handleControlStart = () => {
      cameraAnimRef.current.active = false;
    };
    controls.addEventListener('start', handleControlStart);

    // Glossy Ballroom Floor + Outer Lawn Perimeter
    const floorTex = createMarbleFloorTexture();
    const floorGeo = new THREE.CircleGeometry(14, 64);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshPhysicalMaterial({
      color: '#EAE2D3',
      map: floorTex,
      roughness: 0.15,
      metalness: 0.08,
      clearcoat: 0.72,
      clearcoatRoughness: 0.12,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const floorGoldRimGeo = new THREE.RingGeometry(13.9, 14.08, 64);
    floorGoldRimGeo.rotateX(-Math.PI / 2);
    const floorGoldRimMat = new THREE.MeshStandardMaterial({
      color: '#C59B27',
      roughness: 0.3,
      metalness: 0.85,
    });
    const floorGoldRim = new THREE.Mesh(floorGoldRimGeo, floorGoldRimMat);
    floorGoldRim.position.y = 0.004;
    scene.add(floorGoldRim);

    const lawnGeo = new THREE.RingGeometry(14.05, 52, 64);
    lawnGeo.rotateX(-Math.PI / 2);
    const lawnMat = new THREE.MeshStandardMaterial({
      color: '#233022',
      roughness: 0.92,
      metalness: 0.02,
    });
    const lawnMesh = new THREE.Mesh(lawnGeo, lawnMat);
    lawnMesh.position.y = -0.01;
    lawnMesh.receiveShadow = true;
    scene.add(lawnMesh);

    // Starfield
    const {
      points: starfield,
      geometry: starGeo,
      material: starMaterial,
    } = createStarfield();
    scene.add(starfield);

    // Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#FFFDF8', '#554438', 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF5E0', 2.0);
    keyLight.position.set(10, 15, 11);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 45;
    keyLight.shadow.camera.left = -12;
    keyLight.shadow.camera.right = 12;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -12;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#D9E4F5', 0.6);
    fillLight.position.set(-10, 9, 6);
    scene.add(fillLight);

    const stageSpotLeft = new THREE.SpotLight(
      '#FFE3BA',
      30,
      24,
      Math.PI / 5,
      0.55,
      1.3
    );
    stageSpotLeft.position.set(-5.5, 7.8, 4.5);
    stageSpotLeft.target.position.set(0, 1.8, -2.2);
    scene.add(stageSpotLeft);
    scene.add(stageSpotLeft.target);

    const stageSpotRight = new THREE.SpotLight(
      '#FFE3BA',
      30,
      24,
      Math.PI / 5,
      0.55,
      1.3
    );
    stageSpotRight.position.set(5.5, 7.8, 4.5);
    stageSpotRight.target.position.set(0, 1.8, -2.2);
    scene.add(stageSpotRight);
    scene.add(stageSpotRight.target);

    const uplightPool: THREE.PointLight[] = [];
    for (let i = 0; i < 4; i++) {
      const pLight = new THREE.PointLight('#FFB668', 0, 5.5, 1.6);
      scene.add(pLight);
      uplightPool.push(pLight);
    }

    const rig: LightingRig = {
      hemiLight,
      keyLight,
      fillLight,
      stageSpotLeft,
      stageSpotRight,
      uplightPool,
      starfield,
      starMaterial,
      floorMat,
      lawnMat,
    };
    rigRef.current = rig;

    const palette = createDecorMaterialPalette();
    paletteRef.current = palette;

    // Initial Preset Build
    const initial = stateRef.current;
    const built = buildDecorPreset(initial.preset, palette);
    scene.add(built.root);
    activePresetIdRef.current = initial.preset;
    presetBuildRef.current = built;

    // Position uplight pool & spotlights
    built.uplightPositions.forEach((pos, idx) => {
      if (uplightPool[idx]) {
        uplightPool[idx].position.copy(pos);
      }
    });
    stageSpotLeft.target.position.copy(built.stageFocalTarget);
    stageSpotRight.target.position.copy(built.stageFocalTarget);

    applyMaterialState(palette, initial);
    applyElementVisibilityAndScale(built, initial);
    applyLightingMode(
      initial.lightingMode,
      scene,
      renderer,
      rig,
      palette,
      built,
      initial.elements
    );

    // Expose imperative handle
    onEngineReadyRef.current?.({
      captureSnapshot: () => {
        if (!rendererRef.current || !sceneRef.current || !cameraRef.current) {
          return null;
        }
        rendererRef.current.render(sceneRef.current, cameraRef.current);
        return rendererRef.current.domElement.toDataURL('image/png');
      },
      setCameraAngle: triggerCameraAngle,
    });

    // ResizeObserver for crisp responsive viewport
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 1);
        const h = Math.max(entry.contentRect.height, 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Animation loop (gentle candle flicker, fairy twinkle, smooth camera transitions)
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      if (cameraAnimRef.current.active) {
        camera.position.lerp(cameraAnimRef.current.targetPos, 0.08);
        controls.target.lerp(cameraAnimRef.current.targetLookAt, 0.08);
        if (
          camera.position.distanceTo(cameraAnimRef.current.targetPos) < 0.03 &&
          controls.target.distanceTo(cameraAnimRef.current.targetLookAt) < 0.03
        ) {
          cameraAnimRef.current.active = false;
        }
      }

      const currentBuild = presetBuildRef.current;
      const mode = stateRef.current.lightingMode;
      if (currentBuild) {
        if (currentBuild.floorCandlesGroup.visible && currentBuild.animatedFlames.length > 0) {
          for (let i = 0; i < currentBuild.animatedFlames.length; i++) {
            const flame = currentBuild.animatedFlames[i];
            const flicker =
              0.92 +
              Math.sin(elapsed * 7.5 + i * 1.9) * 0.09 +
              Math.cos(elapsed * 13.1 + i) * 0.05;
            flame.scale.set(1, flicker, 1);
          }
        }
        if (
          mode === 'night' &&
          currentBuild.fairyLightsGroup.visible &&
          currentBuild.animatedFairyBulbs.length > 0
        ) {
          for (let i = 0; i < currentBuild.animatedFairyBulbs.length; i += 3) {
            const bulb = currentBuild.animatedFairyBulbs[i];
            const pulse = 0.8 + Math.sin(elapsed * 3.2 + i * 0.7) * 0.25;
            bulb.scale.setScalar(pulse);
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      onEngineReadyRef.current?.(null);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.dispose();

      if (presetBuildRef.current) {
        scene.remove(presetBuildRef.current.root);
        presetBuildRef.current.dispose();
        presetBuildRef.current = null;
      }

      floorGeo.dispose();
      floorMat.dispose();
      floorTex.dispose();
      floorGoldRimGeo.dispose();
      floorGoldRimMat.dispose();
      lawnGeo.dispose();
      lawnMat.dispose();
      starGeo.dispose();
      starMaterial.dispose();
      palette.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }

      sceneRef.current = null;
      rendererRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      paletteRef.current = null;
      rigRef.current = null;
      activePresetIdRef.current = null;
    };
  }, []);

  // React to state changes with 0-second instant customization
  useEffect(() => {
    stateRef.current = state;
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const palette = paletteRef.current;
    const rig = rigRef.current;
    if (!scene || !renderer || !palette || !rig) return;

    // Rebuild geometry ONLY if preset changed
    if (activePresetIdRef.current !== state.preset) {
      if (presetBuildRef.current) {
        scene.remove(presetBuildRef.current.root);
        presetBuildRef.current.dispose();
      }
      const nextBuild = buildDecorPreset(state.preset, palette);
      scene.add(nextBuild.root);
      presetBuildRef.current = nextBuild;
      activePresetIdRef.current = state.preset;

      nextBuild.uplightPositions.forEach((pos, idx) => {
        if (rig.uplightPool[idx]) {
          rig.uplightPool[idx].position.copy(pos);
        }
      });
      rig.stageSpotLeft.target.position.copy(nextBuild.stageFocalTarget);
      rig.stageSpotRight.target.position.copy(nextBuild.stageFocalTarget);
    }

    const currentBuild = presetBuildRef.current;
    if (currentBuild) {
      applyMaterialState(palette, state);
      applyElementVisibilityAndScale(currentBuild, state);
      applyLightingMode(
        state.lightingMode,
        scene,
        renderer,
        rig,
        palette,
        currentBuild,
        state.elements
      );
    }
  }, [state]);

  // React to explicit camera angle triggers
  useEffect(() => {
    if (cameraTrigger > 0) {
      triggerCameraAngle(cameraAngle);
    }
  }, [cameraAngle, cameraTrigger]);

  if (webglError) {
    return (
      <div
        className={`flex items-center justify-center bg-[#1E1614] text-[#FBF7F0] p-8 text-center ${className}`}
      >
        <div className="max-w-md space-y-2">
          <p className="font-serif text-2xl text-[#C59B27]">
            3D Viewport Unavailable
          </p>
          <p className="text-xs text-[#FBF7F0]/80 leading-relaxed">
            {webglError}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full select-none touch-none ${className}`}
      aria-label="Interactive 3D Wedding Decor Viewport"
    />
  );
}
