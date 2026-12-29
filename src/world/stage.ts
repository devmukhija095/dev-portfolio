import * as THREE from 'three';
import { createMaterialBank } from './materials';
import { createLightingRig, MOODS, type MoodPalette } from './light';
import {
  computeJaipurSun,
  JAIPUR_LAT_DEG,
  sunDirectionFromHourAngle,
  type SunState,
} from './sun';
import { buildSamratYantra } from './buildings/samratYantra';
import { buildFourGates } from './buildings/fourGates';
import { buildRoundDial } from './buildings/roundDial';
import { buildStepwellVault } from './buildings/stepwellVault';
import { buildGravitonRing } from './buildings/gravitonRing';
import { buildRiskBowl } from './buildings/riskBowl';
import { buildSevenDials } from './buildings/sevenDials';
import { buildStonePath } from './buildings/stonePath';

interface CameraStop {
  id: string;
  mood: keyof typeof MOODS;
  sunHourAngleDeg: number; // Used for scroll-driven stops (stop 0 uses real Jaipur sun)
  sunDeclinationDeg: number;
  desktop: { pos: [number, number, number]; target: [number, number, number] };
  tablet: { pos: [number, number, number]; target: [number, number, number] };
  mobile: { pos: [number, number, number]; target: [number, number, number] };
  shadowTarget: [number, number, number];
  shadowFrustum: number;
}

/**
 * Carefully composed camera stops for desktop (1440px), tablet (820px), and mobile (390px)
 * so text panels NEVER overlap buildings:
 * - Desktop: panels sit on left/right edge; lookAt shifts opposite so monument fills clear half.
 * - Tablet/Mobile: panels sit in lower 55%; lookAt shifts down so monument sits in upper 42%.
 */
