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
  halfThickness: 1.25, // Each quadrant center shifts ±1.25 outward to match its gnomon edge
  radius: 7.9,
  centerY: 8.6,
  centerZ: 0,
  bandHalfWidth: 1.75,
  plinthTopY: 0.8,
  tBase: -17.23, // Exact intersection with y = 0.8
  tTop: 11.4,
};

export interface SamratRig {
  group: THREE.Group;
  westScaleCenter: THREE.Vector3;
  eastScaleCenter: THREE.Vector3;
  dispose: () => void;
}

/** Build a thick carved cylindrical quadrant arc in the exact equatorial basis (E, Q, P). */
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
      const v = j;
      const t = (v - 0.5) * 2 * halfWidth;
      positions.push(
        originX + radius * dx + t * P.x,
        originY + radius * dy + t * P.y,
        originZ + radius * dz + t * P.z
      );
      uvs.push(u, v);
    }
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    // Winding gives inward normal pointing toward gnomon edge (+Q at noon)
    indices.push(a, c, b, b, c, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Build solid carved stone backing body beneath each quadrant marble face. */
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

  // Build ring shape in (E, Q) plane and extrude symmetrically along P
  const shape = new THREE.Shape();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const hRad = ((hStartDeg + (hEndDeg - hStartDeg) * t) * Math.PI) / 180;
    const x = Math.sin(hRad) * innerR;
    const y = -Math.cos(hRad) * innerR;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const t = i / segs;
    const hRad = ((hStartDeg + (hEndDeg - hStartDeg) * t) * Math.PI) / 180;
    const x = Math.sin(hRad) * outerR;
    const y = -Math.cos(hRad) * outerR;
    shape.lineTo(x, y);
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
  // Center along Z (which becomes P axis)
  geo.translate(0, 0, -halfWidth);

  // Map local (lx, ly, lz) -> world (origin + lx*E + ly*Q + lz*P)
  const basis = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(Q.x, Q.y, Q.z),
    new THREE.Vector3(P.x, P.y, P.z)
  );
  geo.applyMatrix4(basis);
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

  // Soft baked contact AO beneath main monument footprint
  const aoMain = createContactShadow(materials.contactShadowTexture, 27, 36, 0.72);
  aoMain.position.set(0, 0.02, 1.5);
  group.add(aoMain);

  // Stepped courtyard plinth
  const plinthLowerGeo = createBeveledBox(24.5, 0.42, 32.5, 0.08);
  disposables.push(plinthLowerGeo);
  const plinthLower = new THREE.Mesh(plinthLowerGeo, materials.stoneWarm);
  plinthLower.position.set(0, 0.21, 1.2);
  plinthLower.receiveShadow = true;
  plinthLower.castShadow = true;
  group.add(plinthLower);

  const plinthUpperGeo = createBeveledBox(22.2, 0.42, 30.2, 0.06);
  disposables.push(plinthUpperGeo);
  const plinthUpper = new THREE.Mesh(plinthUpperGeo, materials.stone);
  plinthUpper.position.set(0, 0.61, 1.2);
  plinthUpper.receiveShadow = true;
  plinthUpper.castShadow = true;
  group.add(plinthUpper);

  // Subtle cornflower inlay border on top plinth
  const borderGeo = new THREE.RingGeometry(10.2, 10.42, 64);
  disposables.push(borderGeo);
  const border = new THREE.Mesh(borderGeo, materials.cornflowerAccent);
  border.rotation.x = -Math.PI / 2;
  border.position.set(0, plinthTopY + 0.025, 0.5);
  border.receiveShadow = true;
  group.add(border);

  // Central triangular gnomon wall — SHARP outer ridges at x = ±1.25 along exact pole P
  const zBase = centerZ + tBase * P.z; // +15.36 (South)
  const yBase = plinthTopY;
  const zTop = centerZ + tTop * P.z;   // -10.16 (North)
  const yTop = centerY + tTop * P.y;   // 13.76
  const zBack = zTop - 4.0;            // -14.16 (North vertical pavilion base)

  // Shape in (Z, Y) plane, extruded along depth -> rotateY(-PI/2) maps:
  // (lx, ly, lz) -> (-lz, ly, lx) with determinant +1 (outward right-handed normals!)
  // Shift by +halfThickness so lz in [0, 2*halfThickness] lands strictly on x in [-halfThickness, +halfThickness].
  const wallShape = new THREE.Shape();
  wallShape.moveTo(zBase, yBase);
  wallShape.lineTo(zTop, yTop);
  wallShape.lineTo(zBack, yTop);
  wallShape.lineTo(zBack, yBase);
  wallShape.closePath();

  const wallGeo = new THREE.ExtrudeGeometry(wallShape, {
    depth: halfThickness * 2,
    bevelEnabled: false, // Razor-straight edges at x = ±1.25 for zero-error shadow accuracy!
  });
  wallGeo.rotateY(-Math.PI / 2);
  wallGeo.translate(halfThickness, 0, 0);
  wallGeo.computeVertexNormals();
  disposables.push(wallGeo);

  const gnomonWall = new THREE.Mesh(wallGeo, materials.stone);
  gnomonWall.castShadow = true;
  gnomonWall.receiveShadow = true;
  gnomonWall.name = 'GnomonWall';
  group.add(gnomonWall);

  // Subtle recessed architectural stair spine inlaid BELOW the razor-straight outer shadow edges
  const stairCount = 26;
  const treadGeo = new THREE.BoxGeometry(halfThickness * 1.12, 0.14, 0.36);
  disposables.push(treadGeo);
  const stairInst = new THREE.InstancedMesh(treadGeo, materials.stoneWarm, stairCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < stairCount; i++) {
    const f = (i + 1) / (stairCount + 1);
    const sz = zBase + (zTop - zBase) * f;
    const sy = yBase + (yTop - yBase) * f - 0.24;
    dummy.position.set(0, sy, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    stairInst.setMatrixAt(i, dummy.matrix);
  }
  stairInst.receiveShadow = true;
  group.add(stairInst);

  // Subtle stone base plinth trim flush along lower flanks
  const flankTrimGeo = new THREE.BoxGeometry(0.1, 0.26, zBase - zBack - 0.8);
  disposables.push(flankTrimGeo);
  [-halfThickness - 0.04, halfThickness + 0.04].forEach((tx) => {
    const trim = new THREE.Mesh(flankTrimGeo, materials.stoneDeep);
    trim.position.set(tx, plinthTopY + 0.13, (zBase + zBack) / 2);
    trim.receiveShadow = true;
    group.add(trim);
  });

  // Recessed stone arch niches strictly on the rear north vertical tower (clear of quadrant arcs!)
  const nicheGeo = new THREE.BoxGeometry(0.06, 3.8, 1.9);
  disposables.push(nicheGeo);
  const nicheY = plinthTopY + 2.6;
  [-halfThickness - 0.025, halfThickness + 0.025].forEach((nx) => {
    const niche = new THREE.Mesh(nicheGeo, materials.stoneDeep);
    niche.position.set(nx, nicheY, zBack + 2.0);
    niche.receiveShadow = true;
    group.add(niche);
  });

  // West & East quadrant carved stone shells (each strictly offset ±1.25 from wall centerline!)
  const westShellGeo = buildQuadrantShellGeometry(
    -halfThickness,
    centerY,
    centerZ,
    -90,
    -0.2,
    radius + 0.04,
    radius + 1.15,
    bandHalfWidth + 0.25
  );
  const eastShellGeo = buildQuadrantShellGeometry(
    halfThickness,
    centerY,
    centerZ,
    0.2,
    90,
    radius + 0.04,
    radius + 1.15,
    bandHalfWidth + 0.25
  );
  disposables.push(westShellGeo, eastShellGeo);

  const westShell = new THREE.Mesh(westShellGeo, materials.stoneWarm);
  westShell.castShadow = true;
  westShell.receiveShadow = true;
  group.add(westShell);

  const eastShell = new THREE.Mesh(eastShellGeo, materials.stoneWarm);
  eastShell.castShadow = true;
  eastShell.receiveShadow = true;
  group.add(eastShell);

  // Exact inner marble scale faces (west = morning 6-12, east = afternoon 12-6)
  const westTex = createQuadrantScaleTexture('west');
  const eastTex = createQuadrantScaleTexture('east');
  const westMat = new THREE.MeshStandardMaterial({
    map: westTex,
    roughness: 0.58,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });
  const eastMat = new THREE.MeshStandardMaterial({
    map: eastTex,
    roughness: 0.58,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });
  disposables.push(westTex, eastTex, westMat, eastMat);

  const westArcGeo = buildQuadrantArcGeometry(
    -halfThickness,
    centerY,
    centerZ,
    -90,
    0,
    radius,
    bandHalfWidth
  );
  const eastArcGeo = buildQuadrantArcGeometry(
    halfThickness,
    centerY,
    centerZ,
    0,
    90,
    radius,
    bandHalfWidth
  );
  disposables.push(westArcGeo, eastArcGeo);

  const westArc = new THREE.Mesh(westArcGeo, westMat);
  westArc.receiveShadow = true;
  westArc.name = 'WestQuadrantScale';
  group.add(westArc);

  const eastArc = new THREE.Mesh(eastArcGeo, eastMat);
  eastArc.receiveShadow = true;
  eastArc.name = 'EastQuadrantScale';
  group.add(eastArc);

  // Solid supporting piers beneath both quadrant outer wings (cap sits flush above arc end)
  const pierGeo = createBeveledBox(2.2, 8.2, 4.15, 0.07);
  const capGeo = createBeveledBox(2.55, 0.36, 4.45, 0.05);
  disposables.push(pierGeo, capGeo);
  [-halfThickness - radius - 0.62, halfThickness + radius + 0.62].forEach((px) => {
    const pier = new THREE.Mesh(pierGeo, materials.stone);
    pier.position.set(px, plinthTopY + 4.1, centerZ);
    pier.castShadow = true;
    pier.receiveShadow = true;
    group.add(pier);

    const cap = new THREE.Mesh(capGeo, materials.cornflowerAccent);
    cap.position.set(px, centerY + 0.52, centerZ);
    cap.castShadow = true;
    cap.receiveShadow = true;
    group.add(cap);
  });

  // Low cradle piers tucked strictly UNDERNEATH the outer stone shell (never obstructing marble scale!)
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

  // Summit Chhatri pavilion — iconic cornflower dome resting on 8 slender stone columns
  const chhatri = new THREE.Group();
  chhatri.position.set(0, yTop, (zTop + zBack) / 2);

  const deckGeo = new THREE.CylinderGeometry(2.35, 2.55, 0.42, 8);
  disposables.push(deckGeo);
  const deck = new THREE.Mesh(deckGeo, materials.stoneWarm);
  deck.position.y = 0.21;
  deck.castShadow = true;
  deck.receiveShadow = true;
  chhatri.add(deck);

  const colGeo = new THREE.CylinderGeometry(0.14, 0.17, 2.55, 10);
  disposables.push(colGeo);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const col = new THREE.Mesh(colGeo, materials.stone);
    col.position.set(Math.cos(a) * 1.85, 1.65, Math.sin(a) * 1.85);
    col.castShadow = true;
    col.receiveShadow = true;
    chhatri.add(col);
  }

  // Overhanging stone eave (chhajja)
  const eaveGeo = new THREE.CylinderGeometry(2.65, 2.95, 0.22, 8);
  disposables.push(eaveGeo);
  const eave = new THREE.Mesh(eaveGeo, materials.stoneDeep);
  eave.position.y = 3.0;
  eave.castShadow = true;
  eave.receiveShadow = true;
  chhatri.add(eave);

  // Sculpted lotus/onion cornflower dome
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
  disposables.push(domeGeo);
  const dome = new THREE.Mesh(domeGeo, materials.cornflowerDome);
  dome.position.y = 3.12;
  dome.castShadow = true;
  dome.receiveShadow = true;
  dome.name = 'ChhatriDome';
  chhatri.add(dome);

  // Brass kalasha finial atop the dome
  const finialGeo = new THREE.SphereGeometry(0.18, 12, 10);
  const spireGeo = new THREE.ConeGeometry(0.08, 0.55, 10);
  disposables.push(finialGeo, spireGeo);
  const finial = new THREE.Mesh(finialGeo, materials.brass);
  finial.position.y = 5.65;
  const spire = new THREE.Mesh(spireGeo, materials.brass);
  spire.position.y = 6.0;
  chhatri.add(finial, spire);

  group.add(chhatri);

  return {
    group,
    westScaleCenter: new THREE.Vector3(-halfThickness, centerY, centerZ),
    eastScaleCenter: new THREE.Vector3(halfThickness, centerY, centerZ),
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
