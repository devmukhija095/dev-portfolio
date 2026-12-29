import * as THREE from 'three';
import { getNorthCelestialPole, JAIPUR_LAT_DEG } from './sun';

export interface MoodPalette {
  zenith: THREE.Color;
  horizon: THREE.Color;
  fog: THREE.Color;
  sunColor: THREE.Color;
  sunIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  starOpacity: number;
  nightDomeGlow: number;
  waterSky: THREE.Color;
}

export const MOODS: Record<
  'morning' | 'noon' | 'afternoon' | 'sunset' | 'dusk' | 'night',
  MoodPalette
> = {
  morning: {
    zenith: new THREE.Color('#829ee0'),
    horizon: new THREE.Color('#f1e9de'),
    fog: new THREE.Color('#ece4d9'),
    sunColor: new THREE.Color('#ffe9cb'),
    sunIntensity: 2.55,
    hemiSky: new THREE.Color('#dce6fc'),
    hemiGround: new THREE.Color('#c0ae9d'),
    hemiIntensity: 1.08,
    starOpacity: 0,
    nightDomeGlow: 0,
    waterSky: new THREE.Color('#e0e8fa'),
  },
  noon: {
    zenith: new THREE.Color('#5674c9'),
    horizon: new THREE.Color('#ece8e0'),
    fog: new THREE.Color('#e8e4dc'),
    sunColor: new THREE.Color('#fff9ee'),
    sunIntensity: 2.85,
    hemiSky: new THREE.Color('#dce6fc'),
    hemiGround: new THREE.Color('#bfb2a2'),
    hemiIntensity: 1.15,
    starOpacity: 0,
    nightDomeGlow: 0,
    waterSky: new THREE.Color('#e2eafb'),
  },
  afternoon: {
    zenith: new THREE.Color('#5a77c5'),
    horizon: new THREE.Color('#efe4d4'),
    fog: new THREE.Color('#e8dfd1'),
    sunColor: new THREE.Color('#ffe7bf'),
    sunIntensity: 2.65,
    hemiSky: new THREE.Color('#d8e1f6'),
    hemiGround: new THREE.Color('#b5a08c'),
    hemiIntensity: 1.02,
    starOpacity: 0,
    nightDomeGlow: 0,
    waterSky: new THREE.Color('#e4dfd6'),
  },
  sunset: {
    zenith: new THREE.Color('#475c96'),
    horizon: new THREE.Color('#eac9ab'),
    fog: new THREE.Color('#dfc8b2'),
    sunColor: new THREE.Color('#ffbe86'),
    sunIntensity: 2.15,
    hemiSky: new THREE.Color('#b7bee0'),
    hemiGround: new THREE.Color('#8e6e5c'),
    hemiIntensity: 0.9,
    starOpacity: 0.16,
    nightDomeGlow: 0.25,
    waterSky: new THREE.Color('#e8cbb3'),
  },
  dusk: {
    zenith: new THREE.Color('#232d4c'),
    horizon: new THREE.Color('#5a463d'),
    fog: new THREE.Color('#3b312d'),
    sunColor: new THREE.Color('#d9a384'),
    sunIntensity: 0.9,
    hemiSky: new THREE.Color('#7085bd'),
    hemiGround: new THREE.Color('#3b302b'),
    hemiIntensity: 0.72,
    starOpacity: 0.65,
    nightDomeGlow: 0.75,
    waterSky: new THREE.Color('#6a739c'),
  },
  night: {
    zenith: new THREE.Color('#141a2b'),
    horizon: new THREE.Color('#2d2522'),
    fog: new THREE.Color('#241e1b'),
    sunColor: new THREE.Color('#9db3ec'),
    sunIntensity: 0.55,
    hemiSky: new THREE.Color('#5a72ad'),
    hemiGround: new THREE.Color('#29211d'),
    hemiIntensity: 0.65,
    starOpacity: 1.0,
    nightDomeGlow: 1.0,
    waterSky: new THREE.Color('#354063'),
  },
};

export interface LightingRig {
  skyMesh: THREE.Mesh;
  skyMaterial: THREE.ShaderMaterial;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  domeSpot: THREE.PointLight;
  starsGroup: THREE.Group;
  starMat: THREE.PointsMaterial;
  trailsGroup: THREE.Group;
  trailsMat: THREE.LineBasicMaterial;
  birdsGroup: THREE.Group;
  updateBirds: (elapsed: number) => void;
  dispose: () => void;
}

