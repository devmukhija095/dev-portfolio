import * as THREE from 'three';
import {
  createBeveledBox,
  createContactShadow,
  type MaterialBank,
} from '../materials';

export interface StepwellRig {
  group: THREE.Group;
  update: (progress: number) => void;
  dispose: () => void;
}

/** Section 5: Chand Baori-inspired stepped water tank; water rises to the 75% brass mark and stops. */
export function buildStepwellVault(materials: MaterialBank): StepwellRig {
  const group = new THREE.Group();
  group.name = 'StepwellVault';
  const disposables: Array<{ dispose: () => void }> = [];

  const ao = createContactShadow(materials.contactShadowTexture, 24, 24, 0.65);
  ao.position.y = 0.02;
  group.add(ao);

  // Elevated terrace enclosing the stepped well so submerged tiers stay cleanly visible
  const outer = 16.5;
  const wellTopY = 5.4;

  // Four thick perimeter bastion walls framing the square water tank
  const wallDefs: Array<[number, number, number, number, number]> = [
    [outer, wellTopY, 2.2, 0, -outer / 2 + 1.1],
    [outer, wellTopY, 2.2, 0, outer / 2 - 1.1],
    [2.2, wellTopY, outer - 4.4, -outer / 2 + 1.1, 0],
    [2.2, wellTopY, outer - 4.4, outer / 2 - 1.1, 0],
  ];
  wallDefs.forEach(([w, h, d, x, z]) => {
    const g = createBeveledBox(w, h, d, 0.08);
    disposables.push(g);
    const m = new THREE.Mesh(g, materials.stoneWarm);
    m.position.set(x, h / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  });

  // Floor slab inside tank
  const floorGeo = new THREE.BoxGeometry(outer - 4.2, 0.5, outer - 4.2);
  disposables.push(floorGeo);
  const floor = new THREE.Mesh(floorGeo, materials.stoneDeep);
  floor.position.y = 0.25;
  floor.receiveShadow = true;
  group.add(floor);

  // Concentric descending stepwell ledges visible both above AND beneath the translucent water!
  const tiers = 6;
  for (let i = 0; i < tiers; i++) {
    const y = 0.8 + i * 0.72;
    const span = 12.1 - (tiers - 1 - i) * 0.78;
    const inner = span - 0.9;
    const segs: Array<[number, number, number, number]> = [
      [span, 0.65, 0, -inner / 2],
      [span, 0.65, 0, inner / 2],
      [0.65, span - 1.3, -inner / 2, 0],
      [0.65, span - 1.3, inner / 2, 0],
    ];
    segs.forEach(([w, d, sx, sz]) => {
      const sg = createBeveledBox(w, 0.62, d, 0.04);
      disposables.push(sg);
      const sm = new THREE.Mesh(sg, i % 2 === 0 ? materials.stone : materials.stoneWarm);
      sm.position.set(sx, y, sz);
      sm.receiveShadow = true;
      sm.castShadow = true;
      group.add(sm);
    });
  }

  // Distinct brass 75% architectural threshold band wrapped inside the tank rim
  const maxWaterY = 0.5 + 0.75 * (wellTopY - 0.85); // 75% ceiling = ~3.91
  const markSpan = outer - 4.35;
  const markThick = 0.16;
  const marks: Array<[number, number, number, number]> = [
    [markSpan, markThick, 0, -markSpan / 2 + 0.08],
    [markSpan, markThick, 0, markSpan / 2 - 0.08],
    [markThick, markSpan, -markSpan / 2 + 0.08, 0],
    [markThick, markSpan, markSpan / 2 - 0.08, 0],
  ];
  marks.forEach(([w, d, mx, mz]) => {
    const mg = new THREE.BoxGeometry(w, 0.18, d);
    disposables.push(mg);
    const mm = new THREE.Mesh(mg, materials.brass);
    mm.position.set(mx, maxWaterY, mz);
    group.add(mm);
  });

  // Cornflower corner chhatri turrets framing the stepwell silhouette
  const cornerDist = outer / 2 - 1.1;
  [
    [-cornerDist, -cornerDist],
    [cornerDist, -cornerDist],
    [-cornerDist, cornerDist],
    [cornerDist, cornerDist],
  ].forEach(([cx, cz]) => {
    const pedGeo = createBeveledBox(1.85, 0.55, 1.85, 0.05);
    const dGeo = new THREE.SphereGeometry(0.88, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    disposables.push(pedGeo, dGeo);
    const ped = new THREE.Mesh(pedGeo, materials.stone);
    ped.position.set(cx, wellTopY + 0.275, cz);
    ped.castShadow = true;
    ped.receiveShadow = true;
    const dom = new THREE.Mesh(dGeo, materials.cornflowerDome);
    dom.position.set(cx, wellTopY + 0.55, cz);
    dom.castShadow = true;
    group.add(ped, dom);
  });

  // Translucent rising water sheet stopping cleanly at the 75% mark
  const waterGeo = new THREE.PlaneGeometry(outer - 4.45, outer - 4.45, 22, 22);
  waterGeo.rotateX(-Math.PI / 2);
  disposables.push(waterGeo);
  const water = new THREE.Mesh(waterGeo, materials.water);
  water.position.y = 1.6;
  group.add(water);

  const update = (progress: number) => {
    const clamped = THREE.MathUtils.clamp(progress, 0, 1);
    const ease = 1 - Math.pow(1 - clamped, 3);
    water.position.y = THREE.MathUtils.lerp(1.45, maxWaterY, ease);
  };

  return {
    group,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
