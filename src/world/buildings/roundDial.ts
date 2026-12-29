import * as THREE from 'three';
import {
  createBeveledBox,
  createContactShadow,
  createRoundDialFaceTexture,
  type MaterialBank,
} from '../materials';

export interface RoundDialRig {
  group: THREE.Group;
  update: (progress: number) => void;
  dispose: () => void;
}

/** Section 4: Crisp radial stone round dial with 12 tapering bars and sweeping gnomon shadow. */
export function buildRoundDial(materials: MaterialBank): RoundDialRig {
  const group = new THREE.Group();
  group.name = 'RoundDial';
  const disposables: Array<{ dispose: () => void }> = [];

  const ao = createContactShadow(materials.contactShadowTexture, 22, 22, 0.68);
  ao.position.y = 0.02;
  group.add(ao);

  // Outer stepped circular drum
  const baseGeo = new THREE.CylinderGeometry(8.9, 9.4, 0.65, 64);
  disposables.push(baseGeo);
  const base = new THREE.Mesh(baseGeo, materials.stoneWarm);
  base.position.y = 0.325;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Crisp high-res radial dial top disc (fixes blocky stretched stone texture!)
  const faceTex = createRoundDialFaceTexture();
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.65,
    metalness: 0.02,
  });
  const faceGeo = new THREE.CircleGeometry(8.75, 64);
  faceGeo.rotateX(-Math.PI / 2);
  disposables.push(faceTex, faceMat, faceGeo);
  const face = new THREE.Mesh(faceGeo, faceMat);
  face.position.y = 0.66;
  face.receiveShadow = true;
  group.add(face);

  // Low outer cornice rim
  const rimGeo = new THREE.TorusGeometry(8.65, 0.24, 14, 72);
  rimGeo.rotateX(Math.PI / 2);
  disposables.push(rimGeo);
  const rim = new THREE.Mesh(rimGeo, materials.stoneDeep);
  rim.position.y = 0.72;
  rim.castShadow = true;
  rim.receiveShadow = true;
  group.add(rim);

  // 12 stepped tapering bars representing diminishing repayment balance over 12 cycles
  const bars: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const height = 4.6 * (1 - i / 13.5) + 0.55;
    const barGeo = createBeveledBox(1.25, height, 1.85, 0.05);
    disposables.push(barGeo);
    const bar = new THREE.Mesh(
      barGeo,
      i % 3 === 0 ? materials.cornflowerAccent : materials.stone
    );
    bar.position.set(
      Math.cos(angle) * 6.45,
      0.66 + height / 2,
      Math.sin(angle) * 6.45
    );
    bar.rotation.y = -angle + Math.PI / 2;
    bar.castShadow = true;
    bar.receiveShadow = true;
    group.add(bar);
    bars.push(bar);
  }

  // Central pedestal & rotating brass sweep arm (casts moving shadow over the 12 bars)
  const hubGeo = new THREE.CylinderGeometry(1.05, 1.35, 1.4, 24);
  disposables.push(hubGeo);
  const hub = new THREE.Mesh(hubGeo, materials.stoneDeep);
  hub.position.y = 1.35;
  hub.castShadow = true;
  hub.receiveShadow = true;
  group.add(hub);

  const armPivot = new THREE.Group();
  armPivot.position.y = 2.15;
  const armGeo = createBeveledBox(0.24, 0.34, 7.6, 0.03);
  armGeo.translate(0, 0, -3.5);
  disposables.push(armGeo);
  const arm = new THREE.Mesh(armGeo, materials.brass);
  arm.castShadow = true;
  arm.receiveShadow = true;
  armPivot.add(arm);

  // Subtle shadow-blade finial
  const spireGeo = new THREE.ConeGeometry(0.32, 3.8, 12);
  disposables.push(spireGeo);
  const spire = new THREE.Mesh(spireGeo, materials.brass);
  spire.position.y = 1.9;
  spire.castShadow = true;
  armPivot.add(spire);
  group.add(armPivot);

  const update = (progress: number) => {
    armPivot.rotation.y = -progress * Math.PI * 1.85;
  };

  return {
    group,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
