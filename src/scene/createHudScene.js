import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  createGlowSpriteTexture,
  createCircuitPlaneTexture,
} from './textures.js';
import { createHoloBook } from './createHoloBook.js';

export const HUD_THEMES = {
  goldCyan: {
    label: 'Amber/Blue',
    primary: '#ffd147',
    secondary: '#32b6ff',
    accent: '#ff981a',
    core: '#ffffff',
    coreGlow: '#48c6ff',
    bgFog: 0x020712,
  },
  cyberIce: {
    label: 'Cyber Ice',
    primary: '#66ecff',
    secondary: '#2678ff',
    accent: '#b8f7ff',
    core: '#ffffff',
    coreGlow: '#48c6ff',
    bgFog: 0x010918,
  },
  crimson: {
    label: 'Solar',
    primary: '#ffbe4a',
    secondary: '#ff4f33',
    accent: '#ff7d1a',
    core: '#fff7e0',
    coreGlow: '#ff9340',
    bgFog: 0x100406,
  },
};

const DEFAULT_CAMERA_POS = new THREE.Vector3(-3.8, 2.35, 4.9);
const DEFAULT_TARGET = new THREE.Vector3(0.0, 0.25, 0.0);

export function createHudScene(container, initialConfig = {}) {
  const state = {
    speed: initialConfig.speed ?? 1.0,
    bloomStrength: initialConfig.bloomStrength ?? 0.55,
    paused: initialConfig.paused ?? false,
    theme: initialConfig.theme ?? 'goldCyan',
    pulseEnergy: 0,
  };

  let theme = HUD_THEMES[state.theme] ?? HUD_THEMES.goldCyan;

  // Scene & Fog
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(theme.bgFog, 0.055);

  // Camera
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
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
  renderer.toneMappingExposure = 0.96;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  // OrbitControls
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enablePan = true;
  controls.minDistance = 2.2;
  controls.maxDistance = 16;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.target.copy(DEFAULT_TARGET);
  controls.update();

  // Post-processing pipeline (UnrealBloom for authentic holographic glow)
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    state.bloomStrength,
    0.42,
    0.42
  );
  const outputPass = new OutputPass();
  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(outputPass);

  // Root group for subtle pointer parallax
  const hudRoot = new THREE.Group();
  scene.add(hudRoot);

  const disposableTextures = [];
  const disposableGeometries = [];
  const disposableMaterials = [];

  let holoBook = null;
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
    if (holoBook) {
      holoBook.dispose();
      holoBook = null;
    }
    pulseWaveMesh = null;
    particles = null;

    disposableTextures.splice(0).forEach((t) => t.dispose());
    disposableGeometries.splice(0).forEach((g) => g.dispose());
    disposableMaterials.splice(0).forEach((m) => m.dispose());
  }

  function buildBookScene() {
    clearScene();
    theme = HUD_THEMES[state.theme] ?? HUD_THEMES.goldCyan;
    scene.fog.color.setHex(theme.bgFog);

    const primaryColor = new THREE.Color(theme.primary);
    const secondaryColor = new THREE.Color(theme.secondary);
    const accentColor = new THREE.Color(theme.accent);

    // 1. Dark metallic circuit floor plane beneath the hovering book
    const circuitTex = registerTex(
      createCircuitPlaneTexture({
        size: 1024,
        lineColor: theme.accent,
        secondaryColor: theme.secondary,
        seed: 5,
      })
    );
    const floorGeo = registerGeo(new THREE.PlaneGeometry(24, 24));
    const floorMat = registerMat(
      new THREE.MeshBasicMaterial({
        map: circuitTex,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -1.05, 0);
    hudRoot.add(floor);

    // 2. Ambient glowing dust / bokeh particles
    const glowTex = registerTex(
      createGlowSpriteTexture({
        size: 256,
        innerColor: theme.core,
        midColor: theme.coreGlow,
        outerColor: 'rgba(0, 40, 120, 0)',
      })
    );
    const particleCount = 240;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const r = 1.4 + Math.random() * 7.5;
      const theta = Math.random() * Math.PI * 2;
      const y = -0.8 + Math.random() * 5.8;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * r;

      const c = i % 3 === 0 ? accentColor : secondaryColor;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const pGeo = registerGeo(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const pMat = registerMat(
      new THREE.PointsMaterial({
        size: 0.11,
        map: glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    particles = new THREE.Points(pGeo, pMat);
    hudRoot.add(particles);

    // 3. Hero 3D Holographic Book (solo centerpiece)
    holoBook = createHoloBook({
      beamColor: theme.coreGlow,
      warmColor: theme.accent,
      accentColor: theme.primary,
    });
    hudRoot.add(holoBook.group);

    // 4. Interactive shockwave pulse ring expanding from the book base
    const pulseGeo = registerGeo(new THREE.TorusGeometry(1.0, 0.032, 16, 128));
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
    pulseWaveMesh.position.set(0, -0.35, 0);
    hudRoot.add(pulseWaveMesh);
  }

  buildBookScene();

  // Pointer tracking for subtle parallax & click-to-pulse raycasting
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
    if (dist > 6 || !holoBook) return;

    const rect = renderer.domElement.getBoundingClientRect();
    pointerNDC.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObject(holoBook.hitMesh);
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
      elapsed += dt * state.speed * (1 + state.pulseEnergy * 1.2);
    }

    state.pulseEnergy *= Math.pow(0.08, dt);
    if (state.pulseEnergy < 0.001) state.pulseEnergy = 0;

    // Gentle parallax tilt
    const targetRotY = pointer.x * 0.08;
    const targetRotX = -pointer.y * 0.05;
    hudRoot.rotation.y += (targetRotY - hudRoot.rotation.y) * 0.04;
    hudRoot.rotation.x += (targetRotX - hudRoot.rotation.x) * 0.04;

    if (holoBook) {
      holoBook.update(elapsed, dt, state.pulseEnergy, state.paused);
    }

    // Expanding pulse shockwave along the horizontal plane
    if (pulseWaveMesh && pulseWaveProgress < 1.0) {
      pulseWaveProgress += dt * 1.1;
      const p = Math.min(pulseWaveProgress, 1.0);
      const scale = 1.0 + p * 4.5;
      pulseWaveMesh.scale.set(scale, scale, scale);
      pulseWaveMesh.position.y = -0.35 + p * 1.6;
      pulseWaveMesh.material.opacity = (1 - p) * (1 - p) * 0.9;
    } else if (pulseWaveMesh) {
      pulseWaveMesh.material.opacity = 0;
    }

    if (particles && !state.paused) {
      particles.rotation.y += dt * 0.03 * state.speed;
    }

    bloomPass.strength = state.bloomStrength + state.pulseEnergy * 0.3;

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
        buildBookScene();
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
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
