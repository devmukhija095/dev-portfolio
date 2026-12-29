import * as THREE from 'three';
import {
  createBeveledBox,
  createContactShadow,
  createPlaqueTexture,
  type MaterialBank,
} from '../materials';

export interface RiskBowlRig {
  group: THREE.Group;
  update: (progress: number) => void;
  dispose: () => void;
}

/** Section 7: Jai Prakash-inspired sunken hemisphere bowl divided into 3 risk matrices. */
export function buildRiskBowl(materials: MaterialBank): RiskBowlRig {
  const group = new THREE.Group();
  group.name = 'RiskBowl';
  const disposables: Array<{ dispose: () => void }> = [];

  const ao = createContactShadow(materials.contactShadowTexture, 24, 24, 0.65);
  ao.position.y = 0.02;
  group.add(ao);

  // Elevated terraced platform with recessed circular opening
  const outerRimGeo = new THREE.CylinderGeometry(9.6, 10.1, 3.4, 64, 1, true);
  disposables.push(outerRimGeo);
  const outerWall = new THREE.Mesh(outerRimGeo, materials.stoneWarm);
  outerWall.position.y = 1.7;
  outerWall.castShadow = true;
  outerWall.receiveShadow = true;
  group.add(outerWall);

  // Flat top annular deck around the sunken hemisphere
  const deckGeo = new THREE.RingGeometry(6.4, 9.6, 64);
  deckGeo.rotateX(-Math.PI / 2);
  disposables.push(deckGeo);
  const deck = new THREE.Mesh(deckGeo, materials.stone);
  deck.position.y = 3.4;
  deck.receiveShadow = true;
  group.add(deck);

  // Concave sunken stone bowl divided into 3 color-distinct risk sectors (Profile, Business, Financial)
  const sectorColors = ['#efeae0', '#dfe5f4', '#e3d8ca'];
  const labels = ['Profile', 'Business', 'Financial'];
  for (let s = 0; s < 3; s++) {
    const phiStart = (s / 3) * Math.PI * 2;
    const phiLen = (Math.PI * 2) / 3;
    const bowlGeo = new THREE.SphereGeometry(
      6.4,
      24,
      18,
      phiStart,
      phiLen,
      Math.PI * 0.5,
      Math.PI * 0.5
    );
    // Flip normals inward so interior concavity catches crisp sunlight & ring shadow
    const bowlMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(sectorColors[s]),
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.BackSide,
    });
    disposables.push(bowlGeo, bowlMat);
    const sector = new THREE.Mesh(bowlGeo, bowlMat);
    sector.position.y = 3.4;
    sector.receiveShadow = true;
    group.add(sector);

    // Brass radial divider rib between sectors
    const ribGeo = new THREE.TorusGeometry(6.32, 0.08, 8, 32, Math.PI * 0.5);
    disposables.push(ribGeo);
    const rib = new THREE.Mesh(ribGeo, materials.brass);
    rib.position.y = 3.4;
    rib.rotation.z = -Math.PI / 2;
    rib.rotation.y = phiStart;
    group.add(rib);

    // Sector stone label on the deck rim
    const midA = phiStart + phiLen / 2;
    const pTex = createPlaqueTexture(labels[s]);
    const pMat = new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.65 });
    const pGeo = new THREE.PlaneGeometry(2.9, 0.95);
    disposables.push(pTex, pMat, pGeo);
    const plaque = new THREE.Mesh(pGeo, pMat);
    plaque.position.set(Math.cos(midA) * 8.05, 3.45, Math.sin(midA) * 8.05);
    plaque.rotation.x = -Math.PI / 2;
    plaque.rotation.z = -midA + Math.PI / 2;
    group.add(plaque);
  }

  // Hovering shadow-casting brass ring & struts sweeping across the 3 risk matrices
  const bridge = new THREE.Group();
  bridge.position.y = 5.45;
  const hoverRingGeo = new THREE.TorusGeometry(2.55, 0.16, 12, 48);
  hoverRingGeo.rotateX(Math.PI / 2);
  disposables.push(hoverRingGeo);
  const hoverRing = new THREE.Mesh(hoverRingGeo, materials.brass);
  hoverRing.castShadow = true;
  bridge.add(hoverRing);

  // Two slender support cables / brass arms linking the ring across the bowl
  const armGeo = createBeveledBox(13.2, 0.16, 0.22, 0.02);
  disposables.push(armGeo);
  const arm = new THREE.Mesh(armGeo, materials.brass);
  arm.castShadow = true;
  bridge.add(arm);

  const hubGeo = new THREE.SphereGeometry(0.45, 16, 12);
  disposables.push(hubGeo);
  const hub = new THREE.Mesh(hubGeo, materials.cornflowerAccent);
  hub.castShadow = true;
  bridge.add(hub);
  group.add(bridge);

  const update = (progress: number) => {
    bridge.rotation.y = progress * Math.PI * 1.4 - 0.5;
    hoverRing.position.x = Math.sin(progress * Math.PI * 2) * 1.35;
  };

  return {
    group,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
