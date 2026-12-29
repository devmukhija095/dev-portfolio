import * as THREE from 'three';
import {
  createBeveledBox,
  createContactShadow,
  createPlaqueTexture,
  type MaterialBank,
} from '../materials';

export interface GravitonRig {
  group: THREE.Group;
  update: (progress: number, cameraPos: THREE.Vector3) => void;
  dispose: () => void;
}

/** Section 6: Ring on five pylons (LOS, LMS, Accounting, Admin, Dedupe) with 3 tenant arcs. */
export function buildGravitonRing(materials: MaterialBank): GravitonRig {
  const group = new THREE.Group();
  group.name = 'GravitonRing';
  const disposables: Array<{ dispose: () => void }> = [];

  const ao = createContactShadow(materials.contactShadowTexture, 24, 24, 0.65);
  ao.position.y = 0.02;
  group.add(ao);

  // Circular courtyard plinth
  const plinthGeo = new THREE.CylinderGeometry(10.2, 10.6, 0.55, 64);
  disposables.push(plinthGeo);
  const plinth = new THREE.Mesh(plinthGeo, materials.stoneWarm);
  plinth.position.y = 0.275;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // 3 concentric cornflower inlaid arcs representing the 3 tenant organizations
  [3.1, 4.4, 5.7].forEach((r, idx) => {
    const arcGeo = new THREE.RingGeometry(r, r + 0.28, 48, 1, idx * 0.4, Math.PI * 1.65);
    arcGeo.rotateX(-Math.PI / 2);
    disposables.push(arcGeo);
    const arc = new THREE.Mesh(arcGeo, materials.cornflowerAccent);
    arc.position.y = 0.57;
    group.add(arc);
  });

  // Rotating ring assembly on 5 monumental pylons
  const carousel = new THREE.Group();
  group.add(carousel);

  const ringGeo = new THREE.TorusGeometry(6.8, 0.58, 18, 72);
  ringGeo.rotateX(Math.PI / 2);
  disposables.push(ringGeo);
  const ring = new THREE.Mesh(ringGeo, materials.stone);
  ring.position.y = 6.9;
  ring.castShadow = true;
  ring.receiveShadow = true;
  carousel.add(ring);

  const brassRingGeo = new THREE.TorusGeometry(6.8, 0.14, 10, 72);
  brassRingGeo.rotateX(Math.PI / 2);
  disposables.push(brassRingGeo);
  const brassRing = new THREE.Mesh(brassRingGeo, materials.brass);
  brassRing.position.y = 7.45;
  carousel.add(brassRing);

  const modules = [
    ['LOS', 'Origination'],
    ['LMS', 'Servicing'],
    ['Accounting', 'Ledger'],
    ['Admin', 'RBAC'],
    ['Dedupe', 'Checks'],
  ];

  const plaques: THREE.Mesh[] = [];
  const pylonGeo = createBeveledBox(1.55, 6.1, 1.55, 0.08);
  const capGeo = createBeveledBox(1.9, 0.35, 1.9, 0.04);
  const plaqueGeo = new THREE.PlaneGeometry(3.2, 1.2);
  disposables.push(pylonGeo, capGeo, plaqueGeo);

  modules.forEach(([title, sub], i) => {
    const a = (i / 5) * Math.PI * 2;
    const px = Math.cos(a) * 6.8;
    const pz = Math.sin(a) * 6.8;

    const pylon = new THREE.Mesh(pylonGeo, materials.stone);
    pylon.position.set(px, 3.6, pz);
    pylon.rotation.y = -a;
    pylon.castShadow = true;
    pylon.receiveShadow = true;
    carousel.add(pylon);

    const cap = new THREE.Mesh(capGeo, materials.cornflowerAccent);
    cap.position.set(px, 6.65, pz);
    cap.rotation.y = -a;
    carousel.add(cap);

    // Module plaque mounted above the pylon; gently faces toward viewer
    const pTex = createPlaqueTexture(title, sub, i % 2 === 1);
    const pMat = new THREE.MeshStandardMaterial({
      map: pTex,
      roughness: 0.62,
    });
    disposables.push(pTex, pMat);
    const plaque = new THREE.Mesh(plaqueGeo, pMat);
    plaque.position.set(px, 8.75, pz);
    carousel.add(plaque);
    plaques.push(plaque);
  });

  // Central stone core representing Apache Fineract hub
  const coreGeo = new THREE.CylinderGeometry(1.15, 1.45, 2.4, 24);
  disposables.push(coreGeo);
  const core = new THREE.Mesh(coreGeo, materials.cornflowerDome);
  core.position.y = 1.75;
  core.castShadow = true;
  core.receiveShadow = true;
  group.add(core);

  const update = (progress: number, cameraPos: THREE.Vector3) => {
    carousel.rotation.y = progress * Math.PI * 1.15 - 0.35;
    plaques.forEach((p) => {
      p.lookAt(cameraPos.x, p.getWorldPosition(new THREE.Vector3()).y, cameraPos.z);
    });
  };

  return {
    group,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
