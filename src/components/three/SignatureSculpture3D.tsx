import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Compass, Expand, Pause, Play, Sparkles } from 'lucide-react';
import { SEED_IMAGE_PATHS } from '../../data/seed';
import {
  CAMERA_PRESETS,
  CameraPresetId,
  SCULPTURE_FINISHES,
  SculptureFinishId,
  computeDampedScalar,
  computeExplodedOffsets,
  getNextCameraPreset,
} from '../../utils/spatialKinematics';

interface SignatureSculpture3DProps {
  mode: 'interactive_3d' | 'static_poster';
  compact?: boolean;
  enableZoom?: boolean;
  defaultFinish?: SculptureFinishId;
  stageLabel?: string;
}

// Module-scoped scratch objects to prevent per-frame allocations inside the render loop
const _dummy = new THREE.Object3D();
const _targetPrimaryColor = new THREE.Color();
const _targetSecondaryColor = new THREE.Color();
const _targetCoreColor = new THREE.Color();
const _targetCoreEmissive = new THREE.Color();
const _targetRimColor = new THREE.Color();
const _presetCamPos = new THREE.Vector3();
const _presetTarget = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createBrushedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const shade = 112 + Math.floor(Math.sin(y * 0.45) * 14 + ((y * 37) % 19));
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, 256, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    grad.addColorStop(0.45, 'rgba(6, 7, 12, 0.42)');
    grad.addColorStop(0.8, 'rgba(8, 9, 13, 0.12)');
    grad.addColorStop(1, 'rgba(8, 9, 13, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export function SignatureSculpture3D({
  mode,
  compact = false,
  enableZoom = false,
  defaultFinish = 'chrome',
  stageLabel = 'Spatial Assembly Study · 01',
}: SignatureSculpture3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallbackActive, setFallbackActive] = useState(false);
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [narrowViewport, setNarrowViewport] = useState(false);

  // Interactive 3D control state synced to WebGL via ref without remounting renderer
  const [finishId, setFinishId] = useState<SculptureFinishId>(defaultFinish);
  const [exploded, setExploded] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('hero');
  const [dockCollapsed, setDockCollapsed] = useState(compact);
  const [pulseCount, setPulseCount] = useState(0);

  const controlsStateRef = useRef({
    finishId: defaultFinish,
    exploded: false,
    autoRotate: true,
    wireframe: false,
    cameraPreset: 'hero' as CameraPresetId,
    presetDirty: false,
    pulseTrigger: 0,
  });

  useEffect(() => {
    controlsStateRef.current.finishId = finishId;
  }, [finishId]);

  useEffect(() => {
    controlsStateRef.current.exploded = exploded;
  }, [exploded]);

  useEffect(() => {
    controlsStateRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    controlsStateRef.current.wireframe = wireframe;
  }, [wireframe]);

  useEffect(() => {
    controlsStateRef.current.cameraPreset = cameraPreset;
    controlsStateRef.current.presetDirty = true;
  }, [cameraPreset]);

  useEffect(() => {
    controlsStateRef.current.pulseTrigger = pulseCount;
  }, [pulseCount]);

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileQuery = window.matchMedia('(max-width: 767px)');

    const syncEnv = () => {
      setReducedMotion(motionQuery.matches);
      setNarrowViewport(mobileQuery.matches);
    };
    syncEnv();

    motionQuery.addEventListener('change', syncEnv);
    mobileQuery.addEventListener('change', syncEnv);
    return () => {
      motionQuery.removeEventListener('change', syncEnv);
      mobileQuery.removeEventListener('change', syncEnv);
    };
  }, []);

  const shouldUseStatic =
    mode === 'static_poster' || reducedMotion || narrowViewport || fallbackActive;

  useEffect(() => {
    if (shouldUseStatic) {
      setReady(true);
      return;
    }

    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer | null = null;
    let orbitControls: OrbitControls | null = null;
    let frameId = 0;
    let disposed = false;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#08090D');
    scene.fog = new THREE.Fog('#08090D', 8.0, 17.5);

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 540;
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 32);
    const initialPreset = CAMERA_PRESETS[controlsStateRef.current.cameraPreset];
    camera.position.set(...initialPreset.position);

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
        preserveDrawingBuffer: true,
      });
    } catch {
      setFallbackActive(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.setClearColor('#08090D', 1);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.cursor = 'grab';
    container.innerHTML = '';
    container.appendChild(canvas);

    orbitControls = new OrbitControls(camera, canvas);
    orbitControls.enablePan = false;
    orbitControls.enableZoom = enableZoom;
    orbitControls.minDistance = 4.0;
    orbitControls.maxDistance = 10.5;
    orbitControls.maxPolarAngle = Math.PI * 0.68;
    orbitControls.minPolarAngle = Math.PI * 0.2;
    orbitControls.enableDamping = !isSoftwareGl;
    orbitControls.dampingFactor = 0.06;
    orbitControls.rotateSpeed = 0.72;
    orbitControls.target.set(...initialPreset.target);
    orbitControls.update();

    let userInteracting = false;
    const onOrbitStart = () => {
      userInteracting = true;
      controlsStateRef.current.presetDirty = false;
      canvas.style.cursor = 'grabbing';
    };
    const onOrbitEnd = () => {
      userInteracting = false;
      canvas.style.cursor = 'grab';
    };
    orbitControls.addEventListener('start', onOrbitStart);
    orbitControls.addEventListener('end', onOrbitEnd);

    // Procedural Studio Environment Reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3-Point Studio Lighting: Controlled warm key, cool skylight, Electric Violet rim
    const hemiLight = new THREE.HemisphereLight('#C2CCF7', '#08090D', 0.42);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFFBF4', 2.25);
    keyLight.position.set(3.8, 5.5, 4.4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const initialFinish = SCULPTURE_FINISHES[controlsStateRef.current.finishId];
    const rimLight = new THREE.DirectionalLight(
      initialFinish.rimLightHex,
      initialFinish.rimIntensity,
    );
    rimLight.position.set(-4.3, 2.5, -3.4);
    scene.add(rimLight);

    const frontSpecLight = new THREE.PointLight('#E9E9ED', 1.45, 16);
    frontSpecLight.position.set(-2.5, 1.5, 4.2);
    scene.add(frontSpecLight);

    const subtleFill = new THREE.PointLight('#9D8BFF', 1.5, 14);
    subtleFill.position.set(2.8, -1.6, 3.2);
    scene.add(subtleFill);

    // Procedural textures
    const brushedBumpTex = createBrushedMetalTexture();
    const contactShadowTex = createContactShadowTexture();

    // Composite Asymmetrical Metallic Sculpture Group (11 parts)
    const sculptureGroup = new THREE.Group();

    const primaryMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialFinish.primaryColor),
      metalness: initialFinish.primaryMetalness,
      roughness: initialFinish.primaryRoughness,
      clearcoat: initialFinish.primaryClearcoat,
      clearcoatRoughness: 0.08,
      bumpMap: brushedBumpTex,
      bumpScale: 0.008,
      envMapIntensity: 1.55,
    });

    const secondaryMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialFinish.secondaryColor),
      metalness: 0.88,
      roughness: initialFinish.secondaryRoughness,
      bumpMap: brushedBumpTex,
      bumpScale: 0.006,
      envMapIntensity: 1.35,
    });

    const obsidianSatinMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#131622'),
      metalness: 0.62,
      roughness: 0.44,
    });

    const prismCoreMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialFinish.coreColor),
      emissive: new THREE.Color(initialFinish.coreEmissive),
      emissiveIntensity: 0.78,
      metalness: 0.25,
      roughness: 0.09,
      clearcoat: 1.0,
    });

    const latticeMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialFinish.rimLightHex),
      wireframe: true,
      transparent: true,
      opacity: 0.34,
    });

    // 1. Primary sculpted asymmetrical ribbon knot
    const knotGeo = new THREE.TorusKnotGeometry(
      1.14,
      0.205,
      isSoftwareGl ? 96 : 168,
      28,
      2,
      3,
    );
    const knotMesh = new THREE.Mesh(knotGeo, primaryMaterial);
    knotMesh.castShadow = !isSoftwareGl;
    knotMesh.receiveShadow = !isSoftwareGl;
    sculptureGroup.add(knotMesh);

    // 2. Cantilevered outer brushed gimbal
    const outerRingGeo = new THREE.TorusGeometry(1.8, 0.056, 24, 96);
    const outerRing = new THREE.Mesh(outerRingGeo, secondaryMaterial);
    outerRing.rotation.set(Math.PI * 0.34, Math.PI * 0.18, 0.22);
    outerRing.castShadow = !isSoftwareGl;
    sculptureGroup.add(outerRing);

    // 3. Asymmetric intersecting secondary arc
    const innerRingGeo = new THREE.TorusGeometry(1.42, 0.038, 20, 84, Math.PI * 1.48);
    const innerRing = new THREE.Mesh(innerRingGeo, primaryMaterial);
    innerRing.rotation.set(-Math.PI * 0.28, Math.PI * 0.42, -0.4);
    sculptureGroup.add(innerRing);

    // 4. Precision equatorial telemetry collar
    const collarGeo = new THREE.TorusGeometry(0.98, 0.018, 16, 72);
    const collarMesh = new THREE.Mesh(collarGeo, secondaryMaterial);
    collarMesh.rotation.set(Math.PI * 0.48, 0.12, 0.08);
    sculptureGroup.add(collarMesh);

    // 5. Faceted central prism core
    const coreGeo = new THREE.OctahedronGeometry(0.45, 0);
    const coreMesh = new THREE.Mesh(coreGeo, prismCoreMaterial);
    coreMesh.position.set(0.06, -0.04, 0);
    sculptureGroup.add(coreMesh);

    // 6. Geodesic wireframe resonance lattice around core
    const latticeGeo = new THREE.IcosahedronGeometry(0.66, 1);
    const latticeMesh = new THREE.Mesh(latticeGeo, latticeMaterial);
    latticeMesh.position.copy(coreMesh.position);
    sculptureGroup.add(latticeMesh);

    // 7-9. Three precision structural tension struts
    const strutGeo = new THREE.CylinderGeometry(0.022, 0.022, 2.7, 14);
    const strutABasePos = new THREE.Vector3(-0.22, 0.1, -0.15);
    const strutA = new THREE.Mesh(strutGeo, obsidianSatinMaterial);
    strutA.rotation.z = Math.PI * 0.29;
    strutA.position.copy(strutABasePos);
    sculptureGroup.add(strutA);

    const strutBBasePos = new THREE.Vector3(0.32, -0.14, 0.2);
    const strutB = new THREE.Mesh(strutGeo, secondaryMaterial);
    strutB.rotation.set(0.4, 0, -Math.PI * 0.22);
    strutB.position.copy(strutBBasePos);
    sculptureGroup.add(strutB);

    const strutCBasePos = new THREE.Vector3(0.04, 0.06, -0.28);
    const strutC = new THREE.Mesh(strutGeo, obsidianSatinMaterial);
    strutC.rotation.set(Math.PI * 0.36, 0.25, 0.18);
    strutC.position.copy(strutCBasePos);
    sculptureGroup.add(strutC);

    // 10. Instanced orbital satellite constellation (36 faceted micro-nodes)
    const ORBIT_COUNT = 36;
    const satelliteGeo = new THREE.OctahedronGeometry(0.036, 0);
    const satelliteMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#E9E9ED'),
      emissive: new THREE.Color('#9D8BFF'),
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.2,
    });
    const orbitalSatellites = new THREE.InstancedMesh(satelliteGeo, satelliteMat, ORBIT_COUNT);
    const orbitalParams = Array.from({ length: ORBIT_COUNT }).map((_, i) => ({
      radius: 1.98 + (i % 5) * 0.16,
      speed: (0.28 + (i % 4) * 0.09) * (i % 2 === 0 ? 1 : -1),
      tiltX: ((i % 7) - 3) * 0.16,
      tiltZ: ((i % 5) - 2) * 0.14,
      phase: (i / ORBIT_COUNT) * Math.PI * 2,
      scale: 0.72 + (i % 3) * 0.28,
    }));
    sculptureGroup.add(orbitalSatellites);

    // 11. Architectural stepped plinth base & contact shadow floor
    const plinthGeo = new THREE.CylinderGeometry(1.38, 1.54, 0.09, 48);
    const plinthMesh = new THREE.Mesh(plinthGeo, obsidianSatinMaterial);
    plinthMesh.position.y = -1.96;
    plinthMesh.receiveShadow = !isSoftwareGl;
    scene.add(plinthMesh);

    const plinthRingGeo = new THREE.TorusGeometry(1.42, 0.012, 12, 64);
    const plinthRing = new THREE.Mesh(plinthRingGeo, secondaryMaterial);
    plinthRing.rotation.x = Math.PI / 2;
    plinthRing.position.y = -1.915;
    scene.add(plinthRing);

    const shadowDiscGeo = new THREE.PlaneGeometry(5.2, 5.2);
    const shadowDiscMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadowDisc = new THREE.Mesh(shadowDiscGeo, shadowDiscMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = -2.005;
    scene.add(shadowDisc);

    const floorGeo = new THREE.CircleGeometry(9.5, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#07080D'),
      metalness: 0.28,
      roughness: 0.74,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -2.015;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    sculptureGroup.position.y = 0.1;
    scene.add(sculptureGroup);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const pointerDownPos = { x: 0, y: 0 };
    const raycaster = new THREE.Raycaster();
    const clickNdc = new THREE.Vector2();

    let isVisible = true;
    let lastTime = performance.now();
    let elapsedTotal = 0;
    let explodeProgress = 0;
    let pulseEnergy = 0;
    let lastSeenPulseTrigger = controlsStateRef.current.pulseTrigger;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.targetX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.targetY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };

    const handleCanvasPointerDown = (e: PointerEvent) => {
      pointerDownPos.x = e.clientX;
      pointerDownPos.y = e.clientY;
    };

    const handleCanvasPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;

      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      clickNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      clickNdc.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      raycaster.setFromCamera(clickNdc, camera);
      const hits = raycaster.intersectObject(sculptureGroup, true);
      if (hits.length > 0) {
        pulseEnergy = 1.0;
      }
    };

    const renderScene = () => {
      if (disposed || !renderer) return;
      renderer.render(scene, camera);
    };

    const handleResize = () => {
      if (!container || !renderer || disposed) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderScene();
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setFallbackActive(true);
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('pointerdown', handleCanvasPointerDown);
    canvas.addEventListener('pointerup', handleCanvasPointerUp);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('resize', handleResize);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            handleResize();
          })
        : null;
    resizeObserver?.observe(container);

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    observer.observe(container);

    const afterDraw = (cb: () => void) => {
      if (!renderer || disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      let polls = 0;
      const poll = () => {
        if (disposed) return;
        polls += 1;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED && polls < 10) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    };

    const tick = () => {
      if (disposed || !renderer) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (isVisible) {
        elapsedTotal += dt;
        const ctrl = controlsStateRef.current;

        if (ctrl.pulseTrigger !== lastSeenPulseTrigger) {
          lastSeenPulseTrigger = ctrl.pulseTrigger;
          pulseEnergy = 1.0;
        }
        pulseEnergy = computeDampedScalar(pulseEnergy, 0, 3.6, dt);

        // Smooth finish transitions
        const finishSpec = SCULPTURE_FINISHES[ctrl.finishId];
        _targetPrimaryColor.set(finishSpec.primaryColor);
        _targetSecondaryColor.set(finishSpec.secondaryColor);
        _targetCoreColor.set(finishSpec.coreColor);
        _targetCoreEmissive.set(finishSpec.coreEmissive);
        _targetRimColor.set(finishSpec.rimLightHex);

        const colorRate = 1 - Math.exp(-6 * dt);
        primaryMaterial.color.lerp(_targetPrimaryColor, colorRate);
        primaryMaterial.metalness = computeDampedScalar(
          primaryMaterial.metalness,
          finishSpec.primaryMetalness,
          6,
          dt,
        );
        primaryMaterial.roughness = computeDampedScalar(
          primaryMaterial.roughness,
          finishSpec.primaryRoughness,
          6,
          dt,
        );
        primaryMaterial.clearcoat = computeDampedScalar(
          primaryMaterial.clearcoat,
          finishSpec.primaryClearcoat,
          6,
          dt,
        );
        primaryMaterial.wireframe = ctrl.wireframe;

        secondaryMaterial.color.lerp(_targetSecondaryColor, colorRate);
        secondaryMaterial.roughness = computeDampedScalar(
          secondaryMaterial.roughness,
          finishSpec.secondaryRoughness,
          6,
          dt,
        );
        secondaryMaterial.wireframe = ctrl.wireframe;

        prismCoreMaterial.color.lerp(_targetCoreColor, colorRate);
        prismCoreMaterial.emissive.lerp(_targetCoreEmissive, colorRate);
        prismCoreMaterial.emissiveIntensity = 0.78 + pulseEnergy * 1.45;
        latticeMaterial.color.lerp(_targetRimColor, colorRate);
        latticeMaterial.opacity = 0.34 + pulseEnergy * 0.45;

        rimLight.color.lerp(_targetRimColor, colorRate);
        rimLight.intensity = finishSpec.rimIntensity + pulseEnergy * 2.4;

        // Smooth exploded assembly offsets
        explodeProgress = computeDampedScalar(explodeProgress, ctrl.exploded ? 1 : 0, 5.5, dt);
        const offsets = computeExplodedOffsets(explodeProgress + pulseEnergy * 0.25);

        outerRing.position.set(...offsets.outerRingOffset);
        innerRing.position.set(...offsets.innerRingOffset);
        collarMesh.position.set(...offsets.collarOffset);
        coreMesh.scale.setScalar(offsets.coreScale + pulseEnergy * 0.14);
        latticeMesh.scale.setScalar(offsets.latticeScale + pulseEnergy * 0.28);

        strutA.position.set(
          strutABasePos.x + offsets.strutAOffset[0],
          strutABasePos.y + offsets.strutAOffset[1],
          strutABasePos.z + offsets.strutAOffset[2],
        );
        strutB.position.set(
          strutBBasePos.x + offsets.strutBOffset[0],
          strutBBasePos.y + offsets.strutBOffset[1],
          strutBBasePos.z + offsets.strutBOffset[2],
        );
        strutC.position.set(
          strutCBasePos.x + offsets.strutCOffset[0],
          strutCBasePos.y + offsets.strutCOffset[1],
          strutCBasePos.z + offsets.strutCOffset[2],
        );

        // Pointer parallax & sculpture rotation
        pointer.x = computeDampedScalar(pointer.x, pointer.targetX, 4, dt);
        pointer.y = computeDampedScalar(pointer.y, pointer.targetY, 4, dt);

        if (ctrl.autoRotate && !userInteracting) {
          sculptureGroup.rotation.y += dt * (0.28 + pulseEnergy * 0.8);
        }
        sculptureGroup.position.y = 0.1 + Math.sin(elapsedTotal * 1.35) * 0.045;
        sculptureGroup.rotation.x = computeDampedScalar(
          sculptureGroup.rotation.x,
          pointer.y * 0.16,
          4.5,
          dt,
        );
        sculptureGroup.rotation.z = computeDampedScalar(
          sculptureGroup.rotation.z,
          -pointer.x * 0.11,
          4.5,
          dt,
        );

        outerRing.rotation.z += dt * 0.16;
        innerRing.rotation.x -= dt * 0.21;
        collarMesh.rotation.y += dt * 0.32;
        coreMesh.rotation.y -= dt * (0.5 + pulseEnergy * 1.5);
        coreMesh.rotation.x += dt * 0.26;
        latticeMesh.rotation.y += dt * 0.22;

        // Update instanced orbital satellites (zero allocation)
        for (let i = 0; i < ORBIT_COUNT; i += 1) {
          const p = orbitalParams[i];
          const angle = p.phase + elapsedTotal * p.speed;
          const r = p.radius * offsets.orbitalRadiusMultiplier;
          const ox = Math.cos(angle) * r;
          const oz = Math.sin(angle) * r;
          const oy = Math.sin(angle * 2 + p.phase) * 0.34 + Math.cos(angle) * p.tiltX;
          _dummy.position.set(ox, oy, oz);
          _dummy.rotation.set(angle, angle * 0.7, p.tiltZ);
          _dummy.scale.setScalar(p.scale * (1 + pulseEnergy * 0.45));
          _dummy.updateMatrix();
          orbitalSatellites.setMatrixAt(i, _dummy.matrix);
        }
        orbitalSatellites.instanceMatrix.needsUpdate = true;

        // Smooth camera preset transition when requested via dock
        if (ctrl.presetDirty && orbitControls && !userInteracting) {
          const preset = CAMERA_PRESETS[ctrl.cameraPreset];
          _presetCamPos.set(...preset.position);
          _presetTarget.set(...preset.target);
          const camRate = 1 - Math.exp(-5.5 * dt);
          camera.position.lerp(_presetCamPos, camRate);
          orbitControls.target.lerp(_presetTarget, camRate);
          if (camera.position.distanceTo(_presetCamPos) < 0.03) {
            camera.position.copy(_presetCamPos);
            orbitControls.target.copy(_presetTarget);
            ctrl.presetDirty = false;
          }
        }

        orbitControls?.update();
        renderScene();
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    orbitalSatellites.computeBoundingSphere();
    renderScene();
    setReady(true);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver?.disconnect();
      observer.disconnect();
      orbitControls?.removeEventListener('start', onOrbitStart);
      orbitControls?.removeEventListener('end', onOrbitEnd);
      orbitControls?.dispose();
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('pointerdown', handleCanvasPointerDown);
      canvas.removeEventListener('pointerup', handleCanvasPointerUp);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);

      knotGeo.dispose();
      outerRingGeo.dispose();
      innerRingGeo.dispose();
      collarGeo.dispose();
      coreGeo.dispose();
      latticeGeo.dispose();
      strutGeo.dispose();
      satelliteGeo.dispose();
      plinthGeo.dispose();
      plinthRingGeo.dispose();
      shadowDiscGeo.dispose();
      floorGeo.dispose();

      primaryMaterial.dispose();
      secondaryMaterial.dispose();
      obsidianSatinMaterial.dispose();
      prismCoreMaterial.dispose();
      latticeMaterial.dispose();
      satelliteMat.dispose();
      shadowDiscMat.dispose();
      floorMat.dispose();
      brushedBumpTex.dispose();
      contactShadowTex.dispose();
      envTarget.dispose();

      renderer?.dispose();
    };
  }, [shouldUseStatic, enableZoom]);

  return (
    <div
      data-testid="signature-sculpture-stage"
      data-render-mode={shouldUseStatic ? 'static-poster' : 'webgl-3d'}
      data-finish={finishId}
      data-exploded={exploded ? 'true' : 'false'}
      data-camera-preset={cameraPreset}
      tabIndex={shouldUseStatic ? undefined : 0}
      onKeyDown={(e) => {
        if (shouldUseStatic) return;
        const key = e.key.toLowerCase();
        if (key === 'e') {
          setExploded((v) => !v);
        } else if (key === 'w') {
          setWireframe((v) => !v);
        } else if (key === 'r') {
          setCameraPreset('hero');
          setExploded(false);
          setWireframe(false);
        } else if (key === ' ') {
          e.preventDefault();
          setPulseCount((c) => c + 1);
        }
      }}
      className={`relative overflow-hidden rounded-2xl border border-white/10 bg-[#08090D] focus-visible:outline-2 focus-visible:outline-[#9D8BFF] ${
        compact ? 'h-[340px] sm:h-[400px]' : 'h-[380px] sm:h-[460px] lg:h-[560px]'
      }`}
    >
      {shouldUseStatic ? (
        <img
          src={SEED_IMAGE_PATHS.heroSculpture}
          alt="Asymmetrical liquid chrome and brushed titanium abstract sculpture by Ryt_Nao"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        <>
          {!ready && (
            <img
              src={SEED_IMAGE_PATHS.heroSculpture}
              alt="Sculptural metallic centerpiece loading preview"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <div ref={mountRef} className="h-full w-full" />
        </>
      )}

      {/* Subtle Top Architectural Caption */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-3 bg-gradient-to-b from-[#08090D]/80 via-[#08090D]/30 to-transparent px-4 pb-6 pt-3.5 text-[10px] font-mono-tech text-[#777B89] sm:text-[11px]">
        <span className="truncate">{stageLabel}</span>
        <span className="shrink-0 whitespace-nowrap">
          {shouldUseStatic ? 'Static Studio Plate' : 'Drag Orbit · Click Pulse'}
        </span>
      </div>

      {/* Collapsible Bottom Control Dock (Zero backdrop-filter over WebGL) */}
      {!shouldUseStatic && (
        <div
          data-testid="sculpture-dock"
          className="absolute inset-x-3 bottom-3 z-20 flex flex-col gap-2 sm:inset-x-4 sm:bottom-4"
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              data-testid="toggle-dock"
              aria-expanded={!dockCollapsed}
              onClick={() => setDockCollapsed((c) => !c)}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-[#11131B]/95 px-2.5 py-1 text-[11px] font-mono-tech text-[#E9E9ED] transition-colors hover:border-[#9D8BFF]/60"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5 text-[#9D8BFF]" aria-hidden="true" />
                  <span>Controls</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5 text-[#9D8BFF]" aria-hidden="true" />
                  <span>Hide Controls</span>
                </>
              )}
            </button>

            <span className="hidden rounded-lg border border-white/10 bg-[#11131B]/90 px-2.5 py-1 font-mono-tech text-[11px] text-[#777B89] sm:inline-block">
              {SCULPTURE_FINISHES[finishId].label}
            </span>
          </div>

          {!dockCollapsed && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/12 bg-[#11131B]/95 px-3 py-2">
              {/* Material Finish Swatches */}
              <div className="flex items-center gap-1.5" role="group" aria-label="Material finish">
                {(Object.keys(SCULPTURE_FINISHES) as SculptureFinishId[]).map((id) => {
                  const spec = SCULPTURE_FINISHES[id];
                  const active = finishId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      data-testid={`finish-${id}`}
                      aria-pressed={active}
                      onClick={() => setFinishId(id)}
                      className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-[#9D8BFF] bg-[#1B1E29] text-[#E9E9ED]'
                          : 'border-white/10 bg-[#0B0D14] text-[#777B89] hover:text-[#E9E9ED]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-full border border-white/25"
                        style={{ backgroundColor: spec.swatchHex }}
                      />
                      <span>{spec.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              {/* Kinematics & Viewport Actions */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-testid="toggle-explode"
                  aria-pressed={exploded}
                  onClick={() => setExploded((v) => !v)}
                  className={`inline-flex min-h-8 items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    exploded
                      ? 'border-[#9D8BFF] bg-[#9D8BFF] text-[#08090D]'
                      : 'border-white/10 bg-[#0B0D14] text-[#E9E9ED] hover:border-white/25'
                  }`}
                >
                  <Expand className="h-3 w-3" aria-hidden="true" />
                  <span>{exploded ? 'Assemble' : 'Explode'}</span>
                </button>

                <button
                  type="button"
                  data-testid="toggle-wireframe"
                  aria-pressed={wireframe}
                  onClick={() => setWireframe((v) => !v)}
                  className={`inline-flex min-h-8 items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    wireframe
                      ? 'border-[#9D8BFF] bg-[#1B1E29] text-[#9D8BFF]'
                      : 'border-white/10 bg-[#0B0D14] text-[#777B89] hover:text-[#E9E9ED]'
                  }`}
                >
                  <span>Wire</span>
                </button>

                <button
                  type="button"
                  data-testid="toggle-orbit"
                  aria-pressed={autoRotate}
                  aria-label={autoRotate ? 'Pause auto rotation' : 'Resume auto rotation'}
                  onClick={() => setAutoRotate((v) => !v)}
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-white/10 bg-[#0B0D14] px-2.5 py-1 text-[11px] font-medium text-[#E9E9ED] transition-colors hover:border-white/25"
                >
                  {autoRotate ? (
                    <Pause className="h-3 w-3 text-[#9D8BFF]" aria-hidden="true" />
                  ) : (
                    <Play className="h-3 w-3 text-[#777B89]" aria-hidden="true" />
                  )}
                  <span>Orbit</span>
                </button>

                <button
                  type="button"
                  data-testid="trigger-pulse"
                  onClick={() => setPulseCount((c) => c + 1)}
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-white/10 bg-[#0B0D14] px-2.5 py-1 text-[11px] font-medium text-[#E9E9ED] transition-colors hover:border-[#9D8BFF]/50"
                >
                  <Sparkles className="h-3 w-3 text-[#9D8BFF]" aria-hidden="true" />
                  <span>Pulse</span>
                </button>

                <button
                  type="button"
                  data-testid="cycle-camera"
                  onClick={() => setCameraPreset((prev) => getNextCameraPreset(prev))}
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-white/10 bg-[#0B0D14] px-2.5 py-1 text-[11px] font-mono-tech text-[#E9E9ED] transition-colors hover:border-white/25"
                >
                  <Compass className="h-3 w-3 text-[#777B89]" aria-hidden="true" />
                  <span>{CAMERA_PRESETS[cameraPreset].label}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