export function createLightingRig(
  scene: THREE.Scene,
  isLowQuality: boolean
): LightingRig {
  // Smooth vertical gradient sky dome
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: MOODS.morning.zenith.clone() },
      uHorizon: { value: MOODS.morning.horizon.clone() },
      uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() },
      uSunHalo: { value: new THREE.Color('#fff1d4') },
      uHaloStrength: { value: 0.32 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uSunDir;
      uniform vec3 uSunHalo;
      uniform float uHaloStrength;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uZenith, pow(h, 0.52));
        float sunAmt = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);
        col += uSunHalo * pow(sunAmt, 14.0) * uHaloStrength;
        col += uSunHalo * pow(sunAmt, 220.0) * uHaloStrength * 1.4;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(280, 32, 20), skyMaterial);
  scene.add(skyMesh);

  // Soft hemisphere sky/courtyard bounce light
  const hemiLight = new THREE.HemisphereLight(
    MOODS.morning.hemiSky.clone(),
    MOODS.morning.hemiGround.clone(),
    MOODS.morning.hemiIntensity
  );
  scene.add(hemiLight);

  // Primary shadow-casting sun light (follows real Jaipur sun on hero, then tracks day)
  const sunLight = new THREE.DirectionalLight(
    MOODS.morning.sunColor.clone(),
    MOODS.morning.sunIntensity
  );
  sunLight.castShadow = true;
  const shadowSize = isLowQuality ? 1024 : 2048;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 210;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.025;
  const frustum = 36;
  sunLight.shadow.camera.left = -frustum;
  sunLight.shadow.camera.right = frustum;
  sunLight.shadow.camera.top = frustum;
  sunLight.shadow.camera.bottom = -frustum;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Warm architectural uplight for the Samrat Yantra chhatri dome at night / hero-after-sunset
  const domeSpot = new THREE.PointLight('#ffcf96', 0, 42, 1.45);
  domeSpot.position.set(1.2, 14.5, -6.2);
  scene.add(domeSpot);

  // Crisp stars + polar star trails centered strictly on Jaipur's North Celestial Pole!
  const pole = getNorthCelestialPole(JAIPUR_LAT_DEG);
  const poleVec = new THREE.Vector3(pole.x, pole.y, pole.z).normalize();

  const starsGroup = new THREE.Group();
  const starCount = isLowQuality ? 260 : 520;
  const starPos = new Float32Array(starCount * 3);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(rand() * 0.94 + 0.06); // upper hemisphere
    const r = 210 + rand() * 35;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#ede8df',
    size: 1.45,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  starsGroup.add(new THREE.Points(starGeo, starMat));
  scene.add(starsGroup);

  // Concentric star trails aligned precisely perpendicular to the North Celestial Pole axis
  const trailsGroup = new THREE.Group();
  trailsGroup.position.set(0, 14, -10);
  trailsGroup.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 0, 1),
    poleVec
  );
  const trailsMat = new THREE.LineBasicMaterial({
    color: '#cfd8f5',
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const trailCount = isLowQuality ? 16 : 28;
  const trailGeos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < trailCount; i++) {
    const radius = 14 + rand() * 88;
    const startA = rand() * Math.PI * 2;
    const arcLen = 0.45 + rand() * 1.45;
    const segs = 28;
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= segs; s++) {
      const a = startA + (s / segs) * arcLen;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 165));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    trailGeos.push(geo);
    trailsGroup.add(new THREE.Line(geo, trailsMat));
  }
  scene.add(trailsGroup);

  // Distant silhouettes of soaring birds (gives architectural scale)
  const birdsGroup = new THREE.Group();
  const birdMat = new THREE.MeshBasicMaterial({
    color: '#382d28',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.58,
  });
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([0, 0, 0, 0.52, 0.14, -0.18, 0.12, 0, 0.14]),
      3
    )
  );
  const birds: Array<{
    root: THREE.Group;
    left: THREE.Mesh;
    right: THREE.Mesh;
    radius: number;
    speed: number;
    phase: number;
    height: number;
  }> = [];
  const birdCount = isLowQuality ? 4 : 7;
  for (let i = 0; i < birdCount; i++) {
    const root = new THREE.Group();
    const right = new THREE.Mesh(wingGeo, birdMat);
    const left = new THREE.Mesh(wingGeo, birdMat);
    left.scale.x = -1;
    root.add(left, right);
    const scale = 1.15 + rand() * 0.7;
    root.scale.setScalar(scale);
    birdsGroup.add(root);
    birds.push({
      root,
      left,
      right,
      radius: 46 + rand() * 28,
      speed: 0.045 + rand() * 0.028,
      phase: (i / birdCount) * Math.PI * 2 + rand() * 0.4,
      height: 22 + rand() * 14,
    });
  }
  scene.add(birdsGroup);

  const updateBirds = (elapsed: number) => {
    for (const b of birds) {
      const a = b.phase + elapsed * b.speed;
      const x = Math.cos(a) * b.radius;
      const z = Math.sin(a) * b.radius - 18;
      const y = b.height + Math.sin(elapsed * 0.4 + b.phase) * 1.4;
      b.root.position.set(x, y, z);
      b.root.rotation.y = -a;
      const flap = Math.sin(elapsed * 3.8 + b.phase * 4) * 0.45;
      b.left.rotation.z = -flap;
      b.right.rotation.z = flap;
    }
  };

  return {
    skyMesh,
    skyMaterial,
    sunLight,
    hemiLight,
    domeSpot,
    starsGroup,
    starMat,
    trailsGroup,
    trailsMat,
    birdsGroup,
    updateBirds,
    dispose: () => {
      skyMesh.geometry.dispose();
      skyMaterial.dispose();
      starGeo.dispose();
      starMat.dispose();
      trailGeos.forEach((g) => g.dispose());
      trailsMat.dispose();
      wingGeo.dispose();
      birdMat.dispose();
    },
  };
}
