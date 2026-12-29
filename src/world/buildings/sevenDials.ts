import * as THREE from 'three';
import {
  createBeveledBox,
  createContactShadow,
  createPlaqueTexture,
  type MaterialBank,
} from '../materials';
import { JAIPUR_LAT_DEG } from '../sun';

export interface SevenDialsRig {
  group: THREE.Group;
  update: (progress: number) => void;
  dispose: () => void;
}

/**
 * Section 8 (A11): Seven small equatorial sundials along a compact sculpted terrace,
 * framed close so every dial, arc, brass gnomon, and label stands out crisply.
 */
export function buildSevenDials(materials: MaterialBank): SevenDialsRig {
  const group = new THREE.Group();
  group.name = 'SevenDials';
  const disposables: Array<{ dispose: () => void }> = [];

  const ao = createContactShadow(materials.contactShadowTexture, 24, 10, 0.52);
  ao.position.set(0, 0.015, 0);
  group.add(ao);

  const terraceGeo = createBeveledBox(20.5, 0.55, 7.6, 0.07);
  disposables.push(terraceGeo);
  const terrace = new THREE.Mesh(terraceGeo, materials.stoneWarm);
  terrace.position.y = 0.275;
  terrace.receiveShadow = true;
  terrace.castShadow = true;
  group.add(terrace);

  const labels = ['Frontend', 'Backend', 'State', 'DevOps', 'Integrations', 'AI & RAG', 'Quality'];
  const phiRad = (JAIPUR_LAT_DEG * Math.PI) / 180;
  const gnomons: THREE.Group[] = [];

  const capGeo = createBeveledBox(2.05, 0.36, 2.05, 0.05);
  const arcGeo = new THREE.TorusGeometry(0.86, 0.14, 12, 32, Math.PI);
  const gnomonGeo = new THREE.ConeGeometry(0.11, 1.45, 4);
  const plaqueGeo = new THREE.PlaneGeometry(1.75, 0.58);
  disposables.push(capGeo, arcGeo, gnomonGeo, plaqueGeo);

  labels.forEach((label, i) => {
    const t = (i - 3) / 3;
    const x = t * 8.1;
    const z = Math.abs(t) * 1.1 - 0.3;
    const pedH = 1.9 + (3 - Math.abs(i - 3)) * 0.55;

    const unit = new THREE.Group();
    unit.position.set(x, 0.55, z);

    const pedGeo = createBeveledBox(1.58, pedH, 1.58, 0.05);
    disposables.push(pedGeo);
    const ped = new THREE.Mesh(pedGeo, i % 2 === 0 ? materials.stone : materials.stoneWarm);
    ped.position.y = pedH / 2;
    ped.castShadow = true;
    ped.receiveShadow = true;
    unit.add(ped);

    const cap = new THREE.Mesh(capGeo, materials.stone);
    cap.position.y = pedH + 0.18;
    cap.castShadow = true;
    cap.receiveShadow = true;
    unit.add(cap);

    const holder = new THREE.Group();
    holder.position.y = pedH + 0.98;
    holder.rotation.x = phiRad - Math.PI / 2;

    const arc = new THREE.Mesh(arcGeo, materials.cornflowerDome);
    arc.rotation.z = Math.PI;
    arc.castShadow = true;
    holder.add(arc);

    const gn = new THREE.Mesh(gnomonGeo, materials.brass);
    gn.position.set(0, 0.2, -0.32);
    gn.rotation.x = -(Math.PI / 2 - phiRad);
    gn.castShadow = true;
    holder.add(gn);

    unit.add(holder);
    gnomons.push(holder);

    const pTex = createPlaqueTexture(label);
    const pMat = new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.65 });
    disposables.push(pTex, pMat);
    const plate = new THREE.Mesh(plaqueGeo, pMat);
    plate.position.set(0, pedH * 0.58, 0.82);
    unit.add(plate);

    group.add(unit);
  });

  const update = (progress: number) => {
    gnomons.forEach((h, i) => {
      h.position.y =
        1.9 + (3 - Math.abs(i - 3)) * 0.55 + 0.98 + Math.sin(progress * Math.PI + i * 0.45) * 0.06;
    });
  };

  return {
    group,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
