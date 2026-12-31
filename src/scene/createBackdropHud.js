import * as THREE from 'three';
import {
  createWorldMapPanelTexture,
  createOrbitPanelTexture,
  createPlanetaryScanTexture,
  createWaveformPanelTexture,
  createPolarRadarTexture,
} from './earthTextures.js';

/**
 * Builds the layered holographic telemetry display wall behind the robotic hand and Earth.
 */
export function createBackdropHud({
  primaryColor = '#46beff',
  accentColor = '#ff85b8',
} = {}) {
  const group = new THREE.Group();
  const geometries = [];
  const materials = [];
  const textures = [];

  const regGeo = (g) => {
    geometries.push(g);
    return g;
  };
  const regMat = (m) => {
    materials.push(m);
    return m;
  };
  const regTex = (t) => {
    textures.push(t);
    return t;
  };

  function addPanel(tex, w, h, x, y, z, opacity = 0.85, rotY = 0) {
    regTex(tex);
    const geo = regGeo(new THREE.PlaneGeometry(w, h));
    const mat = regMat(
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    group.add(mesh);
    return mesh;
  }

  const wallZ = -3.4;

  // Subtle dark slate backdrop plane for strong contrast against glowing holograms
  const wallGeo = regGeo(new THREE.PlaneGeometry(22, 14));
  const wallMat = regMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#041122'),
      transparent: true,
      opacity: 0.72,
    })
  );
  const wall = new THREE.Mesh(wallGeo, wallMat);
  wall.position.set(0, 0.2, wallZ - 0.35);
  group.add(wall);

  // Top-left world map panel
  addPanel(
    createWorldMapPanelTexture({
      primaryColor,
      accentColor,
      showArcs: false,
      showFrame: true,
    }),
    3.6,
    1.8,
    -3.75,
    2.45,
    wallZ,
    0.72,
    0.12
  );

  // Top-center global network map with arcs
  addPanel(
    createWorldMapPanelTexture({
      primaryColor: '#7be2ff',
      accentColor: '#ffffff',
      showArcs: true,
      showFrame: false,
    }),
    4.6,
    2.25,
    0.05,
    2.55,
    wallZ + 0.08,
    0.84,
    0
  );

  // Top-right ORBIT radar panel
  const orbitPanel = addPanel(
    createOrbitPanelTexture({
      primaryColor,
      accentColor: '#b4f3ff',
    }),
    2.25,
    2.25,
    3.65,
    2.38,
    wallZ,
    0.82,
    -0.12
  );

  // Mid-left PLANETARY SCAN panel
  addPanel(
    createPlanetaryScanTexture({
      primaryColor,
      accentColor: '#8aeaff',
    }),
    3.2,
    1.6,
    -3.45,
    0.58,
    wallZ + 0.14,
    0.82,
    0.14
  );

  // Mid-right regional heatmap world panel
  addPanel(
    createWorldMapPanelTexture({
      primaryColor,
      accentColor,
      heatmap: true,
      showFrame: true,
    }),
    3.1,
    1.55,
    3.55,
    0.45,
    wallZ + 0.12,
    0.78,
    -0.14
  );

  // Bottom-left waveform + spectrum bar panel
  addPanel(
    createWaveformPanelTexture({
      primaryColor,
      accentColor: '#98ebff',
    }),
    3.3,
    1.65,
    -3.25,
    -1.25,
    wallZ + 0.06,
    0.76,
    0.1
  );

  // Bottom-right polar radar panel
  addPanel(
    createPolarRadarTexture({
      primaryColor,
      accentColor: '#a6f0ff',
    }),
    2.0,
    2.0,
    3.35,
    -1.35,
    wallZ + 0.06,
    0.72,
    -0.1
  );

  // Faint vertical frame divider lines across backdrop
  const lineMat = regMat(
    new THREE.LineBasicMaterial({
      color: new THREE.Color(primaryColor),
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
    })
  );
  [-5.6, -1.9, 1.95, 5.4].forEach((x) => {
    const pts = [new THREE.Vector3(x, -3.5, wallZ - 0.1), new THREE.Vector3(x, 4.2, wallZ - 0.1)];
    const lGeo = regGeo(new THREE.BufferGeometry().setFromPoints(pts));
    group.add(new THREE.Line(lGeo, lineMat));
  });

  // Top & bottom subtle horizon rails
  [3.65, -2.55].forEach((y) => {
    const pts = [new THREE.Vector3(-6.2, y, wallZ - 0.05), new THREE.Vector3(6.2, y, wallZ - 0.05)];
    const lGeo = regGeo(new THREE.BufferGeometry().setFromPoints(pts));
    group.add(new THREE.Line(lGeo, lineMat));
  });

  return {
    group,
    update(elapsed, pulseEnergy = 0) {
      // Gentle living shimmer
      orbitPanel.material.opacity = 0.78 + Math.sin(elapsed * 1.6) * 0.08 + pulseEnergy * 0.2;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