const STOPS: CameraStop[] = [
  // 0: Hero — Dev Mukhija · Great Sundial (panel LEFT on desktop)
  {
    id: 'overview',
    mood: 'morning',
    sunHourAngleDeg: -38,
    sunDeclinationDeg: 10,
    desktop: { pos: [14, 15.5, 42], target: [-6.8, 7.6, -2.5] },
    tablet: { pos: [12, 16, 52], target: [0, 1.5, -2.0] },
    mobile: { pos: [9, 19, 76], target: [0, -7.2, -2.0] },
    shadowTarget: [0, 6, 0],
    shadowFrustum: 28,
  },
  // 1: What I do — Great Sundial closer (panel LEFT on desktop)
  {
    id: 'craft',
    mood: 'morning',
    sunHourAngleDeg: -52,
    sunDeclinationDeg: 12,
    desktop: { pos: [-14, 12.2, 32], target: [-7.0, 7.8, -3.5] },
    tablet: { pos: [-12, 13.5, 40], target: [0, 1.8, -3.5] },
    mobile: { pos: [-10, 15, 52], target: [0, -4.0, -3.5] },
    shadowTarget: [0, 6, 0],
    shadowFrustum: 26,
  },
  // 2: Loan origination — Four Gates at (44, 0, -14) (panel RIGHT on desktop)
  {
    id: 'origination',
    mood: 'morning',
    sunHourAngleDeg: -42,
    sunDeclinationDeg: 12,
    desktop: { pos: [57, 13.5, 16], target: [49.5, 3.8, -14] },
    tablet: { pos: [56, 15.5, 24], target: [44, -1.5, -14] },
    mobile: { pos: [54, 18, 35], target: [44, -5.8, -14] },
    shadowTarget: [44, 2, -14],
    shadowFrustum: 24,
  },
  // 3: Loan servicing & APIs — Round Dial at (76, 0, 22) (panel LEFT on desktop)
  {
    id: 'servicing',
    mood: 'noon',
    sunHourAngleDeg: -16,
    sunDeclinationDeg: 15,
    desktop: { pos: [82, 20, 48], target: [70.2, 2.5, 22] },
    tablet: { pos: [82, 23, 54], target: [76, -3.2, 22] },
    mobile: { pos: [82, 27, 64], target: [76, -7.8, 22] },
    shadowTarget: [76, 2, 22],
    shadowFrustum: 22,
  },
  // 4: Stepwell Vault — Stepped Water Tank at (36, 0, 56) (panel RIGHT on desktop)
  {
    id: 'vault',
    mood: 'noon',
    sunHourAngleDeg: 6,
    sunDeclinationDeg: 18,
    desktop: { pos: [50, 21, 82], target: [42.0, 2.8, 56] },
    tablet: { pos: [49, 24, 88], target: [36, -3.2, 56] },
    mobile: { pos: [47, 28, 100], target: [36, -7.8, 56] },
    shadowTarget: [36, 2, 56],
    shadowFrustum: 24,
  },
  // 5: Graviton — Ring on 5 Pylons at (-40, 0, 54) (panel LEFT on desktop)
  {
    id: 'graviton',
    mood: 'afternoon',
    sunHourAngleDeg: 32,
    sunDeclinationDeg: 14,
    desktop: { pos: [-26, 13.8, 86], target: [-48.0, 4.8, 54] },
    tablet: { pos: [-28, 15.5, 92], target: [-40, -1.0, 54] },
    mobile: { pos: [-26, 17.5, 102], target: [-40, -5.2, 54] },
    shadowTarget: [-40, 3, 54],
    shadowFrustum: 24,
  },
  // 6: Business Rule Engine — Sunken Bowl at (-72, 0, 12) (panel RIGHT on desktop)
  {
    id: 'bre',
    mood: 'sunset',
    sunHourAngleDeg: 58,
    sunDeclinationDeg: 10,
    desktop: { pos: [-59, 19.5, 36], target: [-66.0, 2.6, 12] },
    tablet: { pos: [-60, 22, 43], target: [-72, -3.2, 12] },
    mobile: { pos: [-60, 26, 52], target: [-72, -7.4, 12] },
    shadowTarget: [-72, 2, 12],
    shadowFrustum: 22,
  },
  // 7: Technical skills — Seven Small Sundials at (-58, 0, -48) (panel LEFT on desktop)
  {
    id: 'skills',
    mood: 'sunset',
    sunHourAngleDeg: 68,
    sunDeclinationDeg: 8,
    desktop: { pos: [-47, 15.2, -5], target: [-68.0, 2.5, -48] },
    tablet: { pos: [-50, 15, -6], target: [-58, -2.5, -48] },
    mobile: { pos: [-50, 18, 10], target: [-58, -6.8, -48] },
    shadowTarget: [-58, 2, -48],
    shadowFrustum: 28,
  },
  // 8: Path — Stone Path & Four Lamps at (0, 0, -54) (panel LEFT on desktop)
  {
    id: 'path',
    mood: 'dusk',
    sunHourAngleDeg: 82,
    sunDeclinationDeg: 5,
    desktop: { pos: [12, 9.8, -28], target: [-5.6, 2.8, -54] },
    tablet: { pos: [11, 11.5, -22], target: [0, -1.6, -54] },
    mobile: { pos: [10, 13.5, -12], target: [0, -5.8, -54] },
    shadowTarget: [0, 2, -54],
    shadowFrustum: 28,
  },
  // 9: Contact — Great Sundial under polar star trails (panel LEFT on desktop)
  {
    id: 'contact',
    mood: 'night',
    sunHourAngleDeg: 95,
    sunDeclinationDeg: 0,
    desktop: { pos: [13, 8.6, 36], target: [-6.8, 10.6, -8.5] },
    tablet: { pos: [11, 10, 46], target: [0, 4.2, -8.0] },
    mobile: { pos: [9, 11.5, 58], target: [0, -1.8, -8.0] },
    shadowTarget: [0, 6, 0],
    shadowFrustum: 30,
  },
];

function lerpMood(a: MoodPalette, b: MoodPalette, t: number, out: MoodPalette): void {
  out.zenith.lerpColors(a.zenith, b.zenith, t);
  out.horizon.lerpColors(a.horizon, b.horizon, t);
  out.fog.lerpColors(a.fog, b.fog, t);
  out.sunColor.lerpColors(a.sunColor, b.sunColor, t);
  out.sunIntensity = THREE.MathUtils.lerp(a.sunIntensity, b.sunIntensity, t);
  out.hemiSky.lerpColors(a.hemiSky, b.hemiSky, t);
  out.hemiGround.lerpColors(a.hemiGround, b.hemiGround, t);
  out.hemiIntensity = THREE.MathUtils.lerp(a.hemiIntensity, b.hemiIntensity, t);
  out.starOpacity = THREE.MathUtils.lerp(a.starOpacity, b.starOpacity, t);
  out.nightDomeGlow = THREE.MathUtils.lerp(a.nightDomeGlow, b.nightDomeGlow, t);
  out.waterSky.lerpColors(a.waterSky, b.waterSky, t);
}

