import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createGlowSpriteTexture } from './textures.js';
import { createHoloGlobe } from './createHoloGlobe.js';
import { createRobotHand } from './createRobotHand.js';
import { createBackdropHud } from './createBackdropHud.js';

export const HUD_THEMES = {
  cyberBlue: {
    label: 'Orbit Blue',
    primary: '#46c8ff',
    secondary: '#2684ff',
    accent: '#ff85b8',
    core: '#ffffff',
    coreGlow: '#48d1ff',
    bgFog: 0x020a18,
  },
  goldCyan: {
    label: 'Amber/Blue',
    primary: '#ffd147',
    secondary: '#32b6ff',
    accent: '#ff981a',
    core: '#ffffff',
    coreGlow: '#48c6ff',
    bgFog: 0x020712,
  },
  emerald: {
    label: 'Bio Scan',
    primary: '#45f5b8',
    secondary: '#1c9cff',
    accent: '#a6ff7a',
    core: '#ffffff',
    coreGlow: '#45f5b8',
    bgFog: 0x01100e,
  },
};

const DEFAULT_CAMERA_POS = new THREE.Vector3(0.0, 0.25, 7.6);
const DEFAULT_TARGET = new THREE.Vector3(0.0, 0.12, 0.0);

export function createHudScene(container, initialConfig = {}) {
  const state = {
    speed: initialConfig.speed ?? 1.0,
    bloomStrength: initialConfig.bloomStrength ?? 0.45,
    paused: initialConfig.paused ?? false,
    theme: initialConfig.theme ?? 'cyberBlue',
    pulseEnergy: 0,
  };

  let theme = HUD_THEMES[state.theme] ?? HUD_THEMES.cyberBlue;

  // Scene & Fog
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(theme.bgFog, 0.042);

  // Camera
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
  camera.position.copy(DEFAULT_CAMERA_POS);

  // Renderer
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  // Environment map so metallic titanium hand reflects rich studio & cyan light
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.65;

  // OrbitControls
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enablePan = true;
  controls.minDistance = 2.6;
  controls.maxDistance = 14;
  controls.maxPolarAngle = Math.PI * 0.72;
  controls.target.copy(DEFAULT_TARGET);
  controls.update();

  // Post-processing pipeline (subtle UnrealBloom for holographic glow)
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    state.bloomStrength,
    0.45,
    0.58
  );
  const outputPass = new OutputPass();
  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(outputPass);

  // Root group for subtle pointer parallax
  const hudRoot = new THREE.Group();
  scene.add(hudRoot);

  // Lighting setup crafted for sculpted titanium hand + glowing Earth
  const ambientLight = new THREE.AmbientLight('#8fb8dc', 0.48);
  scene.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight('#9be2ff', '#162436', 0.85);
  scene.add(hemiLight);

  // Warm overhead key light (subtle top specular rim like the reference image)
  const keyLight = new THREE.DirectionalLight('#fff2df', 1.8);
  keyLight.position.set(1.8, 5.2, 4.5);
  scene.add(keyLight);

  // Cool cyan rim light from left side
  const rimLeft = new THREE.DirectionalLight('#4cc8ff', 1.45);
  rimLeft.position.set(-4.8, 1.8, 2.2);
  scene.add(rimLeft);

  // Cool backlight separating hand & fingers from HUD panels
  const backRim = new THREE.DirectionalLight('#55d0ff', 1.1);
  backRim.position.set(0.5, 2.5, -3.5);
  scene.add(backRim);

  // Local point light nestled right inside the globe center to bounce cyan light onto the palm & fingers
  const globeBounceLight = new THREE.PointLight('#4fd4ff', 6.5, 6.5, 1.6);
  globeBounceLight.position.set(0, 0.55, 0.25);
  scene.add(globeBounceLight);

  const disposableTextures = [];
  const disposableGeometries = [];
  const disposableMaterials = [];

  let holoGlobe = null;
  let robotHand = null;
  let backdropHud = null;
  let pulseWaveMesh = null;
  let pulseWaveProgress = 2.0;
  let particles = null;

  function registerTex(tex) {
    disposableTextures.push(tex);
    return tex;
  }

  function registerGeo(geo) {
    disposableGeometries.push(geo);
    return geo;
  }

  function registerMat(mat) {
    disposableMaterials.push(mat);
    return mat;
  }

  function clearScene() {
    while (hudRoot.children.length > 0) {
      hudRoot.remove(hudRoot.children[0]);
    }
    if (holoGlobe) {
      holoGlobe.dispose();
      holoGlobe = null;
    }
    if (robotHand) {
      robotHand.dispose();
      robotHand = null;
    }
    if (backdropHud) {
      backdropHud.dispose();
      backdropHud = null;
    }
    pulseWaveMesh = null;
    particles = null;

    disposableTextures.splice(0).forEach((t) => t.dispose());
    disposableGeometries.splice(0).forEach((g) => g.dispose());
    disposableMaterials.splice(0).forEach((m) => m.dispose());
  }

  function buildScene() {
    clearScene();
    theme = HUD_THEMES[state.theme] ?? HUD_THEMES.cyberBlue;
    scene.fog.color.setHex(theme.bgFog);
    globeBounceLight.color.set(theme.coreGlow);
    rimLeft.color.set(theme.primary);

    const primaryColor = new THREE.Color(theme.primary);
    const secondaryColor = new THREE.Color(theme.secondary);
    const accentColor = new THREE.Color(theme.accent);

    // 1. Backdrop Holographic Telemetry HUD Wall
    backdropHud = createBackdropHud({
      primaryColor: theme.primary,
      accentColor: theme.accent,
    });
    hudRoot.add(backdropHud.group);

    // 2. Ambient floating holographic bokeh particles
    const glowTex = registerTex(
      createGlowSpriteTexture({
        size: 128,
        innerColor: theme.core,
        midColor: theme.coreGlow,
        outerColor: 'rgba(0, 40, 120, 0)',
      })
    );
    const particleCount = 180;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 6.5;
      positions[i * 3 + 2] = -2.8 + Math.random() * 5.2;

      const c = i % 5 === 0 ? accentColor : i % 2 === 0 ? primaryColor : secondaryColor;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const pGeo = registerGeo(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const pMat = registerMat(
      new THREE.PointsMaterial({
        size: 0.08,
        map: glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    particles = new THREE.Points(pGeo, pMat);
    hudRoot.add(particles);

    // 3. Sculpted Metallic Robotic Hand (unbranded)
    robotHand = createRobotHand({
      accentColor: theme.primary,
    });
    hudRoot.add(robotHand.group);

    // 4. Hero Holographic Earth Globe cradled above the palm
    holoGlobe = createHoloGlobe({
      radius: 1.18,
      atmosphereColor: theme.primary,
      shellColor: theme.coreGlow,
      accentColor: theme.accent,
    });
    hudRoot.add(holoGlobe.group);

    // 5. Interactive shockwave pulse ring expanding radially around the globe
    const pulseGeo = registerGeo(new THREE.TorusGeometry(1.18, 0.028, 16, 128));
    pulseGeo.rotateX(Math.PI / 2);
    const pulseMat = registerMat(
      new THREE.MeshBasicMaterial({
        color: primaryColor,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    pulseWaveMesh = new THREE.Mesh(pulseGeo, pulseMat);
    pulseWaveMesh.position.set(0, 0.55, 0);
    hudRoot.add(pulseWaveMesh);
  }

  buildScene();

  // Pointer tracking for subtle parallax & click-globe-to-pulse raycasting
  const pointer = new THREE.Vector2(0, 0);
  const pointerNDC = new THREE.Vector2(0, 0);
  const raycaster = new THREE.Raycaster();
  let pointerDownPos = { x: 0, y: 0 };

  function triggerPulse() {
    pulseWaveProgress = 0;
    state.pulseEnergy = 1.0;
  }

  const onPointerMove = (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    pointer.set(nx, ny);
    pointerNDC.set(nx, ny);
  };

  const onPointerDown = (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e) => {
    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (dist > 6 || !holoGlobe) return;

    const rect = renderer.domElement.getBoundingClientRect();
    pointerNDC.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObject(holoGlobe.hitMesh);
    if (hits.length > 0) {
      triggerPulse();
    }
  };

  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  const handleResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloomPass.resolution.set(w, h);
  };
  window.addEventListener('resize', handleResize);

  let rafId = 0;
  let elapsed = 0;
  let lastTime = performance.now();

  const animate = (now) => {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (!state.paused) {
      elapsed += dt * state.speed * (1 + state.pulseEnergy * 0.9);
    }

    state.pulseEnergy *= Math.pow(0.1, dt);
    if (state.pulseEnergy < 0.001) state.pulseEnergy = 0;

    // Gentle parallax tilt
    const targetRotY = pointer.x * 0.065;
    const targetRotX = -pointer.y * 0.04;
    hudRoot.rotation.y += (targetRotY - hudRoot.rotation.y) * 0.045;
    hudRoot.rotation.x += (targetRotX - hudRoot.rotation.x) * 0.045;

    if (holoGlobe) {
      holoGlobe.update(elapsed, dt * state.speed, state.pulseEnergy, state.paused);
    }
    if (robotHand) {
      robotHand.update(elapsed, state.pulseEnergy);
    }
    if (backdropHud) {
      backdropHud.update(elapsed, state.pulseEnergy);
    }

    globeBounceLight.intensity = 6.5 + Math.sin(elapsed * 1.8) * 0.6 + state.pulseEnergy * 4.0;

    // Expanding shockwave ring from globe center
    if (pulseWaveMesh && pulseWaveProgress < 1.0) {
      pulseWaveProgress += dt * 1.15;
      const p = Math.min(pulseWaveProgress, 1.0);
      const scale = 1.0 + p * 3.2;
      pulseWaveMesh.scale.set(scale, scale, scale);
      pulseWaveMesh.material.opacity = (1 - p) * (1 - p) * 0.85;
    } else if (pulseWaveMesh) {
      pulseWaveMesh.material.opacity = 0;
    }

    if (particles && !state.paused) {
      particles.rotation.y += dt * 0.015 * state.speed;
    }

    bloomPass.strength = state.bloomStrength + state.pulseEnergy * 0.28;

    controls.update();
    composer.render();
  };

  rafId = requestAnimationFrame(animate);

  return {
    updateConfig(next = {}) {
      if (next.speed !== undefined) state.speed = next.speed;
      if (next.bloomStrength !== undefined) state.bloomStrength = next.bloomStrength;
      if (next.paused !== undefined) state.paused = next.paused;
      if (next.theme !== undefined && next.theme !== state.theme) {
        state.theme = next.theme;
        buildScene();
      }
    },
    triggerPulse,
    resetCamera() {
      camera.position.copy(DEFAULT_CAMERA_POS);
      controls.target.copy(DEFAULT_TARGET);
      controls.update();
    },
      dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      clearScene();
      envTarget.dispose();
      pmremGenerator.dispose();
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
