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

/**
 * Section 3 (A5): Four carved curved Rajasthani archways with pointed kangura merlon
 * crests and shimmering water running all the way out to a front foreground basin.
 */
export function buildFourGates(materials: MaterialBank): FourGatesRig {
  const group = new THREE.Group();
  group.name = 'FourGates';
  const disposables: Array<{ dispose: () => void }> = [];

  const ao = createContactShadow(materials.contactShadowTexture, 15, 36, 0.55);
  ao.position.set(0, 0.015, 3);
  group.add(ao);

  // Extended stone water-channel plinth reaching forward toward the viewer
  const baseGeo = createBeveledBox(10.6, 0.48, 33, 0.08);
  disposables.push(baseGeo);
  const base = new THREE.Mesh(baseGeo, materials.stoneWarm);
  base.position.set(0, 0.24, 3.0);
  base.receiveShadow = true;
  base.castShadow = true;
  group.add(base);

  // Carved low channel curbs along both sides of the flowing water
  const curbGeo = createBeveledBox(0.55, 0.42, 31.8, 0.05);
  disposables.push(curbGeo);
  [-1.75, 1.75].forEach((cx) => {
    const curb = new THREE.Mesh(curbGeo, materials.stone);
    curb.position.set(cx, 0.62, 3.0);
    curb.castShadow = true;
    curb.receiveShadow = true;
    group.add(curb);
  });

  // Front square pool basin where the water pours out
  const poolFloorGeo = new THREE.BoxGeometry(3.2, 0.12, 31.4);
  disposables.push(poolFloorGeo);
  const poolFloor = new THREE.Mesh(poolFloorGeo, materials.stoneDeep);
  poolFloor.position.set(0, 0.44, 3.0);
  poolFloor.receiveShadow = true;
  group.add(poolFloor);

  // Flowing water ribbon running through Gates 1 -> 2 -> 3 -> 4 -> out to the front!
  const waterGeo = new THREE.PlaneGeometry(2.95, 30.8, 10, 48);
  waterGeo.rotateX(-Math.PI / 2);
  disposables.push(waterGeo);
  const waterMesh = new THREE.Mesh(waterGeo, materials.water);
  const waterPivot = new THREE.Group();
  waterPivot.position.set(0, 0, -12.4);
  waterMesh.position.set(0, 0.66, 15.4);
  waterPivot.add(waterMesh);
  group.add(waterPivot);

  // Single clean U-shaped Rajasthani arch contour (no self-intersecting hole at y=0!)
  const makeGateGeo = (outerW: number, totalH: number, archW: number, archSpringY: number, archApexY: number) => {
    const s = new THREE.Shape();
    const hw = outerW / 2;
    const ahw = archW / 2;
    s.moveTo(-hw, 0);
    s.lineTo(-ahw, 0);
    s.lineTo(-ahw, archSpringY);
    s.quadraticCurveTo(-ahw * 0.96, archSpringY + 0.95, -ahw * 0.48, archApexY - 0.52);
    s.quadraticCurveTo(-ahw * 0.22, archApexY - 0.22, 0, archApexY);
    s.quadraticCurveTo(ahw * 0.22, archApexY - 0.22, ahw * 0.48, archApexY - 0.52);
    s.quadraticCurveTo(ahw * 0.96, archSpringY + 0.95, ahw, archSpringY);
    s.lineTo(ahw, 0);
    s.lineTo(hw, 0);
    s.lineTo(hw, totalH);
    s.lineTo(-hw, totalH);
    s.closePath();

    const g = new THREE.ExtrudeGeometry(s, {
      depth: 1.45,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.05,
      bevelSegments: 2,
      curveSegments: 20,
    });
    g.translate(0, 0, -0.725);
    g.computeVertexNormals();
    return g;
  };

  // Pointed Rajasthani kangura merlon geometry
  const merlonShape = new THREE.Shape();
  merlonShape.moveTo(-0.34, 0);
  merlonShape.lineTo(0.34, 0);
  merlonShape.lineTo(0.34, 0.34);
  merlonShape.quadraticCurveTo(0.24, 0.58, 0, 0.86);
  merlonShape.quadraticCurveTo(-0.24, 0.58, -0.34, 0.34);
  merlonShape.closePath();
  const merlonGeo = new THREE.ExtrudeGeometry(merlonShape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 1,
    curveSegments: 8,
  });
  merlonGeo.translate(0, 0, -0.21);
  merlonGeo.computeVertexNormals();
  disposables.push(merlonGeo);

  const labels = ['01 · Intake', '02 · e-KYC', '03 · OCR', '04 · Face 98%'];
  const zPositions = [-9.6, -3.2, 3.2, 9.6];
  const crests: THREE.MeshStandardMaterial[] = [];

  zPositions.forEach((gz, idx) => {
    const h = 7.2 - idx * 0.25;
    const gate = new THREE.Group();
    gate.position.set(0, 0.48, gz);

    const gGeo = makeGateGeo(8.8, h, 4.6, 3.2 - idx * 0.1, 5.4 - idx * 0.15);
    disposables.push(gGeo);
    const mesh = new THREE.Mesh(gGeo, materials.stone);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    gate.add(mesh);

    // Cornflower crest strip lighting as water passes each gate
    const stripMat = materials.cornflowerAccent.clone();
    disposables.push(stripMat);
    crests.push(stripMat);
    const stripGeo = createBeveledBox(9.1, 0.22, 1.62, 0.03);
    disposables.push(stripGeo);
    const strip = new THREE.Mesh(stripGeo, stripMat);
    strip.position.y = h + 0.05;
    gate.add(strip);

    // Row of 9 pointed kangura battlements crowning every gate!
    for (let m = -4; m <= 4; m++) {
      const merlon = new THREE.Mesh(merlonGeo, m % 2 === 0 ? materials.stone : materials.cornflowerAccent);
      merlon.position.set(m * 0.94, h + 0.14, 0.48);
      merlon.castShadow = true;
      merlon.receiveShadow = true;
      gate.add(merlon);
    }

    // Small crisp carved label plate inset above the arch crown
    const pTex = createPlaqueTexture(labels[idx]);
    const pMat = new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.7 });
    const pGeo = new THREE.PlaneGeometry(3.0, 0.68);
    disposables.push(pTex, pMat, pGeo);
    const plaque = new THREE.Mesh(pGeo, pMat);
    plaque.position.set(0, h - 0.85, 0.82);
    gate.add(plaque);

    group.add(gate);
  });

  const update = (progress: number) => {
    const p = THREE.MathUtils.clamp(progress, 0.12, 1);
    waterPivot.scale.z = p;
    crests.forEach((mat, idx) => {
      const reached = p >= (idx + 0.45) / 4;
      mat.emissive.set('#5674c9');
      mat.emissiveIntensity = reached ? 0.35 : 0.0;
    });
  };

  return {
    group,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