function parseForcedJaipurDate(): Date | null {
  const raw = new URLSearchParams(window.location.search).get('jaipurTime');
  if (!raw) return null;
  const iso = raw.includes('+') || raw.endsWith('Z') ? raw : `${raw}:00+05:30`;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function mountWorld(canvas: HTMLCanvasElement): Promise<boolean> {
  const params = new URLSearchParams(window.location.search);
  const dialCamMode = params.get('dialCam') === '1';
  const forcedDate = parseForcedJaipurDate();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmallDevice = window.innerWidth < 768;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: dialCamMode, // Allows pixel readback for sundial verification test
    });
  } catch {
    return false;
  }

  let currentPixelRatio = Math.min(window.devicePixelRatio || 1, isSmallDevice ? 1.5 : 2);
  renderer.setPixelRatio(currentPixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const fog = new THREE.Fog('#eae2d7', 72, 225);
  scene.fog = fog;
  scene.background = new THREE.Color('#ede8df');

  const camera = new THREE.PerspectiveCamera(
    38,
    window.innerWidth / window.innerHeight,
    0.5,
    460
  );

  const materials = createMaterialBank();
  const lighting = createLightingRig(scene, isSmallDevice);

  // Expansive ashlar stone courtyard ground
  const groundGeo = new THREE.PlaneGeometry(360, 360);
  groundGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(groundGeo, materials.plaza);
  ground.receiveShadow = true;
  scene.add(ground);

  // Distant subtle perimeter horizon balustrade ring so the world reads like a Jaipur terrace
  const ringWallGeo = new THREE.CylinderGeometry(128, 128, 2.2, 64, 1, true);
  const ringWallMat = materials.stoneDeep.clone();
  ringWallMat.side = THREE.BackSide;
  const ringWall = new THREE.Mesh(ringWallGeo, ringWallMat);
  ringWall.position.y = 1.1;
  scene.add(ringWall);

  // Construct all 8 monumental observatory structures
  const samrat = buildSamratYantra(materials);
  scene.add(samrat.group);

  const fourGates = buildFourGates(materials);
  fourGates.group.position.set(44, 0, -14);
  scene.add(fourGates.group);

  const roundDial = buildRoundDial(materials);
  roundDial.group.position.set(76, 0, 22);
  scene.add(roundDial.group);

  const stepwell = buildStepwellVault(materials);
  stepwell.group.position.set(36, 0, 56);
  scene.add(stepwell.group);

  const graviton = buildGravitonRing(materials);
  graviton.group.position.set(-40, 0, 54);
  scene.add(graviton.group);

  const riskBowl = buildRiskBowl(materials);
  riskBowl.group.position.set(-72, 0, 12);
  scene.add(riskBowl.group);

  const sevenDials = buildSevenDials(materials);
  sevenDials.group.position.set(-58, 0, -48);
  scene.add(sevenDials.group);

  const stonePath = buildStonePath(materials);
  stonePath.group.position.set(0, 0, -54);
  scene.add(stonePath.group);

  // Section progress tracking (continuous 0..9 float across scroll height)
  const sections = Array.from(
    document.querySelectorAll<HTMLElement>('section.chapter[data-stop]')
  );

  const getScrollStop = (): number => {
    if (sections.length < 2) return 0;
    const probe = window.scrollY + window.innerHeight * 0.48;
    const tops = sections.map((s) => s.offsetTop + s.offsetHeight * 0.45);
    if (probe <= tops[0]) return 0;
    for (let i = 0; i < tops.length - 1; i++) {
      if (probe >= tops[i] && probe <= tops[i + 1]) {
        const t = (probe - tops[i]) / Math.max(1, tops[i + 1] - tops[i]);
        return i + t;
      }
    }
    return tops.length - 1;
  };

  let targetStop = getScrollStop();
  let smoothStop = targetStop;

  const getBreakpoint = () => {
    const w = window.innerWidth;
    if (w >= 1024) return 'desktop';
    if (w >= 680) return 'tablet';
    return 'mobile';
  };

  const blendedMood: MoodPalette = {
    zenith: new THREE.Color(),
    horizon: new THREE.Color(),
    fog: new THREE.Color(),
    sunColor: new THREE.Color(),
    sunIntensity: 2.5,
    hemiSky: new THREE.Color(),
    hemiGround: new THREE.Color(),
    hemiIntensity: 1.0,
    starOpacity: 0,
    nightDomeGlow: 0,
    waterSky: new THREE.Color(),
  };

  const tmpPos = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();
  const tmpPosA = new THREE.Vector3();
  const tmpPosB = new THREE.Vector3();
  const tmpTargetA = new THREE.Vector3();
  const tmpTargetB = new THREE.Vector3();
  const tmpShadowTarget = new THREE.Vector3();
  const tmpSunDir = new THREE.Vector3();
  const tmpRealDir = new THREE.Vector3();
  const tmpScrollDir = new THREE.Vector3();

  let realSun: SunState = computeJaipurSun(forcedDate ?? new Date());
  let lastSunCheckMs = performance.now();

  // Optional clean orthographic-style overhead view for exact sundial shadow measurement
  const applyDialCam = () => {
    camera.position.set(0, 26, 22);
    camera.lookAt(0, 6.2, -1.2);
  };

  const applyFrame = (elapsed: number, stopVal: number) => {
    const idx = Math.min(STOPS.length - 2, Math.max(0, Math.floor(stopVal)));
    const frac = THREE.MathUtils.clamp(stopVal - idx, 0, 1);
    const ease = frac * frac * (3 - 2 * frac);

    const stopA = STOPS[idx];
    const stopB = STOPS[idx + 1];
    const bp = getBreakpoint();

    if (dialCamMode) {
      applyDialCam();
    } else {
      tmpPosA.set(...stopA[bp].pos);
      tmpPosB.set(...stopB[bp].pos);
      tmpTargetA.set(...stopA[bp].target);
      tmpTargetB.set(...stopB[bp].target);
      tmpPos.lerpVectors(tmpPosA, tmpPosB, ease);
      tmpTarget.lerpVectors(tmpTargetA, tmpTargetB, ease);
      camera.position.copy(tmpPos);
      camera.lookAt(tmpTarget);
    }

    // Shadow frustum follows current monument for razor-sharp shadows everywhere
    tmpShadowTarget.set(
      THREE.MathUtils.lerp(stopA.shadowTarget[0], stopB.shadowTarget[0], ease),
      THREE.MathUtils.lerp(stopA.shadowTarget[1], stopB.shadowTarget[1], ease),
      THREE.MathUtils.lerp(stopA.shadowTarget[2], stopB.shadowTarget[2], ease)
    );
    const frustum = THREE.MathUtils.lerp(stopA.shadowFrustum, stopB.shadowFrustum, ease);
    if (Math.abs(lighting.sunLight.shadow.camera.right - frustum) > 0.25) {
      lighting.sunLight.shadow.camera.left = -frustum;
      lighting.sunLight.shadow.camera.right = frustum;
      lighting.sunLight.shadow.camera.top = frustum;
      lighting.sunLight.shadow.camera.bottom = -frustum;
      lighting.sunLight.shadow.camera.updateProjectionMatrix();
    }

    // Refresh real Jaipur sun every 30s unless locked via ?jaipurTime=
    if (!forcedDate && performance.now() - lastSunCheckMs > 30_000) {
      realSun = computeJaipurSun(new Date());
      lastSunCheckMs = performance.now();
    }

    // Blend mood: real-time Jaipur hero vs scroll-driven journey
    const heroMoodKey: keyof typeof MOODS = !realSun.isDaylight
      ? 'night'
      : realSun.altitudeDeg < 14
        ? 'sunset'
        : realSun.altitudeDeg > 48
          ? 'noon'
          : 'morning';

    const moodA = idx === 0 ? MOODS[heroMoodKey] : MOODS[stopA.mood];
    const moodB = MOODS[stopB.mood];
    lerpMood(moodA, moodB, ease, blendedMood);

    // Lift soft sky fill gently when real morning/evening sun is low so stone stays luminous
    if (stopVal < 0.8 && realSun.isDaylight && realSun.altitudeDeg < 22) {
      const lift = (1 - realSun.altitudeDeg / 22) * (1 - stopVal / 0.8);
      blendedMood.hemiIntensity += lift * 0.42;
      blendedMood.sunIntensity = Math.max(blendedMood.sunIntensity, 2.15);
    }

    // Sun direction: strictly astronomical Jaipur sun on hero (stop 0), scroll sun beyond
    const heroBlend = THREE.MathUtils.clamp(1 - stopVal, 0, 1);
    const sDir = sunDirectionFromHourAngle(
      THREE.MathUtils.lerp(stopA.sunHourAngleDeg, stopB.sunHourAngleDeg, ease),
      THREE.MathUtils.lerp(stopA.sunDeclinationDeg, stopB.sunDeclinationDeg, ease),
      JAIPUR_LAT_DEG
    );
    tmpScrollDir.set(sDir.x, Math.max(0.18, sDir.y), sDir.z).normalize();

    if (realSun.isDaylight) {
      tmpRealDir.set(realSun.direction.x, Math.max(0.06, realSun.direction.y), realSun.direction.z).normalize();
    } else {
      // Soft high moonlight at night so dome silhouette stays cleanly sculpted
      tmpRealDir.set(-0.35, 0.72, 0.58).normalize();
    }

    tmpSunDir.lerpVectors(tmpScrollDir, tmpRealDir, heroBlend).normalize();
    if (dialCamMode && realSun.isDaylight) {
      tmpSunDir.set(realSun.direction.x, realSun.direction.y, realSun.direction.z).normalize();
    }

    lighting.sunLight.target.position.copy(tmpShadowTarget);
    lighting.sunLight.position.copy(tmpShadowTarget).addScaledVector(tmpSunDir, 95);
    lighting.sunLight.color.copy(blendedMood.sunColor);
    lighting.sunLight.intensity = blendedMood.sunIntensity;

    lighting.hemiLight.color.copy(blendedMood.hemiSky);
    lighting.hemiLight.groundColor.copy(blendedMood.hemiGround);
    lighting.hemiLight.intensity = blendedMood.hemiIntensity;

    lighting.skyMaterial.uniforms.uZenith.value.copy(blendedMood.zenith);
    lighting.skyMaterial.uniforms.uHorizon.value.copy(blendedMood.horizon);
    lighting.skyMaterial.uniforms.uSunDir.value.copy(tmpSunDir);
    lighting.skyMaterial.uniforms.uHaloStrength.value =
      blendedMood.starOpacity > 0.5 ? 0.08 : 0.34;

    fog.color.copy(blendedMood.fog);
    scene.background = blendedMood.fog;

    // Night stars + polar star trails spinning around the North Celestial Pole
    lighting.starMat.opacity = blendedMood.starOpacity * 0.9;
    lighting.trailsMat.opacity = THREE.MathUtils.clamp((stopVal - 7.8) / 1.0, 0, 1) * 0.62 +
      (stopVal < 0.7 && !realSun.isDaylight ? (1 - stopVal / 0.7) * 0.28 : 0);
    if (!reducedMotion) {
      lighting.trailsGroup.rotation.z = elapsed * 0.015;
    }

    // Lit cornflower dome spotlight during dusk/night/night-hero
    lighting.domeSpot.intensity = blendedMood.nightDomeGlow * 48;

    // Animated water ripples & dynamic sky reflection
    if (!reducedMotion) {
      materials.water.uniforms.uTime.value = elapsed;
    }
    materials.water.uniforms.uSkyColor.value.copy(blendedMood.waterSky);

    // Subtle birds far behind monuments
    lighting.birdsGroup.visible = blendedMood.starOpacity < 0.45 && !dialCamMode;
    if (!reducedMotion) {
      lighting.updateBirds(elapsed);
    }

    // Section-specific architectural motion from Plan §4
    const gatesProg = THREE.MathUtils.clamp((stopVal - 1.35) / 0.9, 0.08, 1);
    fourGates.update(gatesProg);

    const dialProg = THREE.MathUtils.clamp((stopVal - 2.35) / 1.1, 0, 1);
    roundDial.update(dialProg);

    const vaultProg = THREE.MathUtils.clamp((stopVal - 3.35) / 0.95, 0, 1);
    stepwell.update(vaultProg);

    const gravitonProg = THREE.MathUtils.clamp((stopVal - 4.35) / 1.1, 0, 1);
    graviton.update(gravitonProg, camera.position);

    const breProg = THREE.MathUtils.clamp((stopVal - 5.35) / 1.1, 0, 1);
    riskBowl.update(breProg);

    const skillsProg = THREE.MathUtils.clamp((stopVal - 6.35) / 1.1, 0, 1);
    sevenDials.update(skillsProg);

    const pathProg = THREE.MathUtils.clamp((stopVal - 7.3) / 1.0, 0.08, 1);
    stonePath.update(pathProg);
  };

  // Mark body ready so CSS swaps from static fallback to live 3D canvas
  document.body.classList.add('has-webgl');
  canvas.classList.add('is-ready');

  const onResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (reducedMotion) {
      applyFrame(0, targetStop);
      renderer.render(scene, camera);
    }
  };
  const onScroll = () => {
    targetStop = getScrollStop();
    if (reducedMotion) {
      smoothStop = targetStop;
      applyFrame(0, smoothStop);
      renderer.render(scene, camera);
    }
  };

  window.addEventListener('resize', onResize);
  window.addEventListener('scroll', onScroll, { passive: true });

  // Expose minimal read-only telemetry hook for automated sundial & camera tests
  (window as unknown as Record<string, unknown>).__OBSERVATORY__ = {
    getSunState: () => realSun,
    setStop: (s: number) => {
      targetStop = s;
      smoothStop = s;
      applyFrame(0, s);
      renderer.render(scene, camera);
    },
    setJaipurTime: (isoLocal: string) => {
      const parsed = new Date(
        isoLocal.includes('+') || isoLocal.endsWith('Z')
          ? isoLocal
          : `${isoLocal}:00+05:30`
      );
      if (!Number.isNaN(parsed.getTime())) {
        realSun = computeJaipurSun(parsed);
        applyFrame(0, smoothStop);
        renderer.render(scene, camera);
      }
      return realSun;
    },
    getFrameInfo: () => ({
      camera: camera.position.toArray(),
      stop: smoothStop,
      pixelRatio: currentPixelRatio,
    }),
    projectSamratShadowCheck: (hourAngleDeg: number, bandOffset = 0.65) => {
      // Computes exact expected pixel coordinate of the shadow ray on the clear quadrant marble band
      const phi = (JAIPUR_LAT_DEG * Math.PI) / 180;
      const hRad = (hourAngleDeg * Math.PI) / 180;
      const originX = hourAngleDeg < 0 ? -1.25 : 1.25;
      const R = 7.9;
      const Px = 0;
      const Py = Math.sin(phi);
      const Pz = -Math.cos(phi);
      const sx = originX + R * Math.sin(hRad) + bandOffset * Px;
      const sy = 8.6 - R * Math.cos(hRad) * Math.cos(phi) + bandOffset * Py;
      const sz = 0 - R * Math.cos(hRad) * Math.sin(phi) + bandOffset * Pz;
      const v = new THREE.Vector3(sx, sy, sz).project(camera);
      return {
        world: [sx, sy, sz],
        ndc: [v.x, v.y, v.z],
        px: [
          ((v.x + 1) / 2) * window.innerWidth,
          ((-v.y + 1) / 2) * window.innerHeight,
        ],
      };
    },
  };

  // Initial synchronous frame
  applyFrame(0, smoothStop);
  renderer.render(scene, camera);

  // Rolling frame-time check to step down pixel ratio gently on slow devices
  let rafId = 0;
  let startMs = performance.now();
  let lastMs = startMs;
  let frameSamples = 0;
  let frameSum = 0;
  let qualityDropped = false;

  const tick = () => {
    const now = performance.now();
    const dt = now - lastMs;
    lastMs = now;
    const elapsed = (now - startMs) / 1000;

    if (!qualityDropped && dt > 0 && dt < 200) {
      frameSum += dt;
      frameSamples++;
      if (frameSamples === 45) {
        const avg = frameSum / frameSamples;
        if (avg > 24 && currentPixelRatio > 1.05) {
          currentPixelRatio = 1.0;
          renderer.setPixelRatio(currentPixelRatio);
          qualityDropped = true;
        }
      }
    }

    smoothStop += (targetStop - smoothStop) * 0.085;
    applyFrame(elapsed, smoothStop);
    renderer.render(scene, camera);

    if (!reducedMotion) {
      rafId = requestAnimationFrame(tick);
    }
  };

  if (!reducedMotion) {
    rafId = requestAnimationFrame(tick);
  }

  // Clean up listener hooks on page unload
  window.addEventListener(
    'pagehide',
    () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      samrat.dispose();
      fourGates.dispose();
      roundDial.dispose();
      stepwell.dispose();
      graviton.dispose();
      riskBowl.dispose();
      sevenDials.dispose();
      stonePath.dispose();
      lighting.dispose();
      materials.dispose();
      groundGeo.dispose();
      ringWallGeo.dispose();
      ringWallMat.dispose();
      renderer.dispose();
    },
    { once: true }
  );

  return true;
}
