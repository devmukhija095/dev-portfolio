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
import { buildStepwellVault, STEPWELL_HOLE_HALF } from './buildings/stepwellVault';
import { buildGravitonRing } from './buildings/gravitonRing';
import { buildRiskBowl, RISK_BOWL_RADIUS } from './buildings/riskBowl';
import { buildSevenDials } from './buildings/sevenDials';
import { buildStonePath } from './buildings/stonePath';

interface CameraStop {
  id: string;
  mood: keyof typeof MOODS;
  sunHourAngleDeg: number;
  sunDeclinationDeg: number;
  desktop: { pos: [number, number, number]; target: [number, number, number] };
  tablet: { pos: [number, number, number]; target: [number, number, number] };
  mobile: { pos: [number, number, number]; target: [number, number, number] };
  shadowTarget: [number, number, number];
  shadowFrustum: number;
}

/** Spaced 115 units apart along X with soft cashmere fog for pure one-building-per-section framing (A10). */
const STOPS: CameraStop[] = [
  // 0: Hero — monumental "Dev Mukhija" across cornflower sky, Samrat Yantra rising below/right (A2)
  {
    id: 'overview',
    mood: 'heroDay',
    sunHourAngleDeg: -38,
    sunDeclinationDeg: 10,
    desktop: { pos: [16, 11.2, 46], target: [-1.2, 11.2, -2.5] },
    tablet: { pos: [12, 12.2, 54], target: [0, 9.2, -2.0] },
    mobile: { pos: [10, 13.5, 62], target: [0, 7.6, -2.0] },
    shadowTarget: [0, 6, 0],
    shadowFrustum: 28,
  },
  // 1: What I do — Samrat Yantra arches closer (left text, right building)
  {
    id: 'craft',
    mood: 'morning',
    sunHourAngleDeg: -48,
    sunDeclinationDeg: 12,
    desktop: { pos: [-26, 9.2, 27], target: [-7.5, 6.8, -2.5] },
    tablet: { pos: [-24, 10.5, 36], target: [0, 2.2, -2.5] },
    mobile: { pos: [-22, 12, 44], target: [0, -1.8, -2.5] },
    shadowTarget: [0, 6, 0],
    shadowFrustum: 26,
  },
  // 2: Loan origination — Four Rajasthani arched gates at (115, 0, 0) (right text, left gates)
  {
    id: 'origination',
    mood: 'morning',
    sunHourAngleDeg: -42,
    sunDeclinationDeg: 12,
    desktop: { pos: [126, 9.6, 36], target: [120.5, 3.6, 1.5] },
    tablet: { pos: [126, 12.5, 42], target: [115, -1.2, 1.5] },
    mobile: { pos: [124, 15.0, 50], target: [115, -4.5, 1.5] },
    shadowTarget: [115, 2, 0],
    shadowFrustum: 28,
  },
  // 3: Loan servicing & APIs — Standing round dial & 12 blue bars at (230, 0, 0) (left text, right dial)
  {
    id: 'servicing',
    mood: 'noon',
    sunHourAngleDeg: -16,
    sunDeclinationDeg: 15,
    desktop: { pos: [238, 10.5, 30], target: [223.0, 4.4, 0] },
    tablet: { pos: [236, 12.5, 36], target: [230, -0.4, 0] },
    mobile: { pos: [234, 14.5, 44], target: [230, -4.2, 0] },
    shadowTarget: [230, 4, 0],
    shadowFrustum: 24,
  },
  // 4: Stepwell Vault — Sunk stepwell w/ central 75% tower at (345, 0, 0) (right text, left tank)
  {
    id: 'vault',
    mood: 'noon',
    sunHourAngleDeg: 10,
    sunDeclinationDeg: 18,
    desktop: { pos: [358, 16.5, 24], target: [350.5, -1.8, 0] },
    tablet: { pos: [356, 19.5, 28], target: [345, -4.8, 0] },
    mobile: { pos: [354, 22.5, 33], target: [345, -7.8, 0] },
    shadowTarget: [345, -1, 0],
    shadowFrustum: 24,
  },
  // 5: Graviton — Arched stone ring w/ engraved names & central dome at (460, 0, 0) (left text, right ring)
  {
    id: 'graviton',
    mood: 'afternoon',
    sunHourAngleDeg: 32,
    sunDeclinationDeg: 14,
    desktop: { pos: [470, 9.6, 28], target: [452.5, 3.8, 0] },
    tablet: { pos: [468, 11.8, 34], target: [460, -0.5, 0] },
    mobile: { pos: [466, 14.2, 42], target: [460, -4.0, 0] },
    shadowTarget: [460, 3, 0],
    shadowFrustum: 26,
  },
  // 6: Business Rule Engine — Sunk 3-sector hemisphere bowl at (575, 0, 0) (right text, left bowl)
  {
    id: 'bre',
    mood: 'sunset',
    sunHourAngleDeg: 52,
    sunDeclinationDeg: 12,
    desktop: { pos: [586, 16.8, 22], target: [579.8, -1.8, 0] },
    tablet: { pos: [584, 19.5, 26], target: [575, -4.8, 0] },
    mobile: { pos: [582, 22.5, 31], target: [575, -7.8, 0] },
    shadowTarget: [575, -1, 0],
    shadowFrustum: 22,
  },
  // 7: Technical skills — Seven small sundials MUCH CLOSER (A11) at (690, 0, 0) (left text, right dials)
  {
    id: 'skills',
    mood: 'sunset',
    sunHourAngleDeg: 62,
    sunDeclinationDeg: 8,
    desktop: { pos: [695, 8.2, 29.0], target: [686.2, 2.3, 0] },
    tablet: { pos: [693, 9.2, 27], target: [690, -0.8, 0] },
    mobile: { pos: [692, 11.4, 36], target: [690, -3.5, 0] },
    shadowTarget: [690, 2, 0],
    shadowFrustum: 24,
  },
  // 8: Path — Stone path & 4 warm lamps at (805, 0, 0) (left text, right path)
  {
    id: 'path',
    mood: 'dusk',
    sunHourAngleDeg: 80,
    sunDeclinationDeg: 4,
    desktop: { pos: [816, 8.8, 24], target: [799.2, 2.5, 0] },
    tablet: { pos: [815, 11.0, 29], target: [805, -0.8, 0] },
    mobile: { pos: [814, 13.0, 36], target: [805, -3.8, 0] },
    shadowTarget: [805, 2, 0],
    shadowFrustum: 28,
  },
  // 9: Contact — Great Sundial under polar star trails against espresso night sky (A1)
  {
    id: 'contact',
    mood: 'night',
    sunHourAngleDeg: 95,
    sunDeclinationDeg: 0,
    desktop: { pos: [14, 8.6, 36], target: [-6.8, 10.6, -8.5] },
    tablet: { pos: [11, 10.2, 46], target: [0, 4.5, -8.0] },
    mobile: { pos: [9, 11.8, 56], target: [0, -0.5, -8.0] },
    shadowTarget: [0, 6, 0],
    shadowFrustum: 30,
  },
];

