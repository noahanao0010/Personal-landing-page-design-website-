import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SEED_IMAGE_PATHS } from '../../data/seed';

interface SignatureSculpture3DProps {
  mode: 'interactive_3d' | 'static_poster';
  compact?: boolean;
}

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

export function SignatureSculpture3D({ mode, compact = false }: SignatureSculpture3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallbackActive, setFallbackActive] = useState(false);
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [narrowViewport, setNarrowViewport] = useState(false);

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

  const shouldUseStatic = mode === 'static_poster' || reducedMotion || narrowViewport || fallbackActive;

  useEffect(() => {
    if (shouldUseStatic) {
      setReady(true);
      return;
    }

    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer | null = null;
    let frameId = 0;
    let disposed = false;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#08090D');
    scene.fog = new THREE.Fog('#08090D', 7.5, 16);

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 540;
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 30);
    camera.position.set(0, 0.4, 6.9);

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
    renderer.toneMappingExposure = 1.25;
    renderer.setClearColor('#08090D', 1);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(canvas);

    // Procedural Studio Environment Reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3-Point Studio Lighting: Controlled key, subtle fill, Electric Violet rim
    const hemiLight = new THREE.HemisphereLight('#B8C4F5', '#08090D', 0.35);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFFFFF', 2.2);
    keyLight.position.set(3.8, 5.4, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const violetRim = new THREE.DirectionalLight('#9D8BFF', 3.2);
    violetRim.position.set(-4.2, 2.4, -3.5);
    scene.add(violetRim);

    const frontSpecLight = new THREE.PointLight('#E9E9ED', 1.5, 16);
    frontSpecLight.position.set(-2.4, 1.4, 4.2);
    scene.add(frontSpecLight);

    const subtleFill = new THREE.PointLight('#9D8BFF', 1.6, 14);
    subtleFill.position.set(2.8, -1.6, 3.2);
    scene.add(subtleFill);

    // Composite Asymmetrical Metallic Sculpture Group (7 parts)
    const sculptureGroup = new THREE.Group();

    const chromeMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#AEB4C4'),
      metalness: 0.94,
      roughness: 0.14,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.5,
    });

    const darkTitaniumMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#272C3F'),
      metalness: 0.88,
      roughness: 0.28,
      envMapIntensity: 1.3,
    });

    const obsidianSatinMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#121520'),
      metalness: 0.55,
      roughness: 0.48,
    });

    const prismCoreMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#9D8BFF'),
      emissive: new THREE.Color('#241A4E'),
      emissiveIntensity: 0.7,
      metalness: 0.3,
      roughness: 0.08,
      clearcoat: 1.0,
    });

    // 1. Primary sculpted asymmetrical ribbon knot
    const knotGeo = new THREE.TorusKnotGeometry(1.18, 0.21, isSoftwareGl ? 96 : 160, 28, 2, 3);
    const knotMesh = new THREE.Mesh(knotGeo, chromeMaterial);
    knotMesh.castShadow = !isSoftwareGl;
    knotMesh.receiveShadow = !isSoftwareGl;
    sculptureGroup.add(knotMesh);

    // 2. Cantilevered outer brushed titanium ring
    const outerRingGeo = new THREE.TorusGeometry(1.78, 0.065, 24, 96);
    const outerRing = new THREE.Mesh(outerRingGeo, darkTitaniumMaterial);
    outerRing.rotation.set(Math.PI * 0.34, Math.PI * 0.18, 0.22);
    outerRing.castShadow = !isSoftwareGl;
    sculptureGroup.add(outerRing);

    // 3. Asymmetric intersecting secondary arc
    const innerRingGeo = new THREE.TorusGeometry(1.42, 0.04, 20, 84, Math.PI * 1.45);
    const innerRing = new THREE.Mesh(innerRingGeo, chromeMaterial);
    innerRing.rotation.set(-Math.PI * 0.28, Math.PI * 0.42, -0.4);
    sculptureGroup.add(innerRing);

    // 4. Faceted central prism core
    const coreGeo = new THREE.OctahedronGeometry(0.46, 0);
    const coreMesh = new THREE.Mesh(coreGeo, prismCoreMaterial);
    coreMesh.position.set(0.08, -0.05, 0);
    sculptureGroup.add(coreMesh);

    // 5-6. Precision structural struts
    const strutGeo = new THREE.CylinderGeometry(0.025, 0.025, 2.75, 16);
    const strutA = new THREE.Mesh(strutGeo, obsidianSatinMaterial);
    strutA.rotation.z = Math.PI * 0.29;
    strutA.position.set(-0.22, 0.1, -0.15);
    sculptureGroup.add(strutA);

    const strutB = new THREE.Mesh(strutGeo, darkTitaniumMaterial);
    strutB.rotation.set(0.4, 0, -Math.PI * 0.22);
    strutB.position.set(0.32, -0.15, 0.2);
    sculptureGroup.add(strutB);

    // 7. Architectural plinth base & reflective studio floor
    const plinthGeo = new THREE.CylinderGeometry(1.4, 1.55, 0.1, 48);
    const plinthMesh = new THREE.Mesh(plinthGeo, obsidianSatinMaterial);
    plinthMesh.position.y = -1.95;
    plinthMesh.receiveShadow = !isSoftwareGl;
    scene.add(plinthMesh);

    const floorGeo = new THREE.CircleGeometry(9, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#07080D'),
      metalness: 0.3,
      roughness: 0.72,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -2.01;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    sculptureGroup.position.y = 0.08;
    scene.add(sculptureGroup);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    let isVisible = true;
    let lastTime = performance.now();

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.targetX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.targetY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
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
        pointer.x = THREE.MathUtils.damp(pointer.x, pointer.targetX, 4, dt);
        pointer.y = THREE.MathUtils.damp(pointer.y, pointer.targetY, 4, dt);

        sculptureGroup.rotation.y += dt * 0.26;
        sculptureGroup.rotation.x = THREE.MathUtils.damp(
          sculptureGroup.rotation.x,
          pointer.y * 0.22,
          5,
          dt,
        );
        sculptureGroup.rotation.z = THREE.MathUtils.damp(
          sculptureGroup.rotation.z,
          -pointer.x * 0.14,
          5,
          dt,
        );

        outerRing.rotation.z += dt * 0.14;
        innerRing.rotation.x -= dt * 0.18;
        coreMesh.rotation.y -= dt * 0.45;
        coreMesh.rotation.x += dt * 0.25;

        renderScene();
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    // Ensure camera looks at center and draw initial frame
    camera.lookAt(0, 0, 0);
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
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);

      knotGeo.dispose();
      outerRingGeo.dispose();
      innerRingGeo.dispose();
      coreGeo.dispose();
      strutGeo.dispose();
      plinthGeo.dispose();
      floorGeo.dispose();

      chromeMaterial.dispose();
      darkTitaniumMaterial.dispose();
      obsidianSatinMaterial.dispose();
      prismCoreMaterial.dispose();
      floorMat.dispose();
      envTarget.dispose();

      renderer?.dispose();
    };
  }, [shouldUseStatic]);

  return (
    <div
      data-testid="signature-sculpture-stage"
      data-render-mode={shouldUseStatic ? 'static-poster' : 'webgl-3d'}
      className={`relative overflow-hidden rounded-2xl border border-white/10 bg-[#08090D] ${
        compact ? 'h-[320px] sm:h-[380px]' : 'h-[360px] sm:h-[440px] lg:h-[540px]'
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

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-[#08090D]/90 via-[#08090D]/35 to-transparent px-5 py-4 text-xs text-[#777B89]">
        <span>Abstract Chrome &amp; Titanium Study</span>
        <span>{shouldUseStatic ? 'Static Studio Plate' : 'Interactive Pointer Field'}</span>
      </div>
    </div>
  );
}
