import * as THREE from 'three';

/**
 * Generates a high-resolution radial tick & segmented arc texture for concentric HUD rings.
 */
export function createRadialTickTexture({
  size = 1024,
  primaryColor = '#ffd147',
  secondaryColor = '#32b6ff',
  accentColor = '#ff981a',
  majorTicks = 24,
  minorTicks = 180,
  segments = 6,
  showLabels = true,
  labelPrefix = '',
  seed = 1,
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.48;

  ctx.clearRect(0, 0, size, size);

  // Deterministic pseudo-random helper
  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  // Base thin outer circle
  ctx.save();
  ctx.strokeStyle = secondaryColor;
  ctx.lineWidth = size * 0.004;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Glowing segmented arcs
  for (let i = 0; i < segments; i++) {
    const startAngle = (i / segments) * Math.PI * 2 + rand() * 0.14;
    const span = (Math.PI * 2 / segments) * (0.45 + rand() * 0.35);
    const radius = maxR * (0.86 + (i % 2) * 0.055);

    ctx.save();
    ctx.strokeStyle = i % 2 === 0 ? primaryColor : accentColor;
    ctx.lineWidth = size * (i % 3 === 0 ? 0.011 : 0.006);
    ctx.lineCap = 'butt';
    ctx.shadowColor = primaryColor;
    ctx.shadowBlur = size * 0.018;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAngle, startAngle + span);
    ctx.stroke();
    ctx.restore();
  }

  // Minor radial ticks
  for (let i = 0; i < minorTicks; i++) {
    const angle = (i / minorTicks) * Math.PI * 2;
    const isMajor = i % Math.round(minorTicks / majorTicks) === 0;
    const innerR = maxR * (isMajor ? 0.72 : 0.77);
    const outerR = maxR * (isMajor ? 0.83 : 0.81);

    ctx.save();
    ctx.strokeStyle = isMajor ? primaryColor : secondaryColor;
    ctx.lineWidth = isMajor ? size * 0.004 : size * 0.0018;
    ctx.globalAlpha = isMajor ? 0.95 : 0.55;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
    ctx.lineTo(cx + Math.cos(angle) * outerR, cy + Math.sin(angle) * outerR);
    ctx.stroke();
    ctx.restore();
  }

  // Inner telemetry arcs & dot nodes
  ctx.save();
  ctx.strokeStyle = secondaryColor;
  ctx.lineWidth = size * 0.003;
  ctx.setLineDash([size * 0.018, size * 0.012, size * 0.006, size * 0.014]);
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.68, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Optional numeric / math-power labels along the ring
  if (showLabels) {
    ctx.save();
    ctx.font = `600 ${Math.round(size * 0.022)}px "Consolas", "Courier New", monospace`;
    ctx.fillStyle = primaryColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = secondaryColor;
    ctx.shadowBlur = 8;

    const ringMath = [
      'x²+y²=r²',
      '2⁸=256',
      '10⁹W',
      'e^(iπ)+1=0',
      'E=mc²',
      'πr²',
      'Σxⁿ/n!',
      '10¹²J',
      '∇²φ=0',
      'P=V²/R',
    ];
    const labelCount = 10;
    for (let i = 0; i < labelCount; i++) {
      const angle = (i / labelCount) * Math.PI * 2 + 0.15;
      const r = maxR * 0.62;
      const val = `${labelPrefix}${ringMath[(i + seed) % ringMath.length]}`;
      ctx.save();
      ctx.translate(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
      ctx.rotate(angle + Math.PI / 2);
      ctx.globalAlpha = 0.88;
      ctx.fillText(val, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Generates a curved cylindrical telemetry strip texture (like the blue glass HUD bands
 * showing "EC-2315", "49%", "863.8", micro bar charts, grids, and circuit lines).
 */
export function createCylinderTelemetryTexture({
  width = 2048,
  height = 512,
  primaryColor = '#46beff',
  accentColor = '#ffd54a',
  seed = 7,
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, width, height);

  let s = seed * 1237 + 7919;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  // Subtle horizontal holographic scanlines
  ctx.save();
  ctx.strokeStyle = primaryColor;
  ctx.globalAlpha = 0.12;
  ctx.lineWidth = 1;
  for (let y = 0; y < height; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();

  // Top and bottom glowing framing rails
  const railGrad = ctx.createLinearGradient(0, 0, 0, height);
  railGrad.addColorStop(0, primaryColor);
  railGrad.addColorStop(0.1, 'rgba(70,190,255,0.18)');
  railGrad.addColorStop(0.9, 'rgba(70,190,255,0.18)');
  railGrad.addColorStop(1, primaryColor);

  ctx.save();
  ctx.fillStyle = railGrad;
  ctx.globalAlpha = 0.4;
  ctx.fillRect(0, 12, width, 6);
  ctx.fillRect(0, height - 18, width, 6);
  ctx.restore();

  // Repeating telemetry + math/power modules around circumference
  const codes = ['EC-2315', 'E = mc²', 'P = V²/R', '863.8', '∫e⁻ˣ²dx', '10⁹ W', 'Σ xⁿ/n!', '2¹⁰=1024'];
  const subEquations = [
    'ψ = A·e^(iωt)',
    'F = G·m₁m₂/r²',
    'P(t) = P₀·e^(kt)',
    'aⁿ · aᵐ = aⁿ⁺ᵐ',
    '∇²φ = −ρ/ε₀',
    'λ = h/p · c²',
    'f(x) = x³ − 3x²',
    'det(A − λI) = 0',
  ];
  const moduleCount = 8;
  const modW = width / moduleCount;

  for (let i = 0; i < moduleCount; i++) {
    const x = i * modW + 24;

    // Bracket frame
    ctx.save();
    ctx.strokeStyle = i % 3 === 0 ? accentColor : primaryColor;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.72;
    ctx.strokeRect(x, 60, modW - 56, height - 120);
    ctx.restore();

    // Vertical tick bars (power spectrum)
    ctx.save();
    const bars = 14;
    for (let b = 0; b < bars; b++) {
      const bx = x + 18 + b * 11;
      const bh = 18 + rand() * 88;
      ctx.fillStyle = b % 5 === 0 ? accentColor : primaryColor;
      ctx.globalAlpha = 0.6 + rand() * 0.35;
      ctx.fillRect(bx, height - 90 - bh, 6, bh);
    }
    ctx.restore();

    // Data code / equation header
    ctx.save();
    ctx.font = 'bold 31px "Consolas", "Courier New", monospace';
    ctx.fillStyle = i % 2 === 0 ? '#e3f7ff' : accentColor;
    ctx.shadowColor = primaryColor;
    ctx.shadowBlur = 12;
    ctx.globalAlpha = 0.96;
    ctx.fillText(codes[i % codes.length], x + 18, 126);
    ctx.restore();

    // Secondary math / power equation line
    ctx.save();
    ctx.font = '600 18px "Consolas", "Courier New", monospace';
    ctx.fillStyle = i % 3 === 0 ? '#ffe599' : '#c8f0ff';
    ctx.globalAlpha = 0.88;
    ctx.fillText(subEquations[i % subEquations.length], x + 18, 162);
    ctx.restore();

    // Mini dot matrix / circuit node graph
    ctx.save();
    ctx.strokeStyle = primaryColor;
    ctx.fillStyle = accentColor;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.8;
    let px = x + 18;
    let py = 212 + rand() * 68;
    ctx.beginPath();
    ctx.moveTo(px, py);
    for (let k = 0; k < 4; k++) {
      px += 38 + rand() * 14;
      py = 182 + rand() * 124;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Small status text lines with exponent notation
    ctx.save();
    ctx.font = '500 17px "Consolas", "Courier New", monospace';
    ctx.fillStyle = primaryColor;
    ctx.globalAlpha = 0.78;
    ctx.fillText(`PWR:${(1.2 + rand() * 7.8).toFixed(2)}×10⁹W`, x + 18, height - 190);
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Generates a soft radial volumetric glow sprite texture for the central core flare and particles.
 */
export function createGlowSpriteTexture({
  size = 256,
  innerColor = '#ffffff',
  midColor = '#66e0ff',
  outerColor = 'rgba(0, 60, 140, 0)',
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;

  const grad = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx);
  grad.addColorStop(0.0, innerColor);
  grad.addColorStop(0.18, innerColor);
  grad.addColorStop(0.42, midColor);
  grad.addColorStop(1.0, outerColor);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates a glowing circuit trace grid texture for the outer cybernetic background planes.
 */
export function createCircuitPlaneTexture({
  size = 1024,
  lineColor = '#ffb324',
  secondaryColor = '#1e7eff',
  seed = 3,
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  let s = seed * 3137 + 1091;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  // Faint perspective grid
  ctx.save();
  ctx.strokeStyle = secondaryColor;
  ctx.globalAlpha = 0.14;
  ctx.lineWidth = 1.5;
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
  ctx.restore();

  // Glowing PCB / circuit bus traces
  ctx.save();
  ctx.strokeStyle = lineColor;
  ctx.shadowColor = lineColor;
  ctx.shadowBlur = 14;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.85;

  for (let i = 0; i < 18; i++) {
    let x = Math.floor(rand() * 16) * step;
    let y = Math.floor(rand() * 16) * step;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let seg = 0; seg < 4; seg++) {
      const dir = Math.floor(rand() * 3);
      const len = (1 + Math.floor(rand() * 3)) * step;
      if (dir === 0) x += len;
      else if (dir === 1) y += len * (rand() > 0.5 ? 1 : -1);
      else {
        x += len * 0.5;
        y += len * 0.5 * (rand() > 0.5 ? 1 : -1);
      }
      ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Terminal node pad
    ctx.fillStyle = '#ffe599';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates a translucent floating holographic math & power-equation panel texture
 * with exponents, integrals, matrices, and power output bar graphs.
 */
export function createMathPanelTexture({
  width = 512,
  height = 384,
  primaryColor = '#46beff',
  accentColor = '#ffd54a',
  title = 'POWER MATRIX // E=mc²',
  equations = [
    'P(t) = P₀ · e^(kt)',
    'P = V² / R = I² · R',
    '∫₀^∞ e^(−x²) dx = √π/2',
    'aⁿ · aᵐ = aⁿ⁺ᵐ',
    '2⁸ = 256  |  10⁹ W',
  ],
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, width, height);

  // Subtle glass fill
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, 'rgba(12, 48, 92, 0.36)');
  bg.addColorStop(1, 'rgba(4, 18, 38, 0.14)');
  ctx.fillStyle = bg;
  ctx.fillRect(8, 8, width - 16, height - 16);

  // Outer glowing border
  ctx.save();
  ctx.strokeStyle = primaryColor;
  ctx.lineWidth = 3;
  ctx.shadowColor = primaryColor;
  ctx.shadowBlur = 12;
  ctx.globalAlpha = 0.85;
  ctx.strokeRect(10, 10, width - 20, height - 20);
  ctx.restore();

  // Corner accent brackets
  ctx.save();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 5;
  const c = 26;
  ctx.beginPath();
  ctx.moveTo(10, 10 + c); ctx.lineTo(10, 10); ctx.lineTo(10 + c, 10);
  ctx.moveTo(width - 10 - c, 10); ctx.lineTo(width - 10, 10); ctx.lineTo(width - 10, 10 + c);
  ctx.moveTo(10, height - 10 - c); ctx.lineTo(10, height - 10); ctx.lineTo(10 + c, height - 10);
  ctx.moveTo(width - 10 - c, height - 10); ctx.lineTo(width - 10, height - 10); ctx.lineTo(width - 10, height - 10 - c);
  ctx.stroke();
  ctx.restore();

  // Title header bar
  ctx.save();
  ctx.font = 'bold 20px "Consolas", "Courier New", monospace';
  ctx.fillStyle = accentColor;
  ctx.shadowColor = accentColor;
  ctx.shadowBlur = 8;
  ctx.fillText(title, 28, 48);

  ctx.strokeStyle = primaryColor;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, 62);
  ctx.lineTo(width - 28, 62);
  ctx.stroke();
  ctx.restore();

  // Equations list
  ctx.save();
  ctx.font = '600 24px "Consolas", "Courier New", monospace';
  equations.forEach((eq, idx) => {
    const y = 104 + idx * 42;
    ctx.fillStyle = idx === 0 ? '#ffffff' : idx % 2 === 1 ? '#b8ebff' : accentColor;
    ctx.shadowColor = primaryColor;
    ctx.shadowBlur = 6;
    ctx.fillText(eq, 32, y);
  });
  ctx.restore();

  // Bottom mini exponential power curve bar chart
  ctx.save();
  const baseY = height - 30;
  const bars = 16;
  for (let i = 0; i < bars; i++) {
    const bx = 32 + i * 28;
    const bh = 8 + Math.pow(i / (bars - 1), 2.1) * 44;
    ctx.fillStyle = i > 11 ? accentColor : primaryColor;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(bx, baseY - bh, 18, bh);
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
