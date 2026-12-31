import * as THREE from 'three';

/**
 * Simplified normalized [lon, lat] polygon approximations for major landmasses.
 * lon in [-180, 180], lat in [-90, 90].
 */
const CONTINENT_POLYGONS = [
  // North America
  [
    [-168, 65], [-162, 71], [-140, 70], [-125, 70], [-110, 68], [-94, 69],
    [-82, 64], [-78, 56], [-64, 59], [-55, 52], [-66, 44], [-70, 41],
    [-76, 35], [-81, 25], [-84, 30], [-92, 29], [-97, 26], [-95, 19],
    [-88, 21], [-83, 10], [-78, 8], [-82, 13], [-92, 15], [-105, 20],
    [-112, 29], [-117, 32], [-124, 41], [-125, 49], [-134, 57], [-147, 61],
    [-162, 56],
  ],
  // Greenland
  [
    [-52, 60], [-42, 60], [-20, 71], [-18, 81], [-45, 83], [-68, 78], [-58, 68],
  ],
  // South America
  [
    [-78, 9], [-66, 10], [-52, 4], [-35, -6], [-38, -14], [-42, -23],
    [-52, -33], [-64, -42], [-67, -55], [-73, -54], [-76, -44], [-72, -31],
    [-71, -18], [-81, -5], [-79, 2],
  ],
  // Europe
  [
    [-9, 37], [-9, 43], [-2, 48], [6, 53], [10, 58], [5, 61], [14, 69],
    [28, 71], [42, 66], [48, 56], [40, 47], [28, 41], [23, 37], [15, 38],
    [12, 44], [3, 43], [-4, 36],
  ],
  // UK & Ireland
  [
    [-6, 50], [2, 51], [1, 55], [-3, 59], [-7, 57], [-6, 52],
  ],
  // Africa
  [
    [-17, 15], [-13, 28], [-6, 35], [10, 37], [24, 32], [32, 31],
    [39, 21], [44, 12], [51, 11], [46, 2], [41, -10], [36, -24],
    [28, -33], [18, -34], [14, -22], [11, -6], [8, 4], [1, 5],
    [-8, 5], [-14, 9],
  ],
  // Madagascar
  [
    [44, -25], [47, -25], [50, -13], [46, -15], [44, -20],
  ],
  // Asia
  [
    [27, 41], [40, 47], [48, 56], [42, 66], [62, 69], [86, 73], [112, 74],
    [140, 72], [174, 67], [164, 58], [142, 53], [134, 43], [126, 37],
    [122, 31], [114, 22], [108, 12], [103, 2], [99, 10], [92, 22],
    [82, 16], [77, 8], [72, 20], [66, 25], [56, 26], [46, 29], [36, 31],
    [35, 36],
  ],
  // Japan
  [
    [130, 31], [136, 34], [141, 39], [145, 44], [141, 42], [135, 36],
  ],
  // Indonesia / SE Asia islands
  [
    [95, 5], [105, -6], [114, -8], [120, -2], [116, 4], [104, 1],
  ],
  // Australia
  [
    [114, -22], [124, -17], [136, -12], [144, -12], [153, -26],
    [149, -37], [138, -36], [125, -34], [115, -34],
  ],
  // New Zealand
  [
    [167, -46], [172, -41], [178, -37], [174, -36], [169, -43],
  ],
  // Antarctica
  [
    [-180, -72], [-120, -74], [-60, -68], [0, -71], [60, -69],
    [120, -67], [180, -72], [180, -90], [-180, -90],
  ],
];

