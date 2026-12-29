import * as THREE from 'three';
import {
  createBeveledBox,
  createContactShadow,
  createQuadrantScaleTexture,
  type MaterialBank,
} from '../materials';
import {
  getEquatorialQ,
  getNorthCelestialPole,
  JAIPUR_LAT_DEG,
} from '../sun';

export const SAMRAT_CONFIG = {
  halfThickness: 1.25, // Each quadrant center shifts ±1.25 outward to match its own gnomon edge
  radius: 7.9,
  centerY: 8.6,
  centerZ: 0,
  bandHalfWidth: 1.75,
  plinthTopY: 0.8,
  tBase: -17.23,
  tTop: 11.4,
};

export interface SamratRig {
  group: THREE.Group;
  dispose: () => void;
}

/** Create a Rajasthani pointed arch hole path in (Z, Y) wall-shape coordinates. */
function makeArchHole(cx: number, bottomY: number, halfW: number, springY: number, apexY: number): THREE.Path {
  const path = new THREE.Path();
  path.moveTo(cx - halfW, bottomY);
  path.lineTo(cx - halfW, springY);
  // Subtle pointed ogee-inspired twin curves
  path.quadraticCurveTo(cx - halfW * 0.92, (springY + apexY) * 0.56, cx, apexY);
  path.quadraticCurveTo(cx + halfW * 0.92, (springY + apexY) * 0.56, cx + halfW, springY);
  path.lineTo(cx + halfW, bottomY);
  path.closePath();
  return path;
}

function buildQuadrantArcGeometry(
  originX: number,
  originY: number,
  originZ: number,
  hStartDeg: number,
  hEndDeg: number,
  radius: number,
  halfWidth: number,
  segs = 64
): THREE.BufferGeometry {
  const P = getNorthCelestialPole(JAIPUR_LAT_DEG);
  const Q = getEquatorialQ(JAIPUR_LAT_DEG);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const hRad = ((hStartDeg + (hEndDeg - hStartDeg) * u) * Math.PI) / 180;
    const dx = Math.sin(hRad);
    const dy = -Math.cos(hRad) * Q.y;
    const dz = -Math.cos(hRad) * Q.z;
    for (let j = 0; j <= 1; j++) {
      const t = (j - 0.5) * 2 * halfWidth;
      positions.push(
        originX + radius * dx + t * P.x,
        originY + radius * dy + t * P.y,
        originZ + radius * dz + t * P.z
      );
      uvs.push(u, j);
    }
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildQuadrantShellGeometry(
  originX: number,
  originY: number,
  originZ: number,
  hStartDeg: number,
  hEndDeg: number,
  innerR: number,
  outerR: number,
  halfWidth: number,
  segs = 56
): THREE.BufferGeometry {
  const P = getNorthCelestialPole(JAIPUR_LAT_DEG);
  const Q = getEquatorialQ(JAIPUR_LAT_DEG);
  const shape = new THREE.Shape();
  for (let i = 0; i <= segs; i++) {
    const hRad = ((hStartDeg + (hEndDeg - hStartDeg) * (i / segs)) * Math.PI) / 180;
    const x = Math.sin(hRad) * innerR;
    const y = -Math.cos(hRad) * innerR;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const hRad = ((hStartDeg + (hEndDeg - hStartDeg) * (i / segs)) * Math.PI) / 180;
    shape.lineTo(Math.sin(hRad) * outerR, -Math.cos(hRad) * outerR);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: halfWidth * 2,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 1,
  });
  geo.translate(0, 0, -halfWidth);
  geo.applyMatrix4(
    new THREE.Matrix4().makeBasis(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(Q.x, Q.y, Q.z),
      new THREE.Vector3(P.x, P.y, P.z)
    )
  );
  geo.translate(originX, originY, originZ);
  geo.computeVertexNormals();
  return geo;
}

