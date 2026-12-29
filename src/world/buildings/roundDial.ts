import * as THREE from 'three';
import {
  createBeveledBox,
  createContactShadow,
  createStandingDialTexture,
  type MaterialBank,
} from '../materials';

export interface RoundDialRig {
  group: THREE.Group;
  update: (progress: number) => void;
  dispose: () => void;
}

/**
 * Section 4 (A9): Standing monumental circular stone dial with 12 clean cornflower
 * blue bars arranged in a smooth descending step series (each smaller than the last).
 */
export function buildRoundDial(materials: MaterialBank): RoundDialRig {
  const group = new THREE.Group();
  group.name = 'RoundDial';
  const disposables: Array<{ dispose: () => void }> = [];

  const ao = createContactShadow(materials.contactShadowTexture, 24, 14, 0.55);
  ao.position.set(0, 0.015, 0);
  group.add(ao);

  // Clean wide beveled terrace base supporting both standing dial and 12 repayment bars
  const baseGeo = createBeveledBox(20.5, 0.6, 10.6, 0.08);
  disposables.push(baseGeo);
  const base = new THREE.Mesh(baseGeo, materials.stoneWarm);
  base.position.set(0, 0.3, 0);
  base.receiveShadow = true;
  base.castShadow = true;
  group.add(base);

  // Standing circular stone dial rising majestically on the rear plinth
  const dialGroup = new THREE.Group();
  dialGroup.position.set(-3.2, 6.2, -1.6);

  // Stone cradle feet holding the standing disc cleanly
  const footGeo = createBeveledBox(2.2, 2.2, 2.6, 0.06);
  disposables.push(footGeo);
  [-2.6, 2.6].forEach((fx) => {
    const foot = new THREE.Mesh(footGeo, materials.stone);
    foot.position.set(fx, -4.8, 0);
    foot.castShadow = true;
    foot.receiveShadow = true;
    dialGroup.add(foot);
  });

  // Solid cylindrical stone wheel
  const wheelGeo = new THREE.CylinderGeometry(5.4, 5.4, 1.35, 64);
  wheelGeo.rotateX(Math.PI / 2);
  disposables.push(wheelGeo);
  const wheel = new THREE.Mesh(wheelGeo, materials.stone);
  wheel.castShadow = true;
  wheel.receiveShadow = true;
  dialGroup.add(wheel);

  // Outer carved cornflower ring rim
  const rimGeo = new THREE.TorusGeometry(5.42, 0.22, 14, 72);
  disposables.push(rimGeo);
  const rim = new THREE.Mesh(rimGeo, materials.cornflowerAccent);
  rim.position.z = 0.66;
  dialGroup.add(rim);

  // Crisp standing clock face (1..12 numerals + radial ticks)
  const faceTex = createStandingDialTexture();
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.62 });
  const faceGeo = new THREE.CircleGeometry(5.2, 64);
  disposables.push(faceTex, faceMat, faceGeo);
  const face = new THREE.Mesh(faceGeo, faceMat);
  face.position.z = 0.7;
  face.receiveShadow = true;
  dialGroup.add(face);

  // Sweeping brass dial hand
  const handPivot = new THREE.Group();
  handPivot.position.z = 0.92;
  const handGeo = createBeveledBox(0.24, 4.1, 0.16, 0.03);
  handGeo.translate(0, 1.85, 0);
  const hubGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.35, 20);
  hubGeo.rotateX(Math.PI / 2);
  disposables.push(handGeo, hubGeo);
  const hand = new THREE.Mesh(handGeo, materials.brass);
  hand.castShadow = true;
  const hub = new THREE.Mesh(hubGeo, materials.espressoInk);
  handPivot.add(hand, hub);
  dialGroup.add(handPivot);

  group.add(dialGroup);

  // 12 crisp cornflower blue bars lined neatly beside/in front, each smaller than the last!
  const bars: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const h = 5.6 * (1 - i / 13.5) + 0.5;
    const barGeo = createBeveledBox(0.76, h, 1.35, 0.04);
    disposables.push(barGeo);
    const bar = new THREE.Mesh(barGeo, i < 12 ? materials.cornflowerDome : materials.stone);
    bar.position.set(2.3 + i * 0.64, 0.6 + h / 2, 2.75 - i * 0.14);
    // Space cleanly so all 12 read clearly from front-left!
    bar.position.x = -5.6 + i * 1.18;
    bar.position.z = 3.2;
    bar.castShadow = true;
    bar.receiveShadow = true;
    group.add(bar);
    bars.push(bar);
  }
  void bars;

  const update = (progress: number) => {
    handPivot.rotation.z = -progress * Math.PI * 1.85;
  };

  return {
    group,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