function lerpMood(a: MoodPalette, b: MoodPalette, t: number, out: MoodPalette): void {
  out.zenith.lerpColors(a.zenith, b.zenith, t);
  out.horizon.lerpColors(a.horizon, b.horizon, t);
  out.fog.lerpColors(a.fog, b.fog, t);
  out.groundTint.lerpColors(a.groundTint, b.groundTint, t);
  out.sunColor.lerpColors(a.sunColor, b.sunColor, t);
  out.sunIntensity = THREE.MathUtils.lerp(a.sunIntensity, b.sunIntensity, t);
  out.hemiSky.lerpColors(a.hemiSky, b.hemiSky, t);
  out.hemiGround.lerpColors(a.hemiGround, b.hemiGround, t);
  out.hemiIntensity = THREE.MathUtils.lerp(a.hemiIntensity, b.hemiIntensity, t);
  out.starOpacity = THREE.MathUtils.lerp(a.starOpacity, b.starOpacity, t);
  out.nightDomeGlow = THREE.MathUtils.lerp(a.nightDomeGlow, b.nightDomeGlow, t);
  out.waterSky.lerpColors(a.waterSky, b.waterSky, t);
}

/** Build plain cashmere ground with real cutouts at StepwellVault (x=345) and RiskBowl (x=575). */
function buildHoledGround(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-220, -240);
  shape.lineTo(1060, -240);
  shape.lineTo(1060, 240);
  shape.lineTo(-220, 240);
  shape.closePath();

  // Rectangular hole for sunken Stepwell Vault at (345, 0, 0)
  const sh = STEPWELL_HOLE_HALF;
  const wellHole = new THREE.Path();
  wellHole.moveTo(345 - sh, -sh);
  wellHole.lineTo(345 + sh, -sh);
  wellHole.lineTo(345 + sh, sh);
  wellHole.lineTo(345 - sh, sh);
  wellHole.closePath();
  shape.holes.push(wellHole);

  // Circular hole for sunken Business Rule Engine hemisphere bowl at (575, 0, 0)
  const bowlHole = new THREE.Path();
  bowlHole.absarc(575, 0, RISK_BOWL_RADIUS, 0, Math.PI * 2, true);
  shape.holes.push(bowlHole);

  const geo = new THREE.ShapeGeometry(shape, 48);
  // rotateX(-PI/2): (sx, sy, 0) -> (sx, 0, -sy) — holes centered at z = 0 match strictly!
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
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
      preserveDrawingBuffer: dialCamMode,
    });
  } catch {
    return false;
  }

  let currentPixelRatio = Math.min(window.devicePixelRatio || 1, isSmallDevice ? 1.5 : 2);
  renderer.setPixelRatio(currentPixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // A1: NoToneMapping preserves true cornflower #5370c5 sky, #5674c9 dome & warm espresso #382d28 night!
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const fog = new THREE.Fog('#e6e2dc', 44, 118);
  scene.fog = fog;
  scene.background = new THREE.Color('#e6e2dc');

  const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.5, 420);

  const materials = createMaterialBank();
  const lighting = createLightingRig(scene, isSmallDevice);

  // Plain silky cashmere ground with REAL holes cut out beneath Stepwell & RiskBowl (A6, A7, A10)!
  const groundGeo = buildHoledGround();
  const ground = new THREE.Mesh(groundGeo, materials.plaza);
  ground.receiveShadow = true;
  scene.add(ground);

  // Build all 8 monuments spaced cleanly along X
  const samrat = buildSamratYantra(materials);
  scene.add(samrat.group);

  const fourGates = buildFourGates(materials);
  fourGates.group.position.set(115, 0, 0);
  scene.add(fourGates.group);

  const roundDial = buildRoundDial(materials);
  roundDial.group.position.set(230, 0, 0);
  scene.add(roundDial.group);

  const stepwell = buildStepwellVault(materials);
  stepwell.group.position.set(345, 0, 0);
  scene.add(stepwell.group);

  const graviton = buildGravitonRing(materials);
  graviton.group.position.set(460, 0, 0);
  scene.add(graviton.group);

  const riskBowl = buildRiskBowl(materials);
  riskBowl.group.position.set(575, 0, 0);
  scene.add(riskBowl.group);

  const sevenDials = buildSevenDials(materials);
  sevenDials.group.position.set(690, 0, 0);
  scene.add(sevenDials.group);

  const stonePath = buildStonePath(materials);
  stonePath.group.position.set(805, 0, 0);
  scene.add(stonePath.group);

  const sections = Array.from(document.querySelectorAll<HTMLElement>('section.chapter[data-stop]'));

  const getScrollStop = (): number => {
    if (sections.length < 2) return 0;
    const probe = window.scrollY + window.innerHeight * 0.48;
    const tops = sections.map((s) => s.offsetTop + s.offsetHeight * 0.45);
    if (probe <= tops[0]) return 0;
    for (let i = 0; i < tops.length - 1; i++) {
      if (probe >= tops[i] && probe <= tops[i + 1]) {
        return i + (probe - tops[i]) / Math.max(1, tops[i + 1] - tops[i]);
      }
    }
    return tops.length - 1;
  };

  let targetStop = getScrollStop();
  let smoothStop = targetStop;

  // C3: Subtle damped mouse parallax on desktop pointers
  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let pointerX = 0;
  let pointerY = 0;
  const onPointerMove = (e: PointerEvent) => {
    if (reducedMotion || e.pointerType !== 'mouse') return;
    pointerTargetX = (e.clientX / window.innerWidth - 0.5) * 2;
    pointerTargetY = (e.clientY / window.innerHeight - 0.5) * 2;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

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
    groundTint: new THREE.Color(),
    sunColor: new THREE.Color(),
    sunIntensity: 1.8,
    hemiSky: new THREE.Color(),
    hemiGround: new THREE.Color(),
    hemiIntensity: 1.15,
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

  const applyFrame = (elapsed: number, stopVal: number) => {
    const idx = Math.min(STOPS.length - 2, Math.max(0, Math.floor(stopVal)));
    const frac = THREE.MathUtils.clamp(stopVal - idx, 0, 1);
    const ease = frac * frac * (3 - 2 * frac);

    const stopA = STOPS[idx];
    const stopB = STOPS[idx + 1];
    const bp = getBreakpoint();

    if (dialCamMode) {
      camera.position.set(0, 26, 22);
      camera.lookAt(0, 6.2, -1.2);
    } else {
      tmpPosA.set(...stopA[bp].pos);
      tmpPosB.set(...stopB[bp].pos);
      tmpTargetA.set(...stopA[bp].target);
      tmpTargetB.set(...stopB[bp].target);
      tmpPos.lerpVectors(tmpPosA, tmpPosB, ease);
      tmpTarget.lerpVectors(tmpTargetA, tmpTargetB, ease);

      // Gentle damped pointer sway (disabled on mobile/reduced motion)
      if (!reducedMotion && bp === 'desktop') {
        tmpPos.x += pointerX * 1.15;
        tmpPos.y -= pointerY * 0.55;
      }
      camera.position.copy(tmpPos);
      camera.lookAt(tmpTarget);
    }

    // Move sky dome, stars & birds with camera X so horizon stays centered across all stops!
    const camX = camera.position.x;
    lighting.skyMesh.position.set(camX, 0, 0);
    lighting.starsGroup.position.set(camX, 0, 0);
    lighting.birdsGroup.position.set(camX, 0, 0);

    // Pure one-building-per-section isolation: hide far buildings cleanly
    const nearest = Math.round(stopVal);
    samrat.group.visible = nearest <= 1 || nearest >= 9;
    fourGates.group.visible = Math.abs(stopVal - 2) < 1.3;
    roundDial.group.visible = Math.abs(stopVal - 3) < 1.3;
    stepwell.group.visible = Math.abs(stopVal - 4) < 1.3;
    graviton.group.visible = Math.abs(stopVal - 5) < 1.3;
    riskBowl.group.visible = Math.abs(stopVal - 6) < 1.3;
    sevenDials.group.visible = Math.abs(stopVal - 7) < 1.3;
    stonePath.group.visible = Math.abs(stopVal - 8) < 1.3;

    // Shadow frustum follows current monument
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

    if (!forcedDate && performance.now() - lastSunCheckMs > 30_000) {
      realSun = computeJaipurSun(new Date());
      lastSunCheckMs = performance.now();
    }

    const heroMoodKey: keyof typeof MOODS = !realSun.isDaylight
      ? 'night'
      : realSun.altitudeDeg < 14
        ? 'sunset'
        : realSun.altitudeDeg > 52
          ? 'noon'
          : 'heroDay';

    const moodA = idx === 0 ? MOODS[heroMoodKey] : MOODS[stopA.mood];
    const moodB = MOODS[stopB.mood];
    lerpMood(moodA, moodB, ease, blendedMood);

    if (stopVal < 0.8 && realSun.isDaylight && realSun.altitudeDeg < 22) {
      const lift = (1 - realSun.altitudeDeg / 22) * (1 - stopVal / 0.8);
      blendedMood.hemiIntensity += lift * 0.35;
      blendedMood.sunIntensity = Math.max(blendedMood.sunIntensity, 1.7);
    }

    const heroBlend = THREE.MathUtils.clamp(1 - stopVal, 0, 1);
    const sDir = sunDirectionFromHourAngle(
      THREE.MathUtils.lerp(stopA.sunHourAngleDeg, stopB.sunHourAngleDeg, ease),
      THREE.MathUtils.lerp(stopA.sunDeclinationDeg, stopB.sunDeclinationDeg, ease),
      JAIPUR_LAT_DEG
    );
    tmpScrollDir.set(sDir.x, Math.max(0.24, sDir.y), sDir.z).normalize();
    if (realSun.isDaylight) {
      tmpRealDir
        .set(realSun.direction.x, Math.max(0.06, realSun.direction.y), realSun.direction.z)
        .normalize();
    } else {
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
    lighting.skyMaterial.uniforms.uHaloStrength.value = blendedMood.starOpacity > 0.5 ? 0.05 : 0.16;

    // Ground blends seamlessly into sky horizon fog (no sharp horizon wall!)
    materials.plaza.color.copy(blendedMood.groundTint);
    fog.color.copy(blendedMood.fog);
    scene.background = blendedMood.fog;

    // Stars & polar star trails around Jaipur's North Celestial Pole
    lighting.starMat.opacity = blendedMood.starOpacity * 0.85;
    lighting.trailsMat.opacity =
      THREE.MathUtils.clamp((stopVal - 8.2) / 0.8, 0, 1) * 0.65 +
      (stopVal < 0.7 && !realSun.isDaylight ? (1 - stopVal / 0.7) * 0.3 : 0);
    if (!reducedMotion) {
      lighting.trailsGroup.rotation.z = elapsed * 0.015;
    }

    lighting.domeSpot.intensity = blendedMood.nightDomeGlow * 42;

    if (!reducedMotion) {
      materials.water.uniforms.uTime.value = elapsed;
    }
    materials.water.uniforms.uSkyColor.value.copy(blendedMood.waterSky);

    lighting.birdsGroup.visible = blendedMood.starOpacity < 0.4 && !dialCamMode && stopVal < 2.2;
    if (!reducedMotion) {
      lighting.updateBirds(elapsed);
    }

    // Architectural motion per section
    fourGates.update(THREE.MathUtils.clamp((stopVal - 1.15) / 0.85, 0.25, 1));
    roundDial.update(THREE.MathUtils.clamp((stopVal - 2.35) / 1.1, 0, 1));
    stepwell.update(THREE.MathUtils.clamp((stopVal - 3.15) / 0.85, 0.15, 1));
    graviton.update(THREE.MathUtils.clamp((stopVal - 4.35) / 1.1, 0, 1));
    riskBowl.update(THREE.MathUtils.clamp((stopVal - 5.35) / 1.1, 0, 1));
    sevenDials.update(THREE.MathUtils.clamp((stopVal - 6.35) / 1.1, 0, 1));
    stonePath.update(THREE.MathUtils.clamp((stopVal - 7.3) / 1.0, 0.12, 1));
  };

  // C4: Graceful WebGL context-lost recovery (show plain page, then restore 3D automatically)
  let contextLost = false;
  const onContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    document.body.classList.remove('has-webgl');
    document.body.classList.add('no-webgl');
    canvas.classList.remove('is-ready');
  };
  const onContextRestored = () => {
    contextLost = false;
    document.body.classList.remove('no-webgl');
    document.body.classList.add('has-webgl');
    canvas.classList.add('is-ready');
    applyFrame(0, smoothStop);
    renderer.render(scene, camera);
  };
  canvas.addEventListener('webglcontextlost', onContextLost, false);
  canvas.addEventListener('webglcontextrestored', onContextRestored, false);

  document.body.classList.add('has-webgl');
  canvas.classList.add('is-ready');

  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if (reducedMotion && !contextLost) {
      applyFrame(0, targetStop);
      renderer.render(scene, camera);
    }
  };
  const onScroll = () => {
    targetStop = getScrollStop();
    if (reducedMotion && !contextLost) {
      smoothStop = targetStop;
      applyFrame(0, smoothStop);
      renderer.render(scene, camera);
    }
  };
  window.addEventListener('resize', onResize);
  window.addEventListener('scroll', onScroll, { passive: true });

  (window as unknown as Record<string, unknown>).__OBSERVATORY__ = {
    getSunState: () => realSun,
    setStop: (s: number) => {
      targetStop = s;
      smoothStop = s;
      applyFrame(0, s);
      if (!contextLost) renderer.render(scene, camera);
    },
    setJaipurTime: (isoLocal: string) => {
      const parsed = new Date(
        isoLocal.includes('+') || isoLocal.endsWith('Z') ? isoLocal : `${isoLocal}:00+05:30`
      );
      if (!Number.isNaN(parsed.getTime())) {
        realSun = computeJaipurSun(parsed);
        applyFrame(0, smoothStop);
        if (!contextLost) renderer.render(scene, camera);
      }
      return realSun;
    },
    projectSamratShadowCheck: (hourAngleDeg: number, bandOffset = 0.72) => {
      const phi = (JAIPUR_LAT_DEG * Math.PI) / 180;
      const hRad = (hourAngleDeg * Math.PI) / 180;
      const originX = hourAngleDeg < 0 ? -1.25 : 1.25;
      const R = 7.9;
      const sx = originX + R * Math.sin(hRad);
      const sy = 8.6 - R * Math.cos(hRad) * Math.cos(phi) + bandOffset * Math.sin(phi);
      const sz = 0 - R * Math.cos(hRad) * Math.sin(phi) - bandOffset * Math.cos(phi);
      const v = new THREE.Vector3(sx, sy, sz).project(camera);
      return {
        world: [sx, sy, sz],
        px: [((v.x + 1) / 2) * window.innerWidth, ((-v.y + 1) / 2) * window.innerHeight],
      };
    },
  };

  applyFrame(0, smoothStop);
  renderer.render(scene, camera);

  let rafId = 0;
  const startMs = performance.now();
  let lastMs = startMs;
  let samples = 0;
  let sum = 0;
  let dropped = false;

  const tick = () => {
    const now = performance.now();
    const dt = now - lastMs;
    lastMs = now;
    const elapsed = (now - startMs) / 1000;

    if (!dropped && dt > 0 && dt < 200) {
      sum += dt;
      samples++;
      if (samples === 45) {
        if (sum / samples > 24 && currentPixelRatio > 1.05) {
          currentPixelRatio = 1.0;
          renderer.setPixelRatio(1.0);
          dropped = true;
        }
      }
    }

    pointerX += (pointerTargetX - pointerX) * 0.06;
    pointerY += (pointerTargetY - pointerY) * 0.06;
    smoothStop += (targetStop - smoothStop) * 0.085;
    if (!contextLost) {
      applyFrame(elapsed, smoothStop);
      renderer.render(scene, camera);
    }

    if (!reducedMotion) {
      rafId = requestAnimationFrame(tick);
    }
  };

  if (!reducedMotion) {
    rafId = requestAnimationFrame(tick);
  }

  window.addEventListener(
    'pagehide',
    () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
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
      renderer.dispose();
    },
    { once: true }
  );

  return true;
}
