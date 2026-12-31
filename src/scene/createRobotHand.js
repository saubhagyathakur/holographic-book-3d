import * as THREE from 'three';

/**
 * Generates a subtle brushed-titanium procedural texture for the robotic hand armor.
 */
function createBrushedMetalTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#8b99ab';
  ctx.fillRect(0, 0, size, size);

  // Fine vertical brushed streaks
  for (let x = 0; x < size; x++) {
    const shade = 128 + Math.round((Math.sin(x * 0.7) * 0.5 + (Math.random() - 0.5)) * 24);
    ctx.fillStyle = `rgb(${shade}, ${shade + 8}, ${shade + 18})`;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(x, 0, 1, size);
  }

  // Subtle horizontal seam micro-variation
  ctx.globalAlpha = 0.08;
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#223042';
    ctx.fillRect(0, Math.random() * size, size, 1 + Math.random() * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a sleek, unbranded metallic robotic hand positioned beneath the globe,
 * fingers curving gently upward to cradle the levitating holographic Earth.
 */
export function createRobotHand({ accentColor = '#46c8ff' } = {}) {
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

  const brushedTex = regTex(createBrushedMetalTexture());

  // Primary satin titanium armor material
  const armorMat = regMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#b6c4d4'),
      map: brushedTex,
      metalness: 0.78,
      roughness: 0.34,
      emissive: new THREE.Color('#0c1e33'),
      emissiveIntensity: 0.22,
    })
  );

  // Darker gunmetal trim & seam plates
  const trimMat = regMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#232b36'),
      metalness: 0.82,
      roughness: 0.36,
    })
  );

  // Dark anodized mechanical joints
  const jointMat = regMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#141920'),
      metalness: 0.72,
      roughness: 0.44,
    })
  );

  // Subtle rim-accented glowing joint ring
  const glowSeamMat = regMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(accentColor),
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
    })
  );

  /**
   * Tapered rounded robotic finger phalanx pointing along +Y from y=0 to y=length.
   */
  function createPhalanx(rBottom, rTop, length, radialSegs = 20) {
    const seg = new THREE.Group();
    const bodyGeo = regGeo(new THREE.CylinderGeometry(rTop, rBottom, length * 0.92, radialSegs, 1));
    bodyGeo.translate(0, length * 0.5, 0);
    const body = new THREE.Mesh(bodyGeo, armorMat);
    seg.add(body);

    // Subtle dark armor collar rings at both ends
    const collarGeo = regGeo(new THREE.TorusGeometry(rBottom * 0.92, rBottom * 0.11, 8, radialSegs));
    collarGeo.rotateX(Math.PI / 2);
    const collar = new THREE.Mesh(collarGeo, trimMat);
    collar.position.y = length * 0.08;
    seg.add(collar);

    return seg;
  }

  function createJoint(radius) {
    const geo = regGeo(new THREE.SphereGeometry(radius, 18, 16));
    geo.scale(1.06, 0.88, 1.0);
    return new THREE.Mesh(geo, jointMat);
  }

  function createFinger({
    lengths = [0.56, 0.42, 0.32],
    radii = [0.16, 0.142, 0.125, 0.095],
    curls = [-0.14, -0.22, -0.18], // negative X curls forward (+Z -> -Z cradling)
    splayZ = 0,
  }) {
    const base = new THREE.Group();
    base.rotation.z = splayZ;
    let parent = base;

    for (let i = 0; i < 3; i++) {
      const joint = createJoint(radii[i] * 0.94);
      parent.add(joint);

      const pivot = new THREE.Group();
      pivot.rotation.x = curls[i];
      parent.add(pivot);

      const phalanx = createPhalanx(radii[i], radii[i + 1], lengths[i]);
      pivot.add(phalanx);

      const next = new THREE.Group();
      next.position.y = lengths[i];
      pivot.add(next);
      parent = next;

      if (i === 2) {
        // Smooth rounded metallic fingertip cap
        const tipGeo = regGeo(new THREE.SphereGeometry(radii[3] * 1.0, 18, 16));
        tipGeo.scale(1.0, 1.2, 0.92);
        const tip = new THREE.Mesh(tipGeo, armorMat);
        parent.add(tip);
      }
    }

    return base;
  }

  const handGroup = new THREE.Group();
  root.add(handGroup);

  // --- Sculpted Palm Shell (clean, unbranded) ---
  const palmGeo = regGeo(new THREE.SphereGeometry(0.92, 32, 24));
  palmGeo.scale(1.02, 0.94, 0.44);
  const palm = new THREE.Mesh(palmGeo, armorMat);
  palm.position.set(0, -0.98, -0.02);
  handGroup.add(palm);

  // Inner palm contoured armor plate (reflects blue glow from Earth above)
  const innerPlateGeo = regGeo(new THREE.SphereGeometry(0.66, 28, 20));
  innerPlateGeo.scale(0.84, 0.92, 0.28);
  const innerPlate = new THREE.Mesh(innerPlateGeo, armorMat);
  innerPlate.position.set(0.08, -0.92, 0.22);
  handGroup.add(innerPlate);

  // Dark seam arch curving across the center palm (matches sleek industrial seam lines)
  const seamCurveGeo = regGeo(new THREE.TorusGeometry(0.66, 0.026, 12, 48, Math.PI * 0.92));
  const seamArch = new THREE.Mesh(seamCurveGeo, trimMat);
  seamArch.position.set(0.18, -0.98, 0.36);
  seamArch.rotation.z = Math.PI * 0.56;
  seamArch.rotation.y = 0.22;
  handGroup.add(seamArch);

  // Thumb muscle (thenar) sculpted armor lobe on the left side
  const thenarGeo = regGeo(new THREE.SphereGeometry(0.56, 28, 22));
  thenarGeo.scale(0.92, 1.18, 0.56);
  const thenar = new THREE.Mesh(thenarGeo, armorMat);
  thenar.position.set(-0.46, -1.24, 0.2);
  thenar.rotation.z = 0.38;
  handGroup.add(thenar);

  // Subtle recessed dark bezel framing the thumb lobe
  const thenarSeamGeo = regGeo(new THREE.TorusGeometry(0.56, 0.022, 10, 48, Math.PI * 1.1));
  const thenarSeam = new THREE.Mesh(thenarSeamGeo, trimMat);
  thenarSeam.position.set(-0.44, -1.22, 0.34);
  thenarSeam.rotation.z = -0.82;
  thenarSeam.rotation.y = -0.25;
  handGroup.add(thenarSeam);

  // --- Articulated Fingers (cradling around the lower-back of the globe) ---
  // Left Thumb (raised upward on left edge of frame)
  const thumb = createFinger({
    lengths: [0.54, 0.44, 0.34],
    radii: [0.22, 0.185, 0.155, 0.125],
    curls: [-0.08, -0.1, -0.06],
    splayZ: 0.24,
  });
  thumb.position.set(-0.88, -0.96, 0.22);
  thumb.rotation.x = 0.08;
  thumb.rotation.y = 0.42;
  handGroup.add(thumb);

  // Index Finger (behind left-center of globe)
  const indexFinger = createFinger({
    lengths: [0.68, 0.52, 0.36],
    radii: [0.18, 0.16, 0.14, 0.11],
    curls: [-0.22, -0.26, -0.18],
    splayZ: 0.08,
  });
  indexFinger.position.set(-0.5, -0.22, -0.08);
  handGroup.add(indexFinger);

  // Middle Finger (tallest, cradling back center of globe)
  const middleFinger = createFinger({
    lengths: [0.76, 0.58, 0.38],
    radii: [0.185, 0.165, 0.145, 0.115],
    curls: [-0.26, -0.32, -0.22],
    splayZ: 0.0,
  });
  middleFinger.position.set(-0.08, -0.14, -0.16);
  handGroup.add(middleFinger);

  // Ring Finger (cradling back right of globe)
  const ringFinger = createFinger({
    lengths: [0.72, 0.54, 0.36],
    radii: [0.18, 0.158, 0.138, 0.108],
    curls: [-0.24, -0.28, -0.2],
    splayZ: -0.08,
  });
  ringFinger.position.set(0.36, -0.18, -0.12);
  handGroup.add(ringFinger);

  // Pinky Finger (raised cleanly along the right side of the globe)
  const pinkyFinger = createFinger({
    lengths: [0.64, 0.46, 0.34],
    radii: [0.17, 0.15, 0.13, 0.102],
    curls: [-0.14, -0.18, -0.12],
    splayZ: -0.18,
  });
  pinkyFinger.position.set(0.76, -0.36, 0.02);
  handGroup.add(pinkyFinger);

  // --- Mechanical Wrist Core & Dark Joint Collar ---
  const wristCoreGeo = regGeo(new THREE.CylinderGeometry(0.56, 0.52, 0.68, 28));
  const wristCore = new THREE.Mesh(wristCoreGeo, jointMat);
  wristCore.position.set(-0.02, -1.92, -0.04);
  handGroup.add(wristCore);

  // Dark metallic collar ring
  const collarTopGeo = regGeo(new THREE.TorusGeometry(0.6, 0.085, 16, 40));
  collarTopGeo.rotateX(Math.PI / 2);
  const collarTop = new THREE.Mesh(collarTopGeo, trimMat);
  collarTop.position.set(-0.02, -2.14, -0.04);
  handGroup.add(collarTop);

  // Subtle glowing blue diagnostic ring tucked inside wrist seam
  const wristGlowGeo = regGeo(new THREE.TorusGeometry(0.55, 0.015, 8, 48));
  wristGlowGeo.rotateX(Math.PI / 2);
  const wristGlow = new THREE.Mesh(wristGlowGeo, glowSeamMat);
  wristGlow.position.set(-0.02, -1.78, -0.04);
  handGroup.add(wristGlow);

  // --- Smooth Tapered Metallic Forearm ---
  const forearmGeo = regGeo(new THREE.CylinderGeometry(0.64, 0.84, 3.6, 36));
  const forearm = new THREE.Mesh(forearmGeo, armorMat);
  forearm.position.set(-0.02, -4.02, -0.06);
  handGroup.add(forearm);

  // Wrist armor cuff rim
  const cuffRimGeo = regGeo(new THREE.CylinderGeometry(0.67, 0.66, 0.16, 36));
  const cuffRim = new THREE.Mesh(cuffRimGeo, armorMat);
  cuffRim.position.set(-0.02, -2.32, -0.04);
  handGroup.add(cuffRim);

  // Slight dramatic forward tilt so palm presents cleanly to the camera
  root.rotation.x = 0.08;
  root.rotation.y = -0.06;
  root.position.set(0, -0.18, 0.05);

  return {
    group: root,
    update(elapsed, pulseEnergy = 0) {
      // Very subtle organic servo breathing
      root.position.y = -0.18 + Math.sin(elapsed * 0.9) * 0.025;
      root.rotation.x = 0.08 + Math.sin(elapsed * 0.6) * 0.012;
      glowSeamMat.opacity = 0.36 + Math.sin(elapsed * 2.5) * 0.12 + pulseEnergy * 0.45;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
