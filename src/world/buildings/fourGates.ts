import * as THREE from 'three';
import {
  createBeveledBox,
  createContactShadow,
  createPlaqueTexture,
  type MaterialBank,
} from '../materials';

export interface FourGatesRig {
  group: THREE.Group;
  update: (progress: number) => void;
  dispose: () => void;
}

/** Section 3: Four carved stone gateway arches with water flowing through sequentially. */
export function buildFourGates(materials: MaterialBank): FourGatesRig {
  const group = new THREE.Group();
  group.name = 'FourGates';
  const disposables: Array<{ dispose: () => void }> = [];

  const ao = createContactShadow(materials.contactShadowTexture, 14, 28, 0.65);
  ao.position.set(0, 0.02, 0);
  group.add(ao);

  // Long stone channel plinth
  const baseGeo = createBeveledBox(9.8, 0.55, 25, 0.08);
  disposables.push(baseGeo);
  const base = new THREE.Mesh(baseGeo, materials.stoneWarm);
  base.position.set(0, 0.275, 0);
  base.receiveShadow = true;
  base.castShadow = true;
  group.add(base);

  // Recessed central water channel bed
  const bedGeo = new THREE.BoxGeometry(2.8, 0.12, 23.2);
  disposables.push(bedGeo);
  const bed = new THREE.Mesh(bedGeo, materials.stoneDeep);
  bed.position.set(0, 0.52, 0);
  bed.receiveShadow = true;
  group.add(bed);

  // Sequential animated water ribbon inside the channel
  const waterGeo = new THREE.PlaneGeometry(2.4, 22.8, 8, 42);
  waterGeo.rotateX(-Math.PI / 2);
  disposables.push(waterGeo);
  const waterMesh = new THREE.Mesh(waterGeo, materials.water);
  waterMesh.position.set(0, 0.68, 0);
  // Clip using scale along Z so water flows visibly through Gates 1 -> 2 -> 3 -> 4
  const waterPivot = new THREE.Group();
  waterPivot.position.set(0, 0, -11.4);
  waterMesh.position.set(0, 0.68, 11.4);
  waterPivot.add(waterMesh);
  group.add(waterPivot);

  const labels = ['01 · Intake', '02 · e-KYC', '03 · OCR', '04 · Face 98%'];
  const gates: THREE.Mesh[] = [];
  const zPositions = [-8.4, -2.8, 2.8, 8.4];

  zPositions.forEach((gz, idx) => {
    const gate = new THREE.Group();
    gate.position.set(0, 0.55, gz);

    // Side piers
    const pierGeo = createBeveledBox(1.45, 5.8 - idx * 0.25, 1.3, 0.06);
    disposables.push(pierGeo);
    [-3.1, 3.1].forEach((px) => {
      const pier = new THREE.Mesh(pierGeo, materials.stone);
      pier.position.set(px, (5.8 - idx * 0.25) / 2, 0);
      pier.castShadow = true;
      pier.receiveShadow = true;
      gate.add(pier);
    });

    // Lintel beam with bevel
    const beamH = 1.25;
    const beamGeo = createBeveledBox(8.2, beamH, 1.55, 0.07);
    disposables.push(beamGeo);
    const beam = new THREE.Mesh(beamGeo, materials.stone);
    beam.position.set(0, 5.8 - idx * 0.25 + beamH / 2 - 0.1, 0);
    beam.castShadow = true;
    beam.receiveShadow = true;
    gate.add(beam);

    // Cornflower crest strip lighting as water passes each gate
    const stripGeo = createBeveledBox(5.6, 0.22, 1.62, 0.03);
    disposables.push(stripGeo);
    const stripMat = materials.cornflowerAccent.clone();
    disposables.push(stripMat);
    const strip = new THREE.Mesh(stripGeo, stripMat);
    strip.position.set(0, 5.8 - idx * 0.25 + beamH + 0.02, 0);
    gate.add(strip);
    gates.push(strip);

    // Subtle crisp step plaque on the gate front
    const pTex = createPlaqueTexture(labels[idx]);
    const pMat = new THREE.MeshStandardMaterial({
      map: pTex,
      roughness: 0.72,
    });
    const pGeo = new THREE.PlaneGeometry(3.2, 0.76);
    disposables.push(pTex, pMat, pGeo);
    const plaque = new THREE.Mesh(pGeo, pMat);
    plaque.position.set(0, 5.8 - idx * 0.25 + beamH / 2 - 0.1, 0.8);
    gate.add(plaque);

    group.add(gate);
  });

  const update = (progress: number) => {
    const p = THREE.MathUtils.clamp(progress, 0.08, 1);
    waterPivot.scale.z = p;
    gates.forEach((strip, idx) => {
      const m = strip.material as THREE.MeshStandardMaterial;
      const reached = p >= (idx + 0.45) / 4;
      m.emissive.set('#5674c9');
      m.emissiveIntensity = reached ? 0.35 : 0.0;
    });
  };

  return {
    group,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