export function buildSamratYantra(materials: MaterialBank): SamratRig {
  const group = new THREE.Group();
  group.name = 'SamratYantra';
  const disposables: Array<{ dispose: () => void }> = [];

  const { halfThickness, radius, centerY, centerZ, bandHalfWidth, plinthTopY, tBase, tTop } =
    SAMRAT_CONFIG;
  const P = getNorthCelestialPole(JAIPUR_LAT_DEG);
  const Q = getEquatorialQ(JAIPUR_LAT_DEG);

  // Soft baked contact AO shadow directly beneath the monument
  const aoMain = createContactShadow(materials.contactShadowTexture, 28, 38, 0.58);
  aoMain.position.set(0, 0.015, 1.5);
  group.add(aoMain);

  // Stepped courtyard plinth
  const pLowGeo = createBeveledBox(24.5, 0.42, 32.5, 0.08);
  const pUpGeo = createBeveledBox(22.2, 0.42, 30.2, 0.06);
  disposables.push(pLowGeo, pUpGeo);
  const pLow = new THREE.Mesh(pLowGeo, materials.stoneWarm);
  pLow.position.set(0, 0.21, 1.2);
  pLow.receiveShadow = true;
  pLow.castShadow = true;
  const pUp = new THREE.Mesh(pUpGeo, materials.stone);
  pUp.position.set(0, 0.61, 1.2);
  pUp.receiveShadow = true;
  pUp.castShadow = true;
  group.add(pLow, pUp);

  // Subtle cornflower inlay circle on top plinth
  const borderGeo = new THREE.RingGeometry(10.2, 10.42, 64);
  disposables.push(borderGeo);
  const border = new THREE.Mesh(borderGeo, materials.cornflowerAccent);
  border.rotation.x = -Math.PI / 2;
  border.position.set(0, plinthTopY + 0.025, 0.5);
  border.receiveShadow = true;
  group.add(border);

  // Central triangular gnomon wall — exact razor-straight outer ridges at x = ±1.25
  // WITH 4 real curved Rajasthani arches punched clean THROUGH the wall (A4)!
  const zBase = centerZ + tBase * P.z;
  const yBase = plinthTopY;
  const zTop = centerZ + tTop * P.z;
  const yTop = centerY + tTop * P.y;
  const zBack = zTop - 4.0;

  const wallShape = new THREE.Shape();
  wallShape.moveTo(zBase, yBase);
  wallShape.lineTo(zTop, yTop);
  wallShape.lineTo(zBack, yTop);
  wallShape.lineTo(zBack, yBase);
  wallShape.closePath();

  // Four graduated curved arches through the wall (generous masonry clearance below slope!)
  wallShape.holes.push(
    makeArchHole(5.2, yBase + 0.08, 0.92, 2.55, 3.85),
    makeArchHole(0.8, yBase + 0.08, 1.05, 3.25, 4.95),
    makeArchHole(-4.0, yBase + 0.08, 1.15, 4.1, 6.25),
    makeArchHole(-9.6, yBase + 0.08, 1.35, 5.2, 7.85)
  );

  const wallGeo = new THREE.ExtrudeGeometry(wallShape, {
    depth: halfThickness * 2,
    bevelEnabled: false, // Razor-straight shadow ridges at x = ±1.25 for <1 min accuracy!
    curveSegments: 24,
  });
  // Right-handed rotation (determinant +1): (lx, ly, lz) -> (-lz, ly, lx)
  wallGeo.rotateY(-Math.PI / 2);
  wallGeo.translate(halfThickness, 0, 0);
  wallGeo.computeVertexNormals();
  disposables.push(wallGeo);

  const gnomonWall = new THREE.Mesh(wallGeo, materials.stone);
  gnomonWall.castShadow = true;
  gnomonWall.receiveShadow = true;
  gnomonWall.name = 'GnomonWall';
  group.add(gnomonWall);

  // Subtle recessed sandstone staircase treads ascending the spine inside the ridge lines
  const stairCount = 28;
  const treadGeo = new THREE.BoxGeometry(halfThickness * 0.96, 0.14, 0.36);
  disposables.push(treadGeo);
  const stairInst = new THREE.InstancedMesh(treadGeo, materials.stoneWarm, stairCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < stairCount; i++) {
    const f = (i + 1) / (stairCount + 1);
    dummy.position.set(
      0,
      yBase + (yTop - yBase) * f - 0.24,
      zBase + (zTop - zBase) * f
    );
    dummy.updateMatrix();
    stairInst.setMatrixAt(i, dummy.matrix);
  }
  stairInst.receiveShadow = true;
  group.add(stairInst);

  // West & East quadrant carved stone shells (strictly offset ±1.25 outward)
  const westShellGeo = buildQuadrantShellGeometry(
    -halfThickness, centerY, centerZ, -90, -0.2, radius + 0.04, radius + 1.15, bandHalfWidth + 0.25
  );
  const eastShellGeo = buildQuadrantShellGeometry(
    halfThickness, centerY, centerZ, 0.2, 90, radius + 0.04, radius + 1.15, bandHalfWidth + 0.25
  );
  disposables.push(westShellGeo, eastShellGeo);

  const westShell = new THREE.Mesh(westShellGeo, materials.stoneWarm);
  westShell.castShadow = true;
  westShell.receiveShadow = true;
  const eastShell = new THREE.Mesh(eastShellGeo, materials.stoneWarm);
  eastShell.castShadow = true;
  eastShell.receiveShadow = true;
  group.add(westShell, eastShell);

  // Unobstructed exact marble scale faces
  const westTex = createQuadrantScaleTexture('west');
  const eastTex = createQuadrantScaleTexture('east');
  const westMat = new THREE.MeshStandardMaterial({
    map: westTex,
    roughness: 0.62,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const eastMat = new THREE.MeshStandardMaterial({
    map: eastTex,
    roughness: 0.62,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  disposables.push(westTex, eastTex, westMat, eastMat);

  const westArcGeo = buildQuadrantArcGeometry(-halfThickness, centerY, centerZ, -90, 0, radius, bandHalfWidth);
  const eastArcGeo = buildQuadrantArcGeometry(halfThickness, centerY, centerZ, 0, 90, radius, bandHalfWidth);
  disposables.push(westArcGeo, eastArcGeo);

  const westArc = new THREE.Mesh(westArcGeo, westMat);
  westArc.receiveShadow = true;
  const eastArc = new THREE.Mesh(eastArcGeo, eastMat);
  eastArc.receiveShadow = true;
  group.add(westArc, eastArc);

  // Outer wing piers supporting quadrant tips (cornflower cap cleanly above shell top)
  const pierGeo = createBeveledBox(2.2, 8.2, 4.15, 0.07);
  const capGeo = createBeveledBox(2.55, 0.36, 4.45, 0.05);
  disposables.push(pierGeo, capGeo);
  [-halfThickness - radius - 0.62, halfThickness + radius + 0.62].forEach((px) => {
    const pier = new THREE.Mesh(pierGeo, materials.stone);
    pier.position.set(px, plinthTopY + 4.1, centerZ);
    pier.castShadow = true;
    pier.receiveShadow = true;
    const cap = new THREE.Mesh(capGeo, materials.cornflowerAccent);
    cap.position.set(px, centerY + 0.52, centerZ);
    cap.castShadow = true;
    cap.receiveShadow = true;
    group.add(pier, cap);
  });

  // Low cradle piers strictly underneath outer stone shells (never covering marble scales!)
  [-1, 1].forEach((sign) => {
    const hRad = (34 * Math.PI) / 180;
    const shellBottomR = radius + 1.1;
    const px = sign * (halfThickness + shellBottomR * Math.sin(hRad));
    const pz = centerZ - shellBottomR * Math.cos(hRad) * Q.z;
    const shellBottomY = centerY - shellBottomR * Math.cos(hRad) * Q.y;
    const pierH = Math.max(0.6, shellBottomY - plinthTopY);
    const mpGeo = createBeveledBox(1.9, pierH, 3.5, 0.05);
    disposables.push(mpGeo);
    const mp = new THREE.Mesh(mpGeo, materials.stoneWarm);
    mp.position.set(px, plinthTopY + pierH / 2, pz);
    mp.castShadow = true;
    mp.receiveShadow = true;
    group.add(mp);
  });

  // Summit Chhatri pavilion — bright cornflower blue dome on 8 slender columns
  const chhatri = new THREE.Group();
  chhatri.position.set(0, yTop, (zTop + zBack) / 2);

  const deckGeo = new THREE.CylinderGeometry(2.35, 2.55, 0.42, 8);
  const colGeo = new THREE.CylinderGeometry(0.14, 0.17, 2.55, 10);
  const eaveGeo = new THREE.CylinderGeometry(2.65, 2.95, 0.22, 8);
  const domePts = [
    new THREE.Vector2(0.0, 2.45),
    new THREE.Vector2(0.32, 2.28),
    new THREE.Vector2(0.85, 1.95),
    new THREE.Vector2(1.48, 1.48),
    new THREE.Vector2(1.92, 0.92),
    new THREE.Vector2(2.05, 0.4),
    new THREE.Vector2(1.98, 0.0),
  ];
  const domeGeo = new THREE.LatheGeometry(domePts, 32);
  const finialGeo = new THREE.SphereGeometry(0.18, 12, 10);
  const spireGeo = new THREE.ConeGeometry(0.08, 0.55, 10);
  disposables.push(deckGeo, colGeo, eaveGeo, domeGeo, finialGeo, spireGeo);

  const deck = new THREE.Mesh(deckGeo, materials.stoneWarm);
  deck.position.y = 0.21;
  deck.castShadow = true;
  deck.receiveShadow = true;
  chhatri.add(deck);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const col = new THREE.Mesh(colGeo, materials.stone);
    col.position.set(Math.cos(a) * 1.85, 1.65, Math.sin(a) * 1.85);
    col.castShadow = true;
    col.receiveShadow = true;
    chhatri.add(col);
  }

  const eave = new THREE.Mesh(eaveGeo, materials.stoneDeep);
  eave.position.y = 3.0;
  eave.castShadow = true;
  eave.receiveShadow = true;
  chhatri.add(eave);

  const dome = new THREE.Mesh(domeGeo, materials.cornflowerDome);
  dome.position.y = 3.12;
  dome.castShadow = true;
  dome.receiveShadow = true;
  chhatri.add(dome);

  const finial = new THREE.Mesh(finialGeo, materials.brass);
  finial.position.y = 5.65;
  const spire = new THREE.Mesh(spireGeo, materials.brass);
  spire.position.y = 6.0;
  chhatri.add(finial, spire);

  group.add(chhatri);

  return { group, dispose: () => disposables.forEach((d) => d.dispose()) };
}
