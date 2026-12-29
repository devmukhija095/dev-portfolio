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
 * Section 8 (NEW): Seven small equatorial sundials along a stepped Jaipur terrace,
 * matching the seven technical skill groups in the resume.
 */
export function buildSevenDials(materials: MaterialBank): SevenDialsRig {
  const group = new THREE.Group();
  group.name = 'SevenDials';
  const disposables: Array<{ dispose: () => void }> = [];

  const ao = createContactShadow(materials.contactShadowTexture, 30, 14, 0.62);
  ao.position.set(0, 0.02, 0);
  group.add(ao);

  // Curved stepped terrace plinth
  const terraceGeo = createBeveledBox(27, 0.6, 10.5, 0.08);
  disposables.push(terraceGeo);
  const terrace = new THREE.Mesh(terraceGeo, materials.stoneWarm);
  terrace.position.set(0, 0.3, 0);
  terrace.receiveShadow = true;
  terrace.castShadow = true;
  group.add(terrace);

  const groups = [
    'Frontend',
    'Backend',
    'State',
    'DevOps',
    'Integrations',
    'AI & RAG',
    'Quality',
  ];

  const phiRad = (JAIPUR_LAT_DEG * Math.PI) / 180;
  const miniGnomons: THREE.Group[] = [];

  const baseGeo = createBeveledBox(2.4, 0.45, 2.4, 0.05);
  const dialDiscGeo = new THREE.TorusGeometry(0.95, 0.14, 10, 28, Math.PI);
  const gnomonGeo = new THREE.ConeGeometry(0.12, 1.55, 4);
  const plaqueGeo = new THREE.PlaneGeometry(2.15, 0.62);
  disposables.push(baseGeo, dialDiscGeo, gnomonGeo, plaqueGeo);

  groups.forEach((label, i) => {
    const t = (i - 3) / 3; // -1 .. +1
    const x = t * 10.6;
    const z = Math.abs(t) * 1.6 - 0.5;
    const pedH = 1.6 + (3 - Math.abs(i - 3)) * 0.45;

    const dialUnit = new THREE.Group();
    dialUnit.position.set(x, 0.6, z);

    // Tall sandstone pedestal
    const pedGeo = createBeveledBox(1.75, pedH, 1.75, 0.06);
    disposables.push(pedGeo);
    const ped = new THREE.Mesh(pedGeo, i % 2 === 0 ? materials.stone : materials.stoneWarm);
    ped.position.y = pedH / 2;
    ped.castShadow = true;
    ped.receiveShadow = true;
    dialUnit.add(ped);

    // Cap plinth
    const cap = new THREE.Mesh(baseGeo, materials.stone);
    cap.position.y = pedH + 0.22;
    cap.castShadow = true;
    cap.receiveShadow = true;
    dialUnit.add(cap);

    // Small cornflower semi-circular equatorial arc tilted at Jaipur's latitude
    const arcHolder = new THREE.Group();
    arcHolder.position.y = pedH + 1.05;
    arcHolder.rotation.x = phiRad - Math.PI / 2;

    const arc = new THREE.Mesh(
      dialDiscGeo,
      i === 3 ? materials.cornflowerDome : materials.cornflowerAccent
    );
    arc.rotation.z = Math.PI;
    arc.castShadow = true;
    arcHolder.add(arc);

    // Miniature tilted brass gnomon pointing North along 26.92°
    const gn = new THREE.Mesh(gnomonGeo, materials.brass);
    gn.position.set(0, 0.2, -0.35);
    gn.rotation.x = -(Math.PI / 2 - phiRad);
    gn.castShadow = true;
    arcHolder.add(gn);

    dialUnit.add(arcHolder);
    miniGnomons.push(arcHolder);

    // Engraved label plate on the front face of each pedestal
    const pTex = createPlaqueTexture(label);
    const pMat = new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.65 });
    disposables.push(pTex, pMat);
    const plate = new THREE.Mesh(plaqueGeo, pMat);
    plate.position.set(0, pedH * 0.55, 0.9);
    dialUnit.add(plate);

    group.add(dialUnit);
  });

  const update = (progress: number) => {
    miniGnomons.forEach((holder, i) => {
      holder.position.y =
        1.6 + (3 - Math.abs(i - 3)) * 0.45 + 1.05 + Math.sin(progress * Math.PI + i * 0.5) * 0.08;
    });
  };

  return {
    group,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
