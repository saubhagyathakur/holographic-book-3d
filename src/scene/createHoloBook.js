import * as THREE from 'three';
import { createGlowSpriteTexture } from './textures.js';

/**
 * Generates a high-detail cybernetic book cover texture with dark metallic paneling,
 * glowing central geometric circuit sigil, branching data traces, and warm amber LED nodes.
 */
function createBookCoverTexture({
  size = 1024,
  beamColor = '#48c6ff',
  warmColor = '#ff8c24',
  seed = 11,
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  let s = seed * 4999 + 131;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  // Dark gunmetal / obsidian base plate
  const bg = ctx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#070f1a');
  bg.addColorStop(0.5, '#0b1624');
  bg.addColorStop(1, '#060c14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Subtle recessed metallic armor grid panels
  ctx.save();
  ctx.strokeStyle = '#1b2d42';
  ctx.lineWidth = 3;
  const step = 64;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  // Darker micro bevel plates
  for (let p = 0; p < 46; p++) {
    const px = Math.floor(rand() * 14) * step + 6;
    const py = Math.floor(rand() * 14) * step + 6;
    const pw = (1 + Math.floor(rand() * 2)) * step - 12;
    const ph = (1 + Math.floor(rand() * 2)) * step - 12;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(18, 34, 52, 0.55)' : 'rgba(5, 11, 20, 0.65)';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = 'rgba(72, 160, 220, 0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px, py, pw, ph);
  }
  ctx.restore();

  const cx = size * 0.5;
  const cy = size * 0.5;

  // Radial cyan energy glow pooling beneath the central sigil
  const sigilGlow = ctx.createRadialGradient(cx, cy, 10, cx, cy, size * 0.34);
  sigilGlow.addColorStop(0, 'rgba(110, 232, 255, 0.55)');
  sigilGlow.addColorStop(0.35, 'rgba(40, 175, 255, 0.25)');
  sigilGlow.addColorStop(1, 'rgba(10, 40, 80, 0)');
  ctx.fillStyle = sigilGlow;
  ctx.fillRect(0, 0, size, size);

  // Branching cybernetic circuit traces from center out to cover edges
  ctx.save();
  ctx.lineWidth = 3;
  ctx.shadowColor = beamColor;
  ctx.shadowBlur = 12;
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2 + (rand() - 0.5) * 0.1;
    let x = cx + Math.cos(angle) * (size * 0.12);
    let y = cy + Math.sin(angle) * (size * 0.12);
    const isWarm = i % 6 === 0;
    ctx.strokeStyle = isWarm ? warmColor : beamColor;
    ctx.shadowColor = isWarm ? warmColor : beamColor;
    ctx.globalAlpha = isWarm ? 0.72 : 0.62;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const segs = 3 + Math.floor(rand() * 3);
    for (let k = 0; k < segs; k++) {
      const dist = 34 + rand() * 72;
      const snapAngle = Math.round((angle + (rand() - 0.5) * 0.9) / (Math.PI / 4)) * (Math.PI / 4);
      x += Math.cos(snapAngle) * dist;
      y += Math.sin(snapAngle) * dist;
      ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Terminal glowing node
    ctx.fillStyle = isWarm ? '#ffd280' : '#c8f5ff';
    ctx.beginPath();
    ctx.arc(x, y, isWarm ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Outer perimeter cyber frame & spine accent
  ctx.save();
  ctx.strokeStyle = beamColor;
  ctx.shadowColor = beamColor;
  ctx.shadowBlur = 14;
  ctx.lineWidth = 5;
  ctx.globalAlpha = 0.6;
  ctx.strokeRect(36, 36, size - 72, size - 72);
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.4;
  ctx.strokeRect(54, 54, size - 108, size - 108);
  ctx.restore();

  // Central holographic geometric sigil (matches the glowing blue matrix on top)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#9ff0ff';
  ctx.shadowColor = beamColor;
  ctx.shadowBlur = 22;

  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.175, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.setLineDash([18, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.215, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Nested rotated squares inside the sigil
  for (let r = 0; r < 2; r++) {
    ctx.save();
    ctx.rotate((r * Math.PI) / 4);
    ctx.lineWidth = 4;
    const half = size * 0.125;
    ctx.strokeRect(-half, -half, half * 2, half * 2);
    ctx.restore();
  }

  // Inner bright matrix crosshairs & core diamond
  ctx.lineWidth = 3;
  ctx.fillStyle = 'rgba(180, 248, 255, 0.4)';
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * size * 0.05, Math.sin(a) * size * 0.05);
    ctx.lineTo(Math.cos(a) * size * 0.19, Math.sin(a) * size * 0.19);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Scattered warm orange/amber micro LED indicator dots like in the reference image
  ctx.save();
  for (let i = 0; i < 42; i++) {
    const x = 44 + rand() * (size - 88);
    const y = 44 + rand() * (size - 88);
    ctx.fillStyle = i % 3 === 0 ? '#ff6a1a' : '#ffbe4a';
    ctx.shadowColor = warmColor;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(x, y, 2.5 + rand() * 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Generates glowing layered book pages texture with intense warm amber-orange inner glow.
 */
function createPageEdgeTexture({
  width = 512,
  height = 256,
  warmColor = '#ff9824',
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Bright warm core gradient toward the left/spine edge & bottom edge
  const grad = ctx.createLinearGradient(0, 0, width, 0);
  grad.addColorStop(0.0, '#fff7dc');
  grad.addColorStop(0.18, '#ffbf52');
  grad.addColorStop(0.55, '#c77428');
  grad.addColorStop(1.0, '#6e3a18');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle vertical glow wash from bottom/top covers
  const vGrad = ctx.createLinearGradient(0, 0, 0, height);
  vGrad.addColorStop(0.0, 'rgba(255, 220, 140, 0.72)');
  vGrad.addColorStop(0.2, 'rgba(255, 160, 50, 0.12)');
  vGrad.addColorStop(0.8, 'rgba(255, 160, 50, 0.1)');
  vGrad.addColorStop(1.0, 'rgba(255, 210, 120, 0.85)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, width, height);

  // Fine horizontal page striations
  for (let y = 0; y < height; y += 3) {
    const alpha = 0.2 + ((y * 17) % 10) * 0.045;
    ctx.fillStyle = y % 6 === 0 ? `rgba(255, 245, 215, ${alpha})` : `rgba(42, 18, 6, ${alpha * 0.9})`;
    ctx.fillRect(0, y, width, 1.5);
  }

  // Intense glowing seam on the inner left edge
  const seam = ctx.createRadialGradient(24, height * 0.55, 4, 24, height * 0.55, width * 0.42);
  seam.addColorStop(0, '#ffffff');
  seam.addColorStop(0.22, warmColor);
  seam.addColorStop(1, 'rgba(255, 120, 20, 0)');
  ctx.fillStyle = seam;
  ctx.fillRect(0, 0, width, height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Generates vertical rising holographic light-beam streak texture.
 */
function createBeamStreakTexture({
  width = 256,
  height = 512,
  beamColor = '#48d1ff',
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);

  // Soft vertical base glow tapering upward
  const baseGrad = ctx.createLinearGradient(0, height, 0, 0);
  baseGrad.addColorStop(0.0, 'rgba(130, 238, 255, 0.72)');
  baseGrad.addColorStop(0.32, 'rgba(52, 190, 255, 0.32)');
  baseGrad.addColorStop(0.75, 'rgba(40, 140, 255, 0.08)');
  baseGrad.addColorStop(1.0, 'rgba(20, 80, 200, 0)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  // Vertical crisp light rays
  for (let i = 0; i < 28; i++) {
    const x = (i / 28) * width + Math.sin(i * 3.1) * 6;
    const h = height * (0.35 + ((i * 29) % 10) * 0.065);
    const rayGrad = ctx.createLinearGradient(x, height, x, height - h);
    rayGrad.addColorStop(0, '#c8f6ff');
    rayGrad.addColorStop(0.45, beamColor);
    rayGrad.addColorStop(1, 'rgba(40, 160, 255, 0)');
    ctx.strokeStyle = rayGrad;
    ctx.lineWidth = 1.5 + (i % 3) * 1.4;
    ctx.globalAlpha = 0.28 + (i % 4) * 0.14;
    ctx.beginPath();
    ctx.moveTo(x, height);
    ctx.lineTo(x, height - h);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Builds the futuristic glowing cybernetic book for the EC-2315 3D Holographic HUD scene.
 * Features dark armored covers with cyan circuit sigil, ribbed spine, glowing warm amber pages,
 * rising volumetric cyan projection beam, floating sigil ring, and ascending data sparks.
 *
 * Returns { group, update(elapsed, dt, pulseEnergy), dispose() }.
 */
export function createHoloBook({
  beamColor = '#42c8ff',
  warmColor = '#ff9224',
  accentColor = '#ffd147',
} = {}) {
  const root = new THREE.Group();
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

  // Core dimensions (landscape heavy tome)
  const bookW = 2.05; // X (spine on -X, fore-edge on +X)
  const bookD = 2.65; // Z
  const coverH = 0.085;
  const pageH = 0.44;
  const totalH = pageH + coverH * 2;

  // Procedural textures
  const coverTex = regTex(createBookCoverTexture({ beamColor, warmColor }));
  const pageTex = regTex(createPageEdgeTexture({ warmColor }));
  const beamTex = regTex(createBeamStreakTexture({ beamColor }));
  const glowTex = regTex(
    createGlowSpriteTexture({
      size: 256,
      innerColor: '#ffffff',
      midColor: beamColor,
      outerColor: 'rgba(0, 40, 120, 0)',
    })
  );
  const warmGlowTex = regTex(
    createGlowSpriteTexture({
      size: 256,
      innerColor: '#fff6d6',
      midColor: warmColor,
      outerColor: 'rgba(120, 30, 0, 0)',
    })
  );

  // Materials
  const metalEdgeMat = regMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#0c1b2c'),
    })
  );
  const coverTopMat = regMat(
    new THREE.MeshBasicMaterial({
      map: coverTex,
    })
  );
  const wireTrimMat = regMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(beamColor),
      wireframe: true,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const railCyanMat = regMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(beamColor),
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const railWarmMat = regMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(warmColor),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const pageMat = regMat(
    new THREE.MeshBasicMaterial({
      map: pageTex,
    })
  );

  // Floating inner pivot so the book hovers & gently breathes
  const bookBody = new THREE.Group();
  root.add(bookBody);

  // 1. Top & Bottom Metallic Armor Covers
  const coverGeo = regGeo(new THREE.BoxGeometry(bookW, coverH, bookD));
  const coverMaterials = [
    metalEdgeMat,
    metalEdgeMat,
    coverTopMat,
    metalEdgeMat,
    metalEdgeMat,
    metalEdgeMat,
  ];
  const topCover = new THREE.Mesh(coverGeo, coverMaterials);
  topCover.position.y = pageH / 2 + coverH / 2;
  bookBody.add(topCover);

  // Subtle holographic wireframe skin over top cover
  const topWire = new THREE.Mesh(coverGeo, wireTrimMat);
  topWire.position.copy(topCover.position);
  topWire.scale.set(1.008, 1.06, 1.008);
  bookBody.add(topWire);

  const bottomCover = new THREE.Mesh(coverGeo, metalEdgeMat);
  bottomCover.position.y = -(pageH / 2 + coverH / 2);
  bookBody.add(bottomCover);

  // 2. Curved / Ribbed Cybernetic Spine on -X edge
  const spineGeo = regGeo(
    new THREE.CylinderGeometry(totalH * 0.5, totalH * 0.5, bookD * 0.995, 24, 1, false, Math.PI, Math.PI)
  );
  spineGeo.rotateX(Math.PI / 2);
  const spineMesh = new THREE.Mesh(spineGeo, metalEdgeMat);
  spineMesh.position.set(-bookW / 2 + 0.02, 0, 0);
  bookBody.add(spineMesh);

  // Glowing spine ribs along Z
  const ribGeo = regGeo(new THREE.TorusGeometry(totalH * 0.525, 0.012, 8, 24, Math.PI));
  ribGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const z = -bookD * 0.42 + (i / 5) * bookD * 0.84;
    const rib = new THREE.Mesh(ribGeo, i % 2 === 0 ? railCyanMat : railWarmMat);
    rib.position.set(-bookW / 2 + 0.02, 0, z);
    bookBody.add(rib);
  }

  // 3. Glowing Warm Amber Pages Block
  const pageGeo = regGeo(new THREE.BoxGeometry(bookW - 0.14, pageH - 0.004, bookD - 0.14));
  const pagesMesh = new THREE.Mesh(pageGeo, pageMat);
  pagesMesh.position.set(0.03, 0, 0);
  bookBody.add(pagesMesh);

  // Warm orange edge glow sprites along the open page edges
  const warmSpriteMat = regMat(
    new THREE.SpriteMaterial({
      map: warmGlowTex,
      color: new THREE.Color(warmColor),
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const frontEdgeGlow = new THREE.Sprite(warmSpriteMat);
  frontEdgeGlow.position.set(bookW * 0.06, -0.02, bookD * 0.52);
  frontEdgeGlow.scale.set(2.4, 0.95, 1);
  bookBody.add(frontEdgeGlow);

  const sideEdgeGlow = new THREE.Sprite(warmSpriteMat);
  sideEdgeGlow.position.set(bookW * 0.52, -0.02, 0.1);
  sideEdgeGlow.scale.set(2.2, 0.9, 1);
  bookBody.add(sideEdgeGlow);

  // Intense bright crease hotspot at front-left spine corner (matching the photo)
  const cornerHotspotMat = regMat(
    new THREE.SpriteMaterial({
      map: warmGlowTex,
      color: new THREE.Color('#ffd078'),
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const cornerHotspot = new THREE.Sprite(cornerHotspotMat);
  cornerHotspot.position.set(-bookW * 0.44, -0.06, bookD * 0.48);
  cornerHotspot.scale.set(1.15, 0.85, 1);
  bookBody.add(cornerHotspot);

  // 4. Glowing Cyan Trim Rails on Top Cover Edges
  const railSideGeo = regGeo(new THREE.BoxGeometry(0.028, 0.02, bookD * 0.94));
  const railFrontGeo = regGeo(new THREE.BoxGeometry(bookW * 0.92, 0.02, 0.028));
  const ry = pageH / 2 + coverH + 0.008;

  const railR = new THREE.Mesh(railSideGeo, railCyanMat);
  railR.position.set(bookW / 2 - 0.05, ry, 0);
  const railL = new THREE.Mesh(railSideGeo, railCyanMat);
  railL.position.set(-bookW / 2 + 0.06, ry, 0);
  const railF = new THREE.Mesh(railFrontGeo, railCyanMat);
  railF.position.set(0, ry, bookD / 2 - 0.05);
  const railB = new THREE.Mesh(railFrontGeo, railCyanMat);
  railB.position.set(0, ry, -bookD / 2 + 0.05);
  bookBody.add(railR, railL, railF, railB);

  // Tiny warm orange armor accent pips along the cover corners
  const pipGeo = regGeo(new THREE.BoxGeometry(0.09, 0.026, 0.09));
  const pipCoords = [
    [-bookW * 0.42, ry + 0.006, -bookD * 0.42],
    [bookW * 0.42, ry + 0.006, -bookD * 0.42],
    [bookW * 0.42, ry + 0.006, bookD * 0.42],
    [-bookW * 0.42, ry + 0.006, bookD * 0.42],
  ];
  pipCoords.forEach(([x, y, z]) => {
    const pip = new THREE.Mesh(pipGeo, railWarmMat);
    pip.position.set(x, y, z);
    bookBody.add(pip);
  });

  // 5. Floating Holographic Sigil Disc above the Top Cover
  const sigilGroup = new THREE.Group();
  sigilGroup.position.set(0.02, ry + 0.14, 0);
  bookBody.add(sigilGroup);

  const sigilRingGeo = regGeo(new THREE.TorusGeometry(0.46, 0.014, 12, 64));
  sigilRingGeo.rotateX(Math.PI / 2);
  const sigilRingMat = regMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(beamColor),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  sigilGroup.add(new THREE.Mesh(sigilRingGeo, sigilRingMat));

  const innerSigilGeo = regGeo(new THREE.TorusGeometry(0.28, 0.01, 10, 48, Math.PI * 1.4));
  innerSigilGeo.rotateX(Math.PI / 2);
  const innerSigilMat = regMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(accentColor),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const innerSigil = new THREE.Mesh(innerSigilGeo, innerSigilMat);
  innerSigil.position.y = 0.08;
  sigilGroup.add(innerSigil);

  // Soft cyan flare right at the sigil emitter center
  const emitterFlareMat = regMat(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: new THREE.Color(beamColor),
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const emitterFlare = new THREE.Sprite(emitterFlareMat);
  emitterFlare.position.set(0.02, ry + 0.16, 0);
  emitterFlare.scale.set(1.65, 1.15, 1);
  bookBody.add(emitterFlare);

  // 6. Vertical Rising Holographic Beam Column (open cylinder + crossed streak planes)
  const beamHeight = 3.15;
  const beamGeo = regGeo(new THREE.CylinderGeometry(0.76, 0.44, beamHeight, 32, 1, true));
  const beamMat = regMat(
    new THREE.MeshBasicMaterial({
      map: beamTex,
      color: new THREE.Color(beamColor),
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const beamCyl = new THREE.Mesh(beamGeo, beamMat);
  beamCyl.position.set(0.02, ry + beamHeight / 2, 0);
  bookBody.add(beamCyl);

  const streakPlaneGeo = regGeo(new THREE.PlaneGeometry(1.45, beamHeight));
  const streakMat = regMat(
    new THREE.MeshBasicMaterial({
      map: beamTex,
      color: new THREE.Color('#9ff0ff'),
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const streakA = new THREE.Mesh(streakPlaneGeo, streakMat);
  streakA.position.copy(beamCyl.position);
  const streakB = new THREE.Mesh(streakPlaneGeo, streakMat);
  streakB.position.copy(beamCyl.position);
  streakB.rotation.y = Math.PI / 2;
  bookBody.add(streakA, streakB);

  // 7. Ascending Holographic Spark Particles inside the Beam
  const sparkCount = 72;
  const sparkPositions = new Float32Array(sparkCount * 3);
  const sparkSpeeds = new Float32Array(sparkCount);
  const sparkColors = new Float32Array(sparkCount * 3);
  const cCyan = new THREE.Color(beamColor);
  const cWarm = new THREE.Color(warmColor);

  for (let i = 0; i < sparkCount; i++) {
    const r = Math.sqrt(Math.random()) * 0.62;
    const theta = Math.random() * Math.PI * 2;
    sparkPositions[i * 3] = 0.02 + Math.cos(theta) * r;
    sparkPositions[i * 3 + 1] = ry + Math.random() * beamHeight;
    sparkPositions[i * 3 + 2] = Math.sin(theta) * r;
    sparkSpeeds[i] = 0.38 + Math.random() * 0.72;

    const c = i % 5 === 0 ? cWarm : cCyan;
    sparkColors[i * 3] = c.r;
    sparkColors[i * 3 + 1] = c.g;
    sparkColors[i * 3 + 2] = c.b;
  }

  const sparkGeo = regGeo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkColors, 3));

  const sparkMat = regMat(
    new THREE.PointsMaterial({
      size: 0.11,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  bookBody.add(sparks);

  // Hit target mesh for click-to-pulse interaction
  const hitMesh = new THREE.Mesh(
    regGeo(new THREE.BoxGeometry(bookW * 1.15, totalH * 1.6, bookD * 1.15)),
    regMat(new THREE.MeshBasicMaterial({ visible: false }))
  );
  bookBody.add(hitMesh);

  // Centered hero placement (solo centerpiece)
  root.position.set(0, -0.35, 0);
  root.rotation.set(0.06, 0.42, 0);

  return {
    group: root,
    hitMesh,
    update(elapsed, dt = 0.016, pulseEnergy = 0, paused = false) {
      // Gentle levitating hover
      bookBody.position.y = Math.sin(elapsed * 1.1) * 0.11;
      bookBody.rotation.z = Math.sin(elapsed * 0.7) * 0.022;

      // Rotate floating holographic sigil
      if (!paused) {
        sigilGroup.rotation.y = elapsed * (0.55 + pulseEnergy * 1.6);
        innerSigil.rotation.y = -elapsed * (0.95 + pulseEnergy * 2.1);
        beamCyl.rotation.y = elapsed * 0.25;
      }

      // Pulse glow intensities
      beamMat.opacity = 0.36 + Math.sin(elapsed * 2.4) * 0.06 + pulseEnergy * 0.28;
      streakMat.opacity = 0.42 + Math.sin(elapsed * 2.9 + 1.1) * 0.08 + pulseEnergy * 0.28;
      emitterFlareMat.opacity = 0.76 + Math.sin(elapsed * 3.1) * 0.1 + pulseEnergy * 0.24;
      const flareScale = 1.55 + Math.sin(elapsed * 2.3) * 0.12 + pulseEnergy * 0.65;
      emitterFlare.scale.set(flareScale, flareScale * 0.7, 1);
      warmSpriteMat.opacity = 0.68 + Math.sin(elapsed * 2.0) * 0.1 + pulseEnergy * 0.22;

      // Advance ascending particles
      if (!paused) {
        const posAttr = sparkGeo.attributes.position;
        const arr = posAttr.array;
        for (let i = 0; i < sparkCount; i++) {
          const idx = i * 3 + 1;
          arr[idx] += dt * sparkSpeeds[i] * (1 + pulseEnergy * 1.8);
          if (arr[idx] > ry + beamHeight) {
            arr[idx] = ry + 0.08;
          }
        }
        posAttr.needsUpdate = true;
      }
    },
    dispose() {
      textures.splice(0).forEach((t) => t.dispose());
      geometries.splice(0).forEach((g) => g.dispose());
      materials.splice(0).forEach((m) => m.dispose());
    },
  };
}
