import * as THREE from 'three';
import {
  createBeveledBox,
  createGaugeTowerTexture,
  type MaterialBank,
} from '../materials';

export interface StepwellRig {
  group: THREE.Group;
  update: (progress: number) => void;
  dispose: () => void;
}

export const STEPWELL_HOLE_HALF = 7.2; // Ground hole is 14.4 × 14.4 centered on Stepwell

/**
 * Section 5 (A6): Real SUNKEN Chand Baori-style stepwell cut below y = 0, with
 * descending stone tiers, central graduated gauge tower showing 0/25/50/75/100%,
 * and translucent cornflower water rising smoothly to the 75% mark and stopping!
 */
export function buildStepwellVault(materials: MaterialBank): StepwellRig {
  const group = new THREE.Group();
  group.name = 'StepwellVault';
  const disposables: Array<{ dispose: () => void }> = [];

  const holeSize = STEPWELL_HOLE_HALF * 2; // 14.4
  const depth = 8.4; // Plunges down to y = -8.4 below ground plane!

  // Low sculpted coping parapet framing the sunken opening flush on ground
  const parapetH = 0.72;
  const pThick = 0.9;
  const pDefs: Array<[number, number, number, number]> = [
    [holeSize + pThick * 2, pThick, 0, -STEPWELL_HOLE_HALF - pThick / 2],
    [holeSize + pThick * 2, pThick, 0, STEPWELL_HOLE_HALF + pThick / 2],
    [pThick, holeSize, -STEPWELL_HOLE_HALF - pThick / 2, 0],
    [pThick, holeSize, STEPWELL_HOLE_HALF + pThick / 2, 0],
  ];
  pDefs.forEach(([w, d, x, z]) => {
    const g = createBeveledBox(w, parapetH, d, 0.06);
    disposables.push(g);
    const m = new THREE.Mesh(g, materials.stone);
    m.position.set(x, parapetH / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  });

  // Outer retaining shaft walls plunging from y = 0 down to y = -depth
  const wallDefs: Array<[number, number, number, number]> = [
    [holeSize + 1.0, 0.8, 0, -STEPWELL_HOLE_HALF - 0.35],
    [holeSize + 1.0, 0.8, 0, STEPWELL_HOLE_HALF + 0.35],
    [0.8, holeSize + 1.0, -STEPWELL_HOLE_HALF - 0.35, 0],
    [0.8, holeSize + 1.0, STEPWELL_HOLE_HALF + 0.35, 0],
  ];
  wallDefs.forEach(([w, d, x, z]) => {
    const g = new THREE.BoxGeometry(w, depth, d);
    disposables.push(g);
    const m = new THREE.Mesh(g, materials.stoneDeep);
    m.position.set(x, -depth / 2, z);
    m.receiveShadow = true;
    group.add(m);
  });

  // Solid tank floor
  const floorGeo = new THREE.BoxGeometry(holeSize + 1.0, 0.6, holeSize + 1.0);
  disposables.push(floorGeo);
  const floor = new THREE.Mesh(floorGeo, materials.stoneDeep);
  floor.position.y = -depth - 0.3;
  floor.receiveShadow = true;
  group.add(floor);

  // 7 descending concentric stone stepwell tiers visible above and through the water
  const tiers = 7;
  for (let i = 0; i < tiers; i++) {
    const topY = -i * 1.1;
    const ledgeH = 1.08;
    const span = holeSize - i * 0.96;
    const thick = 0.68;
    const half = span / 2;
    const segs: Array<[number, number, number, number]> = [
      [span, thick, 0, -half + thick / 2],
      [span, thick, 0, half - thick / 2],
      [thick, span - thick * 2, -half + thick / 2, 0],
      [thick, span - thick * 2, half - thick / 2, 0],
    ];
    segs.forEach(([w, d, sx, sz]) => {
      const sg = createBeveledBox(w, ledgeH, d, 0.04);
      disposables.push(sg);
      const sm = new THREE.Mesh(sg, i % 2 === 0 ? materials.stone : materials.stoneWarm);
      sm.position.set(sx, topY - ledgeH / 2, sz);
      sm.receiveShadow = true;
      sm.castShadow = true;
      group.add(sm);
    });
  }

  // Central masonry water-gauge tower rising from tank floor to slightly above ground level!
  const towerH = depth + 2.4;
  const gaugeTex = createGaugeTowerTexture();
  const gaugeMat = new THREE.MeshStandardMaterial({ map: gaugeTex, roughness: 0.65 });
  disposables.push(gaugeTex, gaugeMat);

  const towerGeo = new THREE.BoxGeometry(2.35, towerH, 2.35);
  disposables.push(towerGeo);
  const tower = new THREE.Mesh(towerGeo, [
    gaugeMat,
    gaugeMat,
    materials.stone,
    materials.stone,
    gaugeMat,
    gaugeMat,
  ]);
  tower.position.y = -depth + towerH / 2;
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);

  // Small cornflower dome capping the central gauge tower
  const capDomeGeo = new THREE.SphereGeometry(1.18, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  disposables.push(capDomeGeo);
  const capDome = new THREE.Mesh(capDomeGeo, materials.cornflowerDome);
  capDome.position.y = -depth + towerH;
  capDome.castShadow = true;
  group.add(capDome);

  // Brass 75% architectural rim line matching the exact 75% mark on the central tower
  const maxWaterY = -depth + 0.75 * depth; // -2.10 (75% of depth 8.4)
  const rimSpan = holeSize - 1.5;
  const brassRimGeo = new THREE.BoxGeometry(rimSpan, 0.16, 0.14);
  disposables.push(brassRimGeo);
  [
    [0, -rimSpan / 2, 0],
    [0, rimSpan / 2, 0],
    [-rimSpan / 2, 0, Math.PI / 2],
    [rimSpan / 2, 0, Math.PI / 2],
  ].forEach(([bx, bz, rot]) => {
    const m = new THREE.Mesh(brassRimGeo, materials.brass);
    m.position.set(bx, maxWaterY, bz);
    m.rotation.y = rot;
    group.add(m);
  });

  // Four slender cornflower corner turrets framing the sunk tank parapet
  const cDist = STEPWELL_HOLE_HALF + pThick / 2;
  const turretPedGeo = createBeveledBox(1.5, 0.65, 1.5, 0.05);
  const turretDomeGeo = new THREE.SphereGeometry(0.75, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  disposables.push(turretPedGeo, turretDomeGeo);
  [
    [-cDist, -cDist],
    [cDist, -cDist],
    [-cDist, cDist],
    [cDist, cDist],
  ].forEach(([cx, cz]) => {
    const p = new THREE.Mesh(turretPedGeo, materials.stone);
    p.position.set(cx, parapetH + 0.325, cz);
    p.castShadow = true;
    const d = new THREE.Mesh(turretDomeGeo, materials.cornflowerDome);
    d.position.set(cx, parapetH + 0.65, cz);
    d.castShadow = true;
    group.add(p, d);
  });

  // Translucent rippled cornflower water rising from tank floor to EXACT 75% mark and stopping!
  const waterGeo = new THREE.PlaneGeometry(holeSize - 0.5, holeSize - 0.5, 22, 22);
  waterGeo.rotateX(-Math.PI / 2);
  disposables.push(waterGeo);
  const water = new THREE.Mesh(waterGeo, materials.water);
  water.position.y = -6.2;
  group.add(water);

  const update = (progress: number) => {
    const ease = 1 - Math.pow(1 - THREE.MathUtils.clamp(progress, 0, 1), 3);
    water.position.y = THREE.MathUtils.lerp(-6.4, maxWaterY, ease);
  };

  return {
    group,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
