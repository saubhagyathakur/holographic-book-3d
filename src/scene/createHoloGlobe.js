import * as THREE from 'three';
import { createEarthTextures } from './earthTextures.js';

function latLonToVector3(lat, lon, radius) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

/**
 * Builds the centerpiece 3D holographic Earth globe with clouds, Fresnel atmosphere,
 * dual counter-rotating dot-matrix shells, and glowing orbital data arcs.
 */
export function createHoloGlobe({
  radius = 1.18,
  atmosphereColor = '#46c8ff',
  shellColor = '#66e2ff',
  accentColor = '#ffd54a',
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

  const { colorMap, bumpMap, roughnessMap, cloudMap } = createEarthTextures();
  regTex(colorMap);
  regTex(bumpMap);
  regTex(roughnessMap);
  regTex(cloudMap);

  // Inner spinning globe group (tilted slightly like Earth's axial tilt)
  const spinGroup = new THREE.Group();
  spinGroup.rotation.z = THREE.MathUtils.degToRad(14);
  // Orient Americas / Atlantic / Africa facing camera like the reference image
  spinGroup.rotation.y = THREE.MathUtils.degToRad(-12);
  group.add(spinGroup);

  // 1. Solid Earth Sphere
  const earthGeo = regGeo(new THREE.SphereGeometry(radius, 64, 64));
  const earthMat = regMat(
    new THREE.MeshStandardMaterial({
      map: colorMap,
      bumpMap,
      bumpScale: 0.032,
      roughnessMap,
      roughness: 0.68,
      metalness: 0.06,
      emissive: new THREE.Color('#0c3866'),
      emissiveMap: colorMap,
      emissiveIntensity: 0.52,
    })
  );
  const earthMesh = new THREE.Mesh(earthGeo, earthMat);
  spinGroup.add(earthMesh);

  // 2. Cloud Layer Sphere
  const cloudGeo = regGeo(new THREE.SphereGeometry(radius * 1.018, 48, 48));
  const cloudMat = regMat(
    new THREE.MeshStandardMaterial({
      map: cloudMap,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      roughness: 0.9,
      metalness: 0.0,
    })
  );
  const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
  spinGroup.add(cloudMesh);

  // 3. Inner Fresnel Atmospheric Rim Glow
  const atmoColorObj = new THREE.Color(atmosphereColor);
  const innerAtmoGeo = regGeo(new THREE.SphereGeometry(radius * 1.05, 48, 48));
  const innerAtmoMat = regMat(
    new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: atmoColorObj },
        uIntensity: { value: 0.62 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float rim = 1.0 - max(dot(vNormal, vViewDir), 0.0);
          float alpha = pow(rim, 2.7) * uIntensity;
          gl_FragColor = vec4(uColor * 1.25, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const innerAtmo = new THREE.Mesh(innerAtmoGeo, innerAtmoMat);
  group.add(innerAtmo);

  // 4. Outer Backside Volumetric Halo
  const outerHaloGeo = regGeo(new THREE.SphereGeometry(radius * 1.24, 48, 48));
  const outerHaloMat = regMat(
    new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(shellColor) },
        uIntensity: { value: 0.36 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float rim = pow(0.62 - dot(vNormal, vViewDir), 3.2);
          gl_FragColor = vec4(uColor, clamp(rim * uIntensity, 0.0, 0.72));
        }
      `,
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const outerHalo = new THREE.Mesh(outerHaloGeo, outerHaloMat);
  group.add(outerHalo);

  // 5. Holographic Dot-Matrix Shells (Fibonacci sphere distribution)
  function createDotShell(shellRadius, count, pointSize, opacity, colorHex) {
    const positions = new Float32Array(count * 3);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      positions[i * 3] = Math.cos(theta) * r * shellRadius;
      positions[i * 3 + 1] = y * shellRadius;
      positions[i * 3 + 2] = Math.sin(theta) * r * shellRadius;
    }
    const geo = regGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = regMat(
      new THREE.PointsMaterial({
        color: new THREE.Color(colorHex),
        size: pointSize,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
      })
    );
    return new THREE.Points(geo, mat);
  }

  const dotShellInner = createDotShell(radius * 1.15, 1900, 0.022, 0.42, shellColor);
  const dotShellOuter = createDotShell(radius * 1.27, 2600, 0.017, 0.28, atmosphereColor);
  group.add(dotShellInner, dotShellOuter);

  // 6. Subtle Holographic Ribbed Energy Shell Arcs
  const ribGroup = new THREE.Group();
  const ribMat = regMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(shellColor),
      wireframe: true,
      transparent: true,
      opacity: 0.025,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const ribGeo = regGeo(new THREE.SphereGeometry(radius * 1.19, 32, 20));
  const ribMesh = new THREE.Mesh(ribGeo, ribMat);
  ribGroup.add(ribMesh);
  group.add(ribGroup);

  // 7. Global Network Arcs wrapping around Earth surface
  const hubs = [
    [40.7, -74.0],   // New York
    [34.0, -118.2],  // Los Angeles
    [-23.5, -46.6],  // Sao Paulo
    [51.5, -0.1],    // London
    [48.8, 2.3],     // Paris
    [30.0, 31.2],    // Cairo
    [-26.2, 28.0],   // Johannesburg
    [25.2, 55.3],    // Dubai
    [28.6, 77.2],    // Delhi
    [35.7, 139.7],   // Tokyo
    [1.3, 103.8],    // Singapore
    [-33.8, 151.2],  // Sydney
  ];
  const pairs = [
    [0, 3], [0, 1], [0, 2], [3, 4], [4, 5], [5, 7],
    [7, 8], [8, 10], [10, 9], [10, 11], [3, 6], [2, 6], [1, 9],
  ];
  const arcMat = regMat(
    new THREE.LineBasicMaterial({
      color: new THREE.Color(accentColor),
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const hubDotGeo = regGeo(new THREE.SphereGeometry(0.022, 8, 8));
  const hubDotMat = regMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffffff'),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  hubs.forEach(([lat, lon]) => {
    const p = latLonToVector3(lat, lon, radius * 1.012);
    const dot = new THREE.Mesh(hubDotGeo, hubDotMat);
    dot.position.copy(p);
    spinGroup.add(dot);
  });

  pairs.forEach(([a, b]) => {
    const start = latLonToVector3(hubs[a][0], hubs[a][1], radius * 1.012);
    const end = latLonToVector3(hubs[b][0], hubs[b][1], radius * 1.012);
    const mid = start.clone().add(end).multiplyScalar(0.5);
    const dist = start.distanceTo(end);
    mid.normalize().multiplyScalar(radius + dist * 0.28 + 0.08);
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const pts = curve.getPoints(36);
    const arcGeo = regGeo(new THREE.BufferGeometry().setFromPoints(pts));
    spinGroup.add(new THREE.Line(arcGeo, arcMat));
  });

  // 8. Delicate Inclined Orbital Rings around the Holographic Halo
  const orbitRingMatA = regMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(shellColor),
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const orbitGeoA = regGeo(new THREE.TorusGeometry(radius * 1.33, 0.006, 8, 128));
  const orbitRingA = new THREE.Mesh(orbitGeoA, orbitRingMatA);
  orbitRingA.rotation.x = Math.PI * 0.42;
  orbitRingA.rotation.y = 0.22;
  group.add(orbitRingA);

  const orbitGeoB = regGeo(new THREE.TorusGeometry(radius * 1.4, 0.004, 8, 128));
  const orbitRingB = new THREE.Mesh(orbitGeoB, orbitRingMatA);
  orbitRingB.rotation.x = Math.PI * 0.54;
  orbitRingB.rotation.y = -0.35;
  group.add(orbitRingB);

  // Invisible hit sphere for click-to-pulse raycasting
  const hitGeo = regGeo(new THREE.SphereGeometry(radius * 1.25, 16, 16));
  const hitMat = regMat(
    new THREE.MeshBasicMaterial({
      visible: false,
    })
  );
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  group.add(hitMesh);

  return {
    group,
    hitMesh,
    update(elapsed, dt, pulseEnergy = 0, paused = false) {
      if (!paused) {
        spinGroup.rotation.y += dt * (0.18 + pulseEnergy * 0.45);
        cloudMesh.rotation.y += dt * 0.06;
        dotShellInner.rotation.y -= dt * 0.08;
        dotShellInner.rotation.x = Math.sin(elapsed * 0.25) * 0.14;
        dotShellOuter.rotation.y += dt * 0.05;
        dotShellOuter.rotation.z = Math.cos(elapsed * 0.2) * 0.12;
        ribGroup.rotation.y += dt * 0.1;
        orbitRingA.rotation.z += dt * 0.22;
        orbitRingB.rotation.z -= dt * 0.16;
      }

      // Gentle levitation above the robotic palm
      group.position.y = 0.58 + Math.sin(elapsed * 1.2) * 0.055;

      // Boost atmospheric & shell glow on pulse
      innerAtmoMat.uniforms.uIntensity.value = 0.62 + pulseEnergy * 0.72;
      outerHaloMat.uniforms.uIntensity.value = 0.36 + pulseEnergy * 0.45;
      dotShellInner.material.opacity = 0.42 + pulseEnergy * 0.35;
      dotShellOuter.material.opacity = 0.28 + pulseEnergy * 0.28;
      arcMat.opacity = 0.58 + Math.sin(elapsed * 2.4) * 0.14 + pulseEnergy * 0.35;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
