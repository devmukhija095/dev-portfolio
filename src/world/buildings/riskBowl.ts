import * as THREE from 'three';
import {
  createBeveledBox,
  createRiskBowlTexture,
  type MaterialBank,
} from '../materials';

export interface RiskBowlRig {
  group: THREE.Group;
  update: (progress: number) => void;
  dispose: () => void;
}

export const RISK_BOWL_RADIUS = 7.0; // Exact circular hole radius cut in cashmere ground

/**
 * Section 7 (A7): Real SUNKEN Jai Prakash-inspired hemisphere bowl recessed BELOW
 * y = 0, divided into 3 color-distinct, lined sectors (Profile, Business, Financial),
 * spanned by a slender brass ring casting a moving shadow across all 3 risk matrices.
 */
export function buildRiskBowl(materials: MaterialBank): RiskBowlRig {
  const group = new THREE.Group();
  group.name = 'RiskBowl';
  const disposables: Array<{ dispose: () => void }> = [];

  const R = RISK_BOWL_RADIUS;

  // Low carved stone coping collar framing the real hole flush at y = 0
  const collarShape = new THREE.Shape();
  collarShape.absarc(0, 0, R + 1.85, 0, Math.PI * 2, false);
  const collarHole = new THREE.Path();
  collarHole.absarc(0, 0, R - 0.04, 0, Math.PI * 2, true);
  collarShape.holes.push(collarHole);
  const collarGeo = new THREE.ExtrudeGeometry(collarShape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 64,
  });
  collarGeo.rotateX(-Math.PI / 2);
  collarGeo.computeVertexNormals();
  disposables.push(collarGeo);

  const collar = new THREE.Mesh(collarGeo, materials.stone);
  collar.castShadow = true;
  collar.receiveShadow = true;
  group.add(collar);

  // Three distinct colored, coordinate-lined concave hemisphere sectors sinking to y = -R!
  const defs: Array<[string, string]> = [
    ['#efe9de', 'Profile'],
    ['#5674c9', 'Business'],
    ['#dfd0bb', 'Financial'],
  ];

  defs.forEach(([bgHex, title], s) => {
    const phiStart = (s / 3) * Math.PI * 2 + 0.3;
    const phiLen = (Math.PI * 2) / 3;
    const tex = createRiskBowlTexture(s, bgHex, title);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.BackSide,
    });
    const sectorGeo = new THREE.SphereGeometry(
      R,
      28,
      22,
      phiStart,
      phiLen,
      Math.PI * 0.5,
      Math.PI * 0.5
    );
    disposables.push(tex, mat, sectorGeo);

    const sector = new THREE.Mesh(sectorGeo, mat);
    sector.position.y = 0.05;
    sector.receiveShadow = true;
    group.add(sector);

    // Brass meridian rib clearly separating the 3 risk matrices inside the sunken bowl
    const ribGeo = new THREE.TorusGeometry(R - 0.06, 0.1, 8, 36, Math.PI * 0.5);
    disposables.push(ribGeo);
    const rib = new THREE.Mesh(ribGeo, materials.brass);
    rib.position.y = 0.05;
    rib.rotation.z = -Math.PI / 2;
    rib.rotation.y = phiStart;
    group.add(rib);
  });

  // Slender hovering brass ring & bridge arm sweeping across the sunken bowl
  const bridge = new THREE.Group();
  bridge.position.y = 2.65;

  const armGeo = createBeveledBox(R * 2 + 2.4, 0.16, 0.24, 0.02);
  const ringGeo = new THREE.TorusGeometry(2.3, 0.16, 12, 48);
  ringGeo.rotateX(Math.PI / 2);
  const nodeGeo = new THREE.SphereGeometry(0.42, 16, 12);
  disposables.push(armGeo, ringGeo, nodeGeo);

  const arm = new THREE.Mesh(armGeo, materials.brass);
  arm.castShadow = true;
  const ring = new THREE.Mesh(ringGeo, materials.brass);
  ring.castShadow = true;
  const node = new THREE.Mesh(nodeGeo, materials.cornflowerDome);
  node.castShadow = true;

  bridge.add(arm, ring, node);
  group.add(bridge);

  const update = (progress: number) => {
    bridge.rotation.y = progress * Math.PI * 1.45 - 0.4;
    ring.position.x = Math.sin(progress * Math.PI * 2) * 1.6;
  };

  return {
    group,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
