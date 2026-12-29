import * as THREE from 'three';
import {
  createBeveledBox,
  createContactShadow,
  createPlaqueTexture,
  type MaterialBank,
} from '../materials';

export interface StonePathRig {
  group: THREE.Group;
  update: (progress: number) => void;
  dispose: () => void;
}

/**
 * Section 9 (NEW): Winding dusk stone path with four milestone obelisk markers
 * whose warm lamps light up one by one as you scroll.
 */
export function buildStonePath(materials: MaterialBank): StonePathRig {
  const group = new THREE.Group();
  group.name = 'StonePath';
  const disposables: Array<{ dispose: () => void }> = [];

  const ao = createContactShadow(materials.contactShadowTexture, 18, 30, 0.55);
  ao.position.set(0, 0.02, 0);
  group.add(ao);

  // Winding carved paving slabs
  const slabGeo = createBeveledBox(4.8, 0.28, 2.8, 0.06);
  disposables.push(slabGeo);
  for (let i = 0; i < 9; i++) {
    const z = 11.5 - i * 2.9;
    const x = Math.sin(i * 0.65) * 1.45;
    const slab = new THREE.Mesh(slabGeo, i % 2 === 0 ? materials.stone : materials.stoneWarm);
    slab.position.set(x, 0.14 + i * 0.06, z);
    slab.rotation.y = Math.cos(i * 0.65) * 0.14;
    slab.receiveShadow = true;
    slab.castShadow = true;
    group.add(slab);
  }

  const milestones = [
    { year: '2021–25', title: 'SKIT', side: -1, z: 8.6 },
    { year: '2025', title: 'Concret.IO', side: 1, z: 2.9 },
    { year: '2025+', title: 'Kugelblitz', side: -1, z: -2.8 },
    { year: '2025+', title: 'Graviton', side: 1, z: -8.6 },
  ];

  const lampMats: THREE.MeshStandardMaterial[] = [];
  const lampLights: THREE.PointLight[] = [];
  const shaftGeo = createBeveledBox(1.55, 3.6, 1.55, 0.07);
  const capGeo = createBeveledBox(1.95, 0.34, 1.95, 0.04);
  const lanternGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.85, 8);
  const roofGeo = new THREE.ConeGeometry(0.75, 0.65, 8);
  const plaqueGeo = new THREE.PlaneGeometry(1.42, 0.68);
  disposables.push(shaftGeo, capGeo, lanternGeo, roofGeo, plaqueGeo);

  milestones.forEach((m, idx) => {
    const mx = m.side * 3.85;
    const baseY = 0.25 + idx * 0.14;
    const marker = new THREE.Group();
    marker.position.set(mx, baseY, m.z);

    const shaft = new THREE.Mesh(shaftGeo, materials.stoneWarm);
    shaft.position.y = 1.8;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    marker.add(shaft);

    const cap = new THREE.Mesh(capGeo, materials.stoneDeep);
    cap.position.y = 3.72;
    cap.castShadow = true;
    marker.add(cap);

    const lampMat = materials.lampGlow.clone();
    disposables.push(lampMat);
    lampMats.push(lampMat);

    const glass = new THREE.Mesh(lanternGeo, lampMat);
    glass.position.y = 4.3;
    marker.add(glass);

    const roof = new THREE.Mesh(roofGeo, materials.brass);
    roof.position.y = 5.02;
    roof.castShadow = true;
    marker.add(roof);

    // Individual soft amber pool of light illuminating each stone marker as reached
    const pt = new THREE.PointLight('#ffca82', 0, 14, 1.8);
    pt.position.set(0, 4.4, 0);
    marker.add(pt);
    lampLights.push(pt);

    const pTex = createPlaqueTexture(m.title, m.year, true);
    const pMat = new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.6 });
    disposables.push(pTex, pMat);
    const plate = new THREE.Mesh(plaqueGeo, pMat);
    plate.position.set(0, 2.15, 0.8);
    marker.add(plate);

    group.add(marker);
  });

  const update = (progress: number) => {
    lampMats.forEach((mat, i) => {
      const threshold = i / 4;
      const on = THREE.MathUtils.clamp((progress - threshold) / 0.22, 0.15, 1);
      mat.emissiveIntensity = THREE.MathUtils.lerp(0.18, 2.2, on);
      lampLights[i].intensity = THREE.MathUtils.lerp(0.2, 8.5, on);
    });
  };

  return {
    group,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