function createSeededRandom(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function projectLonLat(lon, lat, width, height) {
  const x = ((lon + 180) / 360) * width;
  const y = ((90 - lat) / 180) * height;
  return [x, y];
}

function drawContinentPath(ctx, poly, width, height) {
  ctx.beginPath();
  poly.forEach(([lon, lat], idx) => {
    const [x, y] = projectLonLat(lon, lat, width, height);
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

/**
 * Generates realistic procedural Earth maps (albedo, bump, roughness, clouds).
 */
export function createEarthTextures() {
  const width = 2048;
  const height = 1024;
  const rand = createSeededRandom(1337);

  // --- Color (Albedo) Map ---
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const cctx = colorCanvas.getContext('2d');

  // Deep bathymetry ocean gradient
  const oceanGrad = cctx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0.0, '#10345c');
  oceanGrad.addColorStop(0.18, '#0b3d75');
  oceanGrad.addColorStop(0.5, '#072f66');
  oceanGrad.addColorStop(0.82, '#0b3b72');
  oceanGrad.addColorStop(1.0, '#14375e');
  cctx.fillStyle = oceanGrad;
  cctx.fillRect(0, 0, width, height);

  // Ocean currents / shallow shelf variation
  for (let i = 0; i < 420; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const rx = 28 + rand() * 140;
    const ry = 12 + rand() * 52;
    const g = cctx.createRadialGradient(x, y, 2, x, y, rx);
    g.addColorStop(0, rand() > 0.45 ? 'rgba(24, 128, 198, 0.14)' : 'rgba(5, 22, 54, 0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    cctx.fillStyle = g;
    cctx.beginPath();
    cctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    cctx.fill();
  }

  // Shallow cyan glow around continents
  cctx.save();
  cctx.shadowColor = '#28a8e8';
  cctx.shadowBlur = 24;
  cctx.fillStyle = '#1d6fa3';
  CONTINENT_POLYGONS.forEach((poly) => {
    drawContinentPath(cctx, poly, width, height);
    cctx.fill();
  });
  cctx.restore();

  // Land base clipped for biome shading
  cctx.save();
  cctx.beginPath();
  CONTINENT_POLYGONS.forEach((poly) => {
    poly.forEach(([lon, lat], idx) => {
      const [x, y] = projectLonLat(lon, lat, width, height);
      if (idx === 0) cctx.moveTo(x, y);
      else cctx.lineTo(x, y);
    });
    cctx.closePath();
  });
  cctx.clip();

  // Base temperate green
  const landGrad = cctx.createLinearGradient(0, 0, 0, height);
  landGrad.addColorStop(0.0, '#dceaf2');
  landGrad.addColorStop(0.11, '#cadbe6');
  landGrad.addColorStop(0.22, '#3d6346');
  landGrad.addColorStop(0.36, '#6e7e4f');
  landGrad.addColorStop(0.5, '#2b6136');
  landGrad.addColorStop(0.64, '#5a7340');
  landGrad.addColorStop(0.76, '#706b48');
  landGrad.addColorStop(0.86, '#cfdce6');
  landGrad.addColorStop(1.0, '#e8f3fa');
  cctx.fillStyle = landGrad;
  cctx.fillRect(0, 0, width, height);

  // Sahara, Arabia, Gobi, Australian Outback, SW US desert patches
  const deserts = [
    { lon: 10, lat: 23, rx: 190, ry: 85, col: '#cfb082' },
    { lon: 45, lat: 24, rx: 105, ry: 55, col: '#d4b88e' },
    { lon: 94, lat: 41, rx: 110, ry: 48, col: '#b89f76' },
    { lon: 133, lat: -25, rx: 95, ry: 50, col: '#c4986a' },
    { lon: -108, lat: 34, rx: 85, ry: 46, col: '#b6976c' },
  ];
  deserts.forEach((d) => {
    const [x, y] = projectLonLat(d.lon, d.lat, width, height);
    const g = cctx.createRadialGradient(x, y, 8, x, y, d.rx);
    g.addColorStop(0, d.col);
    g.addColorStop(0.65, 'rgba(196, 162, 114, 0.68)');
    g.addColorStop(1, 'rgba(196, 162, 114, 0)');
    cctx.fillStyle = g;
    cctx.beginPath();
    cctx.ellipse(x, y, d.rx, d.ry, 0, 0, Math.PI * 2);
    cctx.fill();
  });

  // Lush rainforest & vegetation variation patches
  const forests = [
    { lon: -62, lat: -8, rx: 120, ry: 85 },
    { lon: 22, lat: -2, rx: 85, ry: 72 },
    { lon: 105, lat: 6, rx: 80, ry: 60 },
    { lon: -92, lat: 46, rx: 110, ry: 52 },
    { lon: 65, lat: 57, rx: 190, ry: 58 },
  ];
  forests.forEach((f) => {
    const [x, y] = projectLonLat(f.lon, f.lat, width, height);
    const g = cctx.createRadialGradient(x, y, 6, x, y, f.rx);
    g.addColorStop(0, 'rgba(26, 78, 38, 0.85)');
    g.addColorStop(0.7, 'rgba(42, 96, 52, 0.4)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    cctx.fillStyle = g;
    cctx.beginPath();
    cctx.ellipse(x, y, f.rx, f.ry, 0, 0, Math.PI * 2);
    cctx.fill();
  });

  // Fine terrain mottling (mountains, ridges, plains)
  for (let i = 0; i < 1600; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const r = 3 + rand() * 24;
    const tone = rand();
    if (tone < 0.35) cctx.fillStyle = 'rgba(20, 56, 30, 0.16)';
    else if (tone < 0.7) cctx.fillStyle = 'rgba(196, 174, 130, 0.12)';
    else cctx.fillStyle = 'rgba(235, 244, 250, 0.14)';
    cctx.beginPath();
    cctx.arc(x, y, r, 0, Math.PI * 2);
    cctx.fill();
  }
  cctx.restore();

  // Subtle bright coastline rim
  cctx.save();
  cctx.strokeStyle = 'rgba(110, 212, 255, 0.35)';
  cctx.lineWidth = 2.5;
  CONTINENT_POLYGONS.forEach((poly) => {
    drawContinentPath(cctx, poly, width, height);
    cctx.stroke();
  });
  cctx.restore();

  // --- Bump Map ---
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 1024;
  bumpCanvas.height = 512;
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#181818';
  bctx.fillRect(0, 0, 1024, 512);
  bctx.fillStyle = '#808080';
  CONTINENT_POLYGONS.forEach((poly) => {
    drawContinentPath(bctx, poly, 1024, 512);
    bctx.fill();
  });
  for (let i = 0; i < 900; i++) {
    bctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)';
    bctx.beginPath();
    bctx.arc(rand() * 1024, rand() * 512, 1.5 + rand() * 6, 0, Math.PI * 2);
    bctx.fill();
  }

  // --- Roughness Map (ocean smoother than land) ---
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 1024;
  roughCanvas.height = 512;
  const rctx = roughCanvas.getContext('2d');
  rctx.fillStyle = '#525252'; // glossy ocean
  rctx.fillRect(0, 0, 1024, 512);
  rctx.fillStyle = '#d4d4d4'; // matte land
  CONTINENT_POLYGONS.forEach((poly) => {
    drawContinentPath(rctx, poly, 1024, 512);
    rctx.fill();
  });

  // --- Cloud Layer ---
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 1024;
  cloudCanvas.height = 512;
  const clctx = cloudCanvas.getContext('2d');
  clctx.clearRect(0, 0, 1024, 512);
  const cloudRand = createSeededRandom(8842);

  for (let i = 0; i < 160; i++) {
    const x = cloudRand() * 1024;
    const y = 30 + cloudRand() * 452;
    const rx = 20 + cloudRand() * 96;
    const ry = 6 + cloudRand() * 26;
    const g = clctx.createRadialGradient(x, y, 2, x, y, rx);
    g.addColorStop(0, `rgba(235, 248, 255, ${0.22 + cloudRand() * 0.34})`);
    g.addColorStop(0.55, `rgba(205, 232, 255, ${0.1 + cloudRand() * 0.14})`);
    g.addColorStop(1, 'rgba(205, 232, 255, 0)');
    clctx.fillStyle = g;
    clctx.beginPath();
    clctx.ellipse(x, y, rx, ry, (cloudRand() - 0.5) * 0.45, 0, Math.PI * 2);
    clctx.fill();
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const cloudMap = new THREE.CanvasTexture(cloudCanvas);
  cloudMap.colorSpace = THREE.SRGBColorSpace;

  return { colorMap, bumpMap, roughnessMap, cloudMap };
}

/**
 * Generates a holographic world-map telemetry panel texture (supports optional
 * network connection arcs or regional pink/cyan heatmap overlay).
 */
export function createWorldMapPanelTexture({
  width = 1024,
  height = 512,
  primaryColor = '#46beff',
  accentColor = '#ff7eb6',
  showArcs = false,
  heatmap = false,
  showFrame = true,
  title = '',
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);

  // Subtle dark translucent backing
  if (showFrame) {
    ctx.fillStyle = 'rgba(6, 20, 44, 0.28)';
    ctx.fillRect(10, 10, width - 20, height - 20);
  }

  // Subtle lat/lon grid
  ctx.save();
  ctx.strokeStyle = primaryColor;
  ctx.globalAlpha = 0.16;
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 8; i++) {
    const x = (i / 8) * width;
    ctx.beginPath();
    ctx.moveTo(x, 16);
    ctx.lineTo(x, height - 16);
    ctx.stroke();
  }
  for (let j = 1; j < 4; j++) {
    const y = (j / 4) * height;
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(width - 16, y);
    ctx.stroke();
  }
  ctx.restore();

  // Draw glowing world continents
  ctx.save();
  ctx.fillStyle = primaryColor;
  ctx.globalAlpha = 0.56;
  ctx.shadowColor = primaryColor;
  ctx.shadowBlur = 12;
  CONTINENT_POLYGONS.forEach((poly) => {
    drawContinentPath(ctx, poly, width, height);
    ctx.fill();
  });
  ctx.restore();

  // Optional pink/coral heatmap regions (matching right-side panel in reference)
  if (heatmap) {
    const regions = [
      { lon: -102, lat: 40, r: 95 },
      { lon: -58, lat: -15, r: 70 },
      { lon: 18, lat: 48, r: 75 },
      { lon: 88, lat: 28, r: 90 },
      { lon: 132, lat: -24, r: 65 },
    ];
    regions.forEach((reg) => {
      const [x, y] = projectLonLat(reg.lon, reg.lat, width, height);
      const g = ctx.createRadialGradient(x, y, 4, x, y, reg.r);
      g.addColorStop(0, 'rgba(255, 130, 185, 0.72)');
      g.addColorStop(0.55, 'rgba(255, 110, 170, 0.28)');
      g.addColorStop(1, 'rgba(255, 110, 170, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, reg.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Optional global network arcs (matching top-center panel in reference)
  if (showArcs) {
    const hubs = [
      [-118, 34], [-74, 41], [-46, -23], [0, 51], [18, 49],
      [37, 55], [55, 25], [77, 28], [104, 1], [116, 40],
      [139, 36], [151, -33], [18, -33],
    ];
    const links = [
      [0, 1], [1, 3], [1, 2], [3, 4], [3, 12], [4, 5], [4, 6],
      [5, 7], [6, 7], [7, 8], [7, 9], [8, 10], [8, 11], [9, 10],
      [0, 10], [2, 12], [1, 4], [6, 8],
    ];

    ctx.save();
    ctx.strokeStyle = '#c8f2ff';
    ctx.shadowColor = primaryColor;
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2.2;
    links.forEach(([a, b], i) => {
      const [x1, y1] = projectLonLat(hubs[a][0], hubs[a][1], width, height);
      const [x2, y2] = projectLonLat(hubs[b][0], hubs[b][1], width, height);
      const cx = (x1 + x2) / 2;
      const cy = Math.min(y1, y2) - 42 - (i % 3) * 28;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();
    });

    hubs.forEach(([lon, lat]) => {
      const [x, y] = projectLonLat(lon, lat, width, height);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
  }

  // Border frame & optional label
  if (showFrame) {
    ctx.save();
    ctx.strokeStyle = primaryColor;
    ctx.globalAlpha = 0.68;
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, width - 20, height - 20);
    ctx.restore();
  }

  if (title) {
    ctx.save();
    ctx.font = '600 24px "Consolas", "Courier New", monospace';
    ctx.fillStyle = '#d8f4ff';
    ctx.shadowColor = primaryColor;
    ctx.shadowBlur = 8;
    ctx.fillText(title, 28, 44);
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Generates the circular "ORBIT" reticle radar HUD panel.
 */
export function createOrbitPanelTexture({
  size = 512,
  primaryColor = '#46beff',
  accentColor = '#9ee9ff',
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(6, 20, 44, 0.28)';
  ctx.fillRect(10, 10, size - 20, size - 20);
  ctx.strokeStyle = primaryColor;
  ctx.globalAlpha = 0.68;
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, size - 20, size - 20);

  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.font = '600 22px "Consolas", "Courier New", monospace';
  ctx.fillStyle = '#d8f4ff';
  ctx.fillText('ORBIT', 28, 44);
  ctx.restore();

  const cx = size / 2;
  const cy = size / 2 + 12;

  const radii = [165, 134, 102, 72, 42];
  radii.forEach((r, idx) => {
    ctx.save();
    ctx.strokeStyle = idx % 2 === 0 ? primaryColor : accentColor;
    ctx.globalAlpha = idx === 0 ? 0.55 : 0.78;
    ctx.lineWidth = idx === 1 ? 8 : idx === 3 ? 6 : 2.5;
    if (idx === 1) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, -0.4, 2.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 3.0, 4.9);
      ctx.stroke();
    } else if (idx === 3) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0.5, 4.2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  });

  // Radial crosshair ticks
  ctx.save();
  ctx.strokeStyle = primaryColor;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const inner = i % 3 === 0 ? 148 : 158;
    const outer = 172;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
    ctx.stroke();
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates the mid-left "PLANETARY SCAN" panel texture.
 */
export function createPlanetaryScanTexture({
  width = 768,
  height = 384,
  primaryColor = '#46beff',
  accentColor = '#8ce8ff',
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = 'rgba(6, 20, 44, 0.25)';
  ctx.fillRect(8, 8, width - 16, height - 16);
  ctx.strokeStyle = primaryColor;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  ctx.globalAlpha = 0.92;
  ctx.font = '600 22px "Consolas", "Courier New", monospace';
  ctx.fillStyle = '#d8f4ff';
  ctx.fillText('PLANETARY SCAN', 26, 44);

  // Mini circular reticle globe on left
  const gx = 152;
  const gy = 208;
  const gr = 92;
  ctx.save();
  ctx.strokeStyle = primaryColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(gx, gy, gr + 16, 0.3, Math.PI * 1.9);
  ctx.stroke();
  const gg = ctx.createRadialGradient(gx - 22, gy - 22, 10, gx, gy, gr);
  gg.addColorStop(0, '#5fd4ff');
  gg.addColorStop(0.55, '#1969a8');
  gg.addColorStop(1, '#082046');
  ctx.fillStyle = gg;
  ctx.beginPath();
  ctx.arc(gx, gy, gr, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Telemetry gauges on right
  const metrics = [
    { label: 'ATMOSPHERE', value: '98.4%', fill: 0.92 },
    { label: 'THERMAL FLUX', value: '14.8°C', fill: 0.68 },
    { label: 'ORBIT SYNC', value: 'LOCKED', fill: 0.84 },
    { label: 'SIGNAL SNR', value: '42.6 dB', fill: 0.78 },
  ];
  metrics.forEach((m, idx) => {
    const y = 104 + idx * 64;
    ctx.fillStyle = '#9fe2ff';
    ctx.font = '500 18px "Consolas", "Courier New", monospace';
    ctx.fillText(m.label, 304, y);
    ctx.fillStyle = '#e8faff';
    ctx.fillText(m.value, 610, y);

    ctx.fillStyle = 'rgba(70, 190, 255, 0.2)';
    ctx.fillRect(304, y + 12, 412, 12);
    ctx.fillStyle = idx % 2 === 0 ? primaryColor : accentColor;
    ctx.fillRect(304, y + 12, 412 * m.fill, 12);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates bottom-left sine waveform + vertical spectrum bars panel texture.
 */
export function createWaveformPanelTexture({
  width = 768,
  height = 384,
  primaryColor = '#46beff',
  accentColor = '#a8f0ff',
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = 'rgba(6, 20, 44, 0.22)';
  ctx.fillRect(8, 8, width - 16, height - 16);
  ctx.strokeStyle = primaryColor;
  ctx.globalAlpha = 0.52;
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  // Subtle grid
  ctx.globalAlpha = 0.14;
  for (let i = 1; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo((i / 12) * width, 24);
    ctx.lineTo((i / 12) * width, height - 110);
    ctx.stroke();
  }

  // Dual intersecting sine waves
  for (let w = 0; w < 2; w++) {
    ctx.save();
    ctx.globalAlpha = w === 0 ? 0.9 : 0.55;
    ctx.strokeStyle = w === 0 ? accentColor : primaryColor;
    ctx.lineWidth = w === 0 ? 3.5 : 2.5;
    ctx.shadowColor = primaryColor;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    for (let x = 24; x <= width - 24; x += 6) {
      const t = (x - 24) / (width - 48);
      const y = 135 + Math.sin(t * Math.PI * (w === 0 ? 4 : 3.2) + w * 1.6) * (w === 0 ? 52 : 42);
      if (x === 24) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Bottom vertical spectrum bars
  const rand = createSeededRandom(551);
  const barCount = 46;
  const barW = (width - 64) / barCount;
  ctx.save();
  for (let i = 0; i < barCount; i++) {
    const h = 18 + rand() * 78;
    ctx.fillStyle = i % 5 === 0 ? accentColor : primaryColor;
    ctx.globalAlpha = 0.65 + rand() * 0.3;
    ctx.fillRect(32 + i * barW, height - 24 - h, barW * 0.58, h);
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates bottom-right polar polygon radar panel texture.
 */
export function createPolarRadarTexture({
  size = 512,
  primaryColor = '#46beff',
  accentColor = '#b0f2ff',
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(6, 20, 44, 0.22)';
  ctx.fillRect(10, 10, size - 20, size - 20);
  ctx.strokeStyle = primaryColor;
  ctx.globalAlpha = 0.52;
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, size - 20, size - 20);

  const cx = size / 2;
  const cy = size / 2;

  [175, 130, 86, 44].forEach((r) => {
    ctx.save();
    ctx.strokeStyle = primaryColor;
    ctx.globalAlpha = 0.36;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  // Spokes
  ctx.save();
  ctx.strokeStyle = primaryColor;
  ctx.globalAlpha = 0.25;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 180, cy + Math.sin(a) * 180);
    ctx.stroke();
  }
  ctx.restore();

  // Translucent polygon radar footprint
  const pts = [0.78, 0.62, 0.85, 0.58, 0.72, 0.88, 0.66, 0.74];
  ctx.save();
  ctx.beginPath();
  pts.forEach((p, idx) => {
    const a = (idx / pts.length) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(a) * 170 * p;
    const y = cy + Math.sin(a) * 170 * p;
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(70, 190, 255, 0.24)';
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.9;
  ctx.stroke();
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
