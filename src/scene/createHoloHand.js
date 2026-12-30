import * as THREE from 'three';

/**
 * Builds an articulated 3D holographic hand pointing its index fingertip
 * toward the local origin (0, 0, 0) along the -Z/+Y-ish pointing axis.
 *
 * Returns { group, fingertipWorldOffset, setPulse, dispose }.
 */
export function createHoloHand({
  bodyColor = '#28b8ff',
  wireColor = '#7ee8ff',
  accentColor = '#ffd147',
} = {}) {
  const root = new THREE.Group();
  const geometries = [];
  const materials = [];

  const regGeo = (g) => {
    geometries.push(g);
    return g;
  };
  const regMat = (m) => {
    materials.push(m);
    return m;
  };

  // Translucent glowing holographic skin material
  const holoMat = regMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(bodyColor),
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  // Crisp subtle wireframe energy mesh overlay
  const wireMat = regMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(wireColor),
      wireframe: true,
      transparent: true,
      opacity: 0.15,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  // Glowing joint / cuff accent material
  const jointMat = regMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(wireColor),
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  const accentMat = regMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(accentColor),
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  /**
   * Helper: creates a tapered segment mesh + wireframe overlay oriented along +Y
   * with its base at y = 0 and tip at y = length.
   */
  const createSegment = (rBottom, rTop, length, radialSegs = 14) => {
    const segGroup = new THREE.Group();
    const geo = regGeo(
      new THREE.CylinderGeometry(rTop, rBottom, length, radialSegs, 2, false)
    );
    geo.translate(0, length / 2, 0);

    const mesh = new THREE.Mesh(geo, holoMat);
    const wire = new THREE.Mesh(geo, wireMat);
    segGroup.add(mesh, wire);
    return segGroup;
  };

  const createJoint = (radius) => {
    const geo = regGeo(new THREE.SphereGeometry(radius, 12, 12));
    return new THREE.Mesh(geo, jointMat);
  };

  /**
   * Builds a 3-phalanx articulated finger pointing along +Y from base (0,0,0).
   */
  const createFinger = ({
    lengths = [0.62, 0.44, 0.34],
    radii = [0.13, 0.11, 0.095, 0.068],
    curlAngles = [0.06, 0.08, 0.05], // radians around X
    isIndex = false,
  }) => {
    const base = new THREE.Group();
    let parent = base;
    let tipRef = null;

    for (let i = 0; i < 3; i++) {
      const joint = createJoint(radii[i] * 0.96);
      parent.add(joint);

      const pivot = new THREE.Group();
      pivot.rotation.x = curlAngles[i];
      parent.add(pivot);

      const seg = createSegment(radii[i], radii[i + 1], lengths[i]);
      pivot.add(seg);

      const nextAnchor = new THREE.Group();
      nextAnchor.position.y = lengths[i];
      pivot.add(nextAnchor);
      parent = nextAnchor;

      if (i === 2) {
        // Rounded fingertip cap
        const capGeo = regGeo(new THREE.SphereGeometry(radii[3] * 1.02, 14, 14));
        const cap = new THREE.Mesh(capGeo, isIndex ? accentMat : jointMat);
        nextAnchor.add(cap);
        tipRef = nextAnchor;
      }
    }

    return { base, tipRef };
  };

  // --- Hand Assembly (local +Y points toward target core) ---
  const handModel = new THREE.Group();
  root.add(handModel);

  // Palm core (slightly flattened rounded box approximation via scaled sphere + metacarpal tubes)
  const palmGeo = regGeo(new THREE.SphereGeometry(0.62, 18, 16));
  palmGeo.scale(1.06, 1.15, 0.46);
  const palmMesh = new THREE.Mesh(palmGeo, holoMat);
  const palmWire = new THREE.Mesh(palmGeo, wireMat);
  handModel.add(palmMesh, palmWire);

  // Inner palm energy core node
  const palmNodeGeo = regGeo(new THREE.RingGeometry(0.18, 0.23, 32));
  const palmNode = new THREE.Mesh(palmNodeGeo, accentMat);
  palmNode.position.set(0, -0.05, 0.29);
  handModel.add(palmNode);

  // Wrist & Forearm extending cleanly off lower-right foreground
  const wrist = createSegment(0.4, 0.35, 0.78, 18);
  wrist.position.set(0, -1.28, -0.02);
  handModel.add(wrist);

  const forearm = createSegment(0.58, 0.4, 4.1, 18);
  forearm.position.set(0, -5.38, -0.04);
  handModel.add(forearm);

  // Glowing holographic wrist cuff rings
  const cuffGeoA = regGeo(new THREE.TorusGeometry(0.46, 0.024, 12, 48));
  cuffGeoA.rotateX(Math.PI / 2);
  const cuffA = new THREE.Mesh(cuffGeoA, accentMat);
  cuffA.position.set(0, -0.82, -0.02);
  handModel.add(cuffA);

  const cuffGeoB = regGeo(new THREE.TorusGeometry(0.5, 0.018, 12, 48));
  cuffGeoB.rotateX(Math.PI / 2);
  const cuffB = new THREE.Mesh(cuffGeoB, jointMat);
  cuffB.position.set(0, -1.04, -0.02);
  handModel.add(cuffB);

  // Extended INDEX FINGER (pointing straight toward core!)
  const indexFinger = createFinger({
    lengths: [0.68, 0.48, 0.36],
    radii: [0.135, 0.115, 0.095, 0.068],
    curlAngles: [0.02, 0.03, 0.02],
    isIndex: true,
  });
  indexFinger.base.position.set(-0.36, 0.56, 0.04);
  indexFinger.base.rotation.z = -0.06;
  handModel.add(indexFinger.base);

  // Middle finger (curled naturally inward toward palm)
  const middleFinger = createFinger({
    lengths: [0.68, 0.44, 0.32],
    radii: [0.13, 0.11, 0.088, 0.062],
    curlAngles: [-0.88, -1.18, -0.62],
  });
  middleFinger.base.position.set(-0.08, 0.62, 0.04);
  handModel.add(middleFinger.base);

  // Ring finger (curled further inward)
  const ringFinger = createFinger({
    lengths: [0.62, 0.4, 0.3],
    radii: [0.12, 0.1, 0.082, 0.058],
    curlAngles: [-1.02, -1.26, -0.68],
  });
  ringFinger.base.position.set(0.2, 0.58, 0.03);
  ringFinger.base.rotation.z = 0.05;
  handModel.add(ringFinger.base);

  // Pinky finger (tightly curled inward)
  const pinkyFinger = createFinger({
    lengths: [0.5, 0.32, 0.24],
    radii: [0.1, 0.086, 0.07, 0.05],
    curlAngles: [-1.14, -1.32, -0.72],
  });
  pinkyFinger.base.position.set(0.45, 0.46, 0.01);
  pinkyFinger.base.rotation.z = 0.12;
  handModel.add(pinkyFinger.base);

  // Thumb (tucked gently across lower side of palm)
  const thumb = createFinger({
    lengths: [0.44, 0.36, 0.26],
    radii: [0.15, 0.122, 0.098, 0.072],
    curlAngles: [-0.28, -0.36, -0.22],
  });
  thumb.base.position.set(-0.54, -0.14, 0.1);
  thumb.base.rotation.set(-0.18, 0.22, 0.68);
  handModel.add(thumb.base);

  // Fingertip holographic contact ripple ring (right on index fingertip!)
  const touchRingGeo = regGeo(new THREE.RingGeometry(0.11, 0.16, 36));
  const touchRingMat = regMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(accentColor),
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const touchRing = new THREE.Mesh(touchRingGeo, touchRingMat);
  touchRing.rotation.x = Math.PI / 2;
  indexFinger.tipRef.add(touchRing);

  // Offset handModel so the index fingertip sits right at local (0, 0, 0)
  // Compute fingertip offset in handModel space
  handModel.updateMatrixWorld(true);
  const tipLocal = new THREE.Vector3();
  indexFinger.tipRef.getWorldPosition(tipLocal);
  handModel.position.sub(tipLocal);

  // Default dramatic pose: entering from lower-right foreground, pointing into core
  const basePos = new THREE.Vector3(0.12, -0.06, 0.42);
  root.position.copy(basePos);
  // Orient +Y of hand toward the core (pointing left-up-into-screen)
  root.rotation.set(-0.34, 0.48, 0.96);
  root.scale.setScalar(1.18);

  return {
    group: root,
    update(elapsed, pulseEnergy) {
      // Subtle floating hover + gentle press toward core on pulse
      const press = pulseEnergy * 0.22;
      root.position.set(
        basePos.x - press * 0.45 + Math.sin(elapsed * 1.1) * 0.04,
        basePos.y + press * 0.25 + Math.cos(elapsed * 0.9) * 0.035,
        basePos.z - press * 0.35
      );

      // Animate fingertip contact ripple
      const rippleScale = 1.0 + Math.sin(elapsed * 3.8) * 0.32 + pulseEnergy * 2.2;
      touchRing.scale.setScalar(rippleScale);
      touchRingMat.opacity = 0.65 + Math.sin(elapsed * 4.5) * 0.25 + pulseEnergy * 0.35;

      // Subtle glow boost during core pulse
      holoMat.opacity = 0.16 + pulseEnergy * 0.18;
      wireMat.opacity = 0.14 + pulseEnergy * 0.15;
      cuffA.rotation.z = elapsed * 0.6;
      cuffB.rotation.z = -elapsed * 0.45;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
