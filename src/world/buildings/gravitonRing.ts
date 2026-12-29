import * as THREE from 'three';
import {
  createContactShadow,
  createRingFriezeTexture,
  type MaterialBank,
} from '../materials';

export interface GravitonRig {
  group: THREE.Group;
  update: (progress: number) => void;
  dispose: () => void;
}

/**
 * Section 6 (A8): Carved stone ring with 5 real arched bays underneath, module names
 * engraved directly into the curved stone frieze (no floating boards!), 3 tenant
 * arcs on the ground, and a bright cornflower blue dome in the center.
 */
export function buildGravitonRing(materials: MaterialBank): GravitonRig {
  const group = new THREE.Group();
  group.name = 'GravitonRing';
  const disposables: Array<{ dispose: () => void }> = [];

  const ao = createContactShadow(materials.contactShadowTexture, 24, 24, 0.55);
  ao.position.y = 0.015;
  group.add(ao);

  // Subtle low circular plinth
  const plinthGeo = new THREE.CylinderGeometry(9.6, 10.0, 0.42, 64);
  disposables.push(plinthGeo);
  const plinth = new THREE.Mesh(plinthGeo, materials.stoneWarm);
  plinth.position.y = 0.21;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // 3 inlaid concentric cornflower arcs representing the 3 tenant organizations
  [3.4, 4.3, 5.2].forEach((r, idx) => {
    const arcGeo = new THREE.RingGeometry(r, r + 0.22, 48, 1, idx * 0.5, Math.PI * 1.65);
    arcGeo.rotateX(-Math.PI / 2);
    disposables.push(arcGeo);
    const arc = new THREE.Mesh(arcGeo, materials.cornflowerAccent);
    arc.position.y = 0.44;
    group.add(arc);
  });

  // Rotating colonnade drum with 5 real curved stone arch bays + engraved frieze ring
  const carousel = new THREE.Group();
  group.add(carousel);

  const ringR = 6.9;

  // Five carved curved arch wall bays (single clean U-shaped contour so arch opens cleanly!)
  const makeBayGeo = () => {
    const w = 7.4;
    const h = 4.9;
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(-2.25, 0);
    s.lineTo(-2.25, 2.35);
    s.quadraticCurveTo(-2.05, 3.9, 0, 4.2);
    s.quadraticCurveTo(2.05, 3.9, 2.25, 2.35);
    s.lineTo(2.25, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2, h);
    s.lineTo(-w / 2, h);
    s.closePath();

    const g = new THREE.ExtrudeGeometry(s, {
      depth: 1.05,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.04,
      bevelSegments: 2,
      curveSegments: 20,
    });
    g.translate(0, 0, -0.525);
    g.computeVertexNormals();
    return g;
  };
  const bayGeo = makeBayGeo();
  disposables.push(bayGeo);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const bay = new THREE.Mesh(bayGeo, materials.stone);
    bay.position.set(Math.cos(a) * (ringR - 0.35), 0.42, Math.sin(a) * (ringR - 0.35));
    bay.rotation.y = -a + Math.PI / 2;
    bay.castShadow = true;
    bay.receiveShadow = true;
    carousel.add(bay);
  }

  // Thick circular stone frieze band with the 5 module names carved/printed directly onto it!
  const friezeTex = createRingFriezeTexture(['LOS', 'LMS', 'Accounting', 'Admin', 'Dedupe']);
  const friezeMat = new THREE.MeshStandardMaterial({
    map: friezeTex,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const friezeGeo = new THREE.CylinderGeometry(ringR + 0.55, ringR + 0.55, 1.55, 72, 1, true);
  disposables.push(friezeTex, friezeMat, friezeGeo);
  const frieze = new THREE.Mesh(friezeGeo, friezeMat);
  frieze.position.y = 6.08;
  frieze.castShadow = true;
  frieze.receiveShadow = true;
  carousel.add(frieze);

  // Inner backing cylinder ring + solid stone cornice cap & base molding
  const innerRingGeo = new THREE.CylinderGeometry(ringR - 0.55, ringR - 0.55, 1.55, 72, 1, true);
  const capRingGeo = new THREE.RingGeometry(ringR - 0.65, ringR + 0.72, 72);
  capRingGeo.rotateX(-Math.PI / 2);
  const brassBandGeo = new THREE.TorusGeometry(ringR + 0.56, 0.09, 10, 72);
  brassBandGeo.rotateX(Math.PI / 2);
  disposables.push(innerRingGeo, capRingGeo, brassBandGeo);

  const innerRing = new THREE.Mesh(innerRingGeo, materials.stoneWarm);
  innerRing.position.y = 6.08;
  innerRing.material = materials.stoneWarm;
  const innerMat = materials.stoneWarm.clone();
  innerMat.side = THREE.BackSide;
  disposables.push(innerMat);
  innerRing.material = innerMat;

  const topCap = new THREE.Mesh(capRingGeo, materials.stone);
  topCap.position.y = 6.86;
  const botCap = new THREE.Mesh(capRingGeo, materials.stoneWarm);
  botCap.rotation.x = Math.PI;
  botCap.position.y = 5.3;

  const brassTop = new THREE.Mesh(brassBandGeo, materials.brass);
  brassTop.position.y = 6.86;
  carousel.add(innerRing, topCap, botCap, brassTop);

  // Central bright cornflower blue dome pavilion inside the colonnade ring
  const drumGeo = new THREE.CylinderGeometry(2.35, 2.55, 1.75, 28);
  const domePts = [
    new THREE.Vector2(0.0, 2.65),
    new THREE.Vector2(0.45, 2.45),
    new THREE.Vector2(1.15, 2.05),
    new THREE.Vector2(1.85, 1.42),
    new THREE.Vector2(2.32, 0.62),
    new THREE.Vector2(2.35, 0.0),
  ];
  const domeGeo = new THREE.LatheGeometry(domePts, 32);
  const finialGeo = new THREE.SphereGeometry(0.22, 12, 10);
  disposables.push(drumGeo, domeGeo, finialGeo);

  const drum = new THREE.Mesh(drumGeo, materials.stone);
  drum.position.y = 1.3;
  drum.castShadow = true;
  drum.receiveShadow = true;
  const dome = new THREE.Mesh(domeGeo, materials.cornflowerDome);
  dome.position.y = 2.18;
  dome.castShadow = true;
  dome.receiveShadow = true;
  const finial = new THREE.Mesh(finialGeo, materials.brass);
  finial.position.y = 4.95;
  group.add(drum, dome, finial);

  const update = (progress: number) => {
    carousel.rotation.y = progress * Math.PI * 1.15 - 0.55;
  };

  return {
    group,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
