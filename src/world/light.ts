import * as THREE from 'three';
import { getNorthCelestialPole, JAIPUR_LAT_DEG } from './sun';

export interface MoodPalette {
  zenith: THREE.Color;
  horizon: THREE.Color;
  fog: THREE.Color;
  groundTint: THREE.Color;
  sunColor: THREE.Color;
  sunIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  starOpacity: number;
  nightDomeGlow: number;
  waterSky: THREE.Color;
}

/**
 * Calibrated directly for THREE.NoToneMapping so hex values match the demo palette:
 * - Sky: clear cornflower #5370c5 fading into cashmere #ede8df
 * - Night: warm espresso #382d28 (never pure black #040404)
 */
export const MOODS: Record<
  'heroDay' | 'morning' | 'noon' | 'afternoon' | 'sunset' | 'dusk' | 'night',
  MoodPalette
> = {
  heroDay: {
    zenith: new THREE.Color('#5370c5'),
    horizon: new THREE.Color('#d9e1f4'),
    fog: new THREE.Color('#e9e5de'),
    groundTint: new THREE.Color('#ede8df'),
    sunColor: new THREE.Color('#fff5e4'),
    sunIntensity: 1.85,
    hemiSky: new THREE.Color('#c8d6f6'),
    hemiGround: new THREE.Color('#cbbca8'),
    hemiIntensity: 1.15,
    starOpacity: 0,
    nightDomeGlow: 0,
    waterSky: new THREE.Color('#9db3ec'),
  },
  morning: {
    zenith: new THREE.Color('#5370c5'),
    horizon: new THREE.Color('#ede8df'),
    fog: new THREE.Color('#ede8df'),
    groundTint: new THREE.Color('#ede8df'),
    sunColor: new THREE.Color('#fff2dc'),
    sunIntensity: 1.75,
    hemiSky: new THREE.Color('#d2defa'),
    hemiGround: new THREE.Color('#cbbca8'),
    hemiIntensity: 1.18,
    starOpacity: 0,
    nightDomeGlow: 0,
    waterSky: new THREE.Color('#b6c8f2'),
  },
  noon: {
    zenith: new THREE.Color('#5370c5'),
    horizon: new THREE.Color('#e8e5e0'),
    fog: new THREE.Color('#ebe7e0'),
    groundTint: new THREE.Color('#ede8df'),
    sunColor: new THREE.Color('#fffaf2'),
    sunIntensity: 1.9,
    hemiSky: new THREE.Color('#dce6fc'),
    hemiGround: new THREE.Color('#d0c3b2'),
    hemiIntensity: 1.22,
    starOpacity: 0,
    nightDomeGlow: 0,
    waterSky: new THREE.Color('#c5d5f7'),
  },
  afternoon: {
    zenith: new THREE.Color('#5370c5'),
    horizon: new THREE.Color('#ede5d8'),
    fog: new THREE.Color('#ece5da'),
    groundTint: new THREE.Color('#ede8df'),
    sunColor: new THREE.Color('#ffecd0'),
    sunIntensity: 1.8,
    hemiSky: new THREE.Color('#d6e0f7'),
    hemiGround: new THREE.Color('#c8b6a2'),
    hemiIntensity: 1.16,
    starOpacity: 0,
    nightDomeGlow: 0,
    waterSky: new THREE.Color('#c3d0f0'),
  },
  sunset: {
    zenith: new THREE.Color('#4a61ab'),
    horizon: new THREE.Color('#e9ceb5'),
    fog: new THREE.Color('#e8d7c5'),
    groundTint: new THREE.Color('#ebe0d2'),
    sunColor: new THREE.Color('#ffd3a8'),
    sunIntensity: 1.65,
    hemiSky: new THREE.Color('#cfd5ee'),
    hemiGround: new THREE.Color('#b89d88'),
    hemiIntensity: 1.1,
    starOpacity: 0.14,
    nightDomeGlow: 0.18,
    waterSky: new THREE.Color('#e4c8b0'),
  },
  dusk: {
    zenith: new THREE.Color('#342a26'),
    horizon: new THREE.Color('#4c3d36'),
    fog: new THREE.Color('#3d312c'),
    groundTint: new THREE.Color('#5c4e46'),
    sunColor: new THREE.Color('#d8b09a'),
    sunIntensity: 0.85,
    hemiSky: new THREE.Color('#7f8eb8'),
    hemiGround: new THREE.Color('#4e4039'),
    hemiIntensity: 0.92,
    starOpacity: 0.65,
    nightDomeGlow: 0.55,
    waterSky: new THREE.Color('#5e6b91'),
  },
  night: {
    zenith: new THREE.Color('#2c231f'),
    horizon: new THREE.Color('#3f332d'),
    fog: new THREE.Color('#382d28'),
    groundTint: new THREE.Color('#4a3c36'),
    sunColor: new THREE.Color('#9fb4ea'),
    sunIntensity: 0.55,
    hemiSky: new THREE.Color('#6c7fab'),
    hemiGround: new THREE.Color('#473932'),
    hemiIntensity: 0.88,
    starOpacity: 1.0,
    nightDomeGlow: 0.85,
    waterSky: new THREE.Color('#465173'),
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
  // Luminous smooth gradient sky dome (no tone-mapping washout!)
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uZenith: { value: MOODS.heroDay.zenith.clone() },
      uHorizon: { value: MOODS.heroDay.horizon.clone() },
      uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() },
      uSunHalo: { value: new THREE.Color('#fff5e0') },
      uHaloStrength: { value: 0.16 },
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
        // Smooth steepening so upper two-thirds hold rich cornflower #5370c5
        vec3 col = mix(uHorizon, uZenith, smoothstep(0.0, 0.36, h));
        float sunAmt = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);
        col += uSunHalo * pow(sunAmt, 20.0) * uHaloStrength;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(280, 32, 20), skyMaterial);
  scene.add(skyMesh);

  const hemiLight = new THREE.HemisphereLight(
    MOODS.heroDay.hemiSky.clone(),
    MOODS.heroDay.hemiGround.clone(),
    MOODS.heroDay.hemiIntensity
  );
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(
    MOODS.heroDay.sunColor.clone(),
    MOODS.heroDay.sunIntensity
  );
  sunLight.castShadow = true;
  const shadowSize = isLowQuality ? 1024 : 2048;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 220;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.025;
  const frustum = 30;
  sunLight.shadow.camera.left = -frustum;
  sunLight.shadow.camera.right = frustum;
  sunLight.shadow.camera.top = frustum;
  sunLight.shadow.camera.bottom = -frustum;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Soft warm architectural uplight for the Samrat Yantra chhatri dome at night
  const domeSpot = new THREE.PointLight('#ffdfba', 0, 48, 1.35);
  domeSpot.position.set(1.2, 14.8, -6.5);
  scene.add(domeSpot);

  const pole = getNorthCelestialPole(JAIPUR_LAT_DEG);
  const poleVec = new THREE.Vector3(pole.x, pole.y, pole.z).normalize();

  const starsGroup = new THREE.Group();
  const starCount = isLowQuality ? 260 : 540;
  const starPos = new Float32Array(starCount * 3);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(rand() * 0.9 + 0.08);
    const r = 205 + rand() * 32;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#ede8df',
    size: 1.5,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  starsGroup.add(new THREE.Points(starGeo, starMat));
  scene.add(starsGroup);

  const trailsGroup = new THREE.Group();
  trailsGroup.position.set(0, 14, -10);
  trailsGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), poleVec);
  const trailsMat = new THREE.LineBasicMaterial({
    color: '#dce4fa',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const trailCount = isLowQuality ? 16 : 30;
  const trailGeos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < trailCount; i++) {
    const radius = 14 + rand() * 88;
    const startA = rand() * Math.PI * 2;
    const arcLen = 0.55 + rand() * 1.4;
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

  // Subtle distant soaring birds for architectural scale
  const birdsGroup = new THREE.Group();
  const birdMat = new THREE.MeshBasicMaterial({
    color: '#382d28',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.5,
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
  const birdCount = isLowQuality ? 4 : 6;
  for (let i = 0; i < birdCount; i++) {
    const root = new THREE.Group();
    const right = new THREE.Mesh(wingGeo, birdMat);
    const left = new THREE.Mesh(wingGeo, birdMat);
    left.scale.x = -1;
    root.add(left, right);
    root.scale.setScalar(1.05 + rand() * 0.55);
    birdsGroup.add(root);
    birds.push({
      root,
      left,
      right,
      radius: 42 + rand() * 24,
      speed: 0.04 + rand() * 0.025,
      phase: (i / birdCount) * Math.PI * 2 + rand() * 0.4,
      height: 22 + rand() * 12,
    });
  }
  scene.add(birdsGroup);

  const updateBirds = (elapsed: number) => {
    for (const b of birds) {
      const a = b.phase + elapsed * b.speed;
      b.root.position.set(
        Math.cos(a) * b.radius,
        b.height + Math.sin(elapsed * 0.4 + b.phase) * 1.2,
        Math.sin(a) * b.radius - 16
      );
      b.root.rotation.y = -a;
      const flap = Math.sin(elapsed * 3.8 + b.phase * 4) * 0.42;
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
