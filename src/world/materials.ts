import * as THREE from 'three';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface MaterialBank {
  stone: THREE.MeshStandardMaterial;
  stoneWarm: THREE.MeshStandardMaterial;
  stoneDeep: THREE.MeshStandardMaterial;
  plaza: THREE.MeshStandardMaterial;
  marble: THREE.MeshStandardMaterial;
  cornflowerDome: THREE.MeshStandardMaterial;
  cornflowerAccent: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  espressoInk: THREE.MeshStandardMaterial;
  lampGlow: THREE.MeshStandardMaterial;
  water: THREE.ShaderMaterial;
  contactShadowTexture: THREE.CanvasTexture;
  dispose: () => void;
}

/** Fine-grained velvety lime-plaster cashmere stone (subtle warmth, no busy grid lines). */
function makeLimeStoneMaps(
  size: number,
  seed: number,
  baseHex: [number, number, number],
  grainStrength: number,
  patchVariation: number,
  withCourses = false
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const rand = mulberry32(seed);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bctx = bc.getContext('2d')!;

  ctx.fillStyle = `rgb(${baseHex[0]}, ${baseHex[1]}, ${baseHex[2]})`;
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#cfcfcf';
  bctx.fillRect(0, 0, size, size);

  if (withCourses) {
    const rows = 6;
    const cols = 3;
    const rowH = size / rows;
    const colW = size / cols;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 1 ? colW * 0.5 : 0;
      for (let col = -1; col <= cols; col++) {
        const x = col * colW + off;
        const y = r * rowH;
        const d = (rand() - 0.5) * patchVariation;
        ctx.fillStyle = `rgb(${Math.round(baseHex[0] + d)},${Math.round(baseHex[1] + d)},${Math.round(baseHex[2] + d * 0.9)})`;
        ctx.fillRect(x, y, colW, rowH);
      }
    }
    ctx.strokeStyle = 'rgba(56, 45, 40, 0.065)';
    ctx.lineWidth = 1.2;
    bctx.strokeStyle = 'rgba(95, 95, 95, 0.45)';
    bctx.lineWidth = 1.8;
    for (let r = 0; r <= rows; r++) {
      const y = r * rowH;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      bctx.beginPath();
      bctx.moveTo(0, y);
      bctx.lineTo(size, y);
      bctx.stroke();
    }
  } else {
    // Soft organic limewash variation patches (no tile grid!)
    for (let i = 0; i < 42; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const pr = size * (0.08 + rand() * 0.14);
      const grad = ctx.createRadialGradient(px, py, 0, px, py, pr);
      const lighter = rand() > 0.5;
      grad.addColorStop(
        0,
        lighter
          ? `rgba(255, 252, 246, ${(rand() * 0.08).toFixed(3)})`
          : `rgba(56, 45, 40, ${(rand() * 0.045).toFixed(3)})`
      );
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }
  }

  // Fine sandstone mineral grain
  const count = Math.round(size * size * 0.06);
  for (let i = 0; i < count; i++) {
    const sx = rand() * size;
    const sy = rand() * size;
    ctx.fillStyle =
      rand() > 0.5
        ? `rgba(255, 252, 248, ${(rand() * grainStrength).toFixed(3)})`
        : `rgba(56, 45, 40, ${(rand() * grainStrength * 0.75).toFixed(3)})`;
    ctx.fillRect(sx, sy, 1.3, 1.3);
    bctx.fillStyle = rand() > 0.5 ? 'rgba(235,235,235,0.16)' : 'rgba(130,130,130,0.16)';
    bctx.fillRect(sx, sy, 1.3, 1.3);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;
  return { map, bumpMap };
}

function makeContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.5);
  grad.addColorStop(0, 'rgba(56, 45, 40, 0.30)');
  grad.addColorStop(0.5, 'rgba(56, 45, 40, 0.14)');
  grad.addColorStop(1, 'rgba(56, 45, 40, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadow(
  texture: THREE.CanvasTexture,
  width: number,
  depth: number,
  opacity = 0.65
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  return mesh;
}

export function createBeveledBox(w: number, h: number, d: number, bevel = 0.06): THREE.BufferGeometry {
  const b = Math.min(bevel, w * 0.18, h * 0.18, d * 0.18);
  const hw = w / 2 - b;
  const hh = h / 2 - b;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, d - 2 * b),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 2,
  });
  geo.translate(0, 0, -(d - 2 * b) / 2);
  geo.computeVertexNormals();
  return geo;
}

/** High-resolution quadrant marble scale texture with crisp hour & quarter-hour ticks. */
export function createQuadrantScaleTexture(side: 'west' | 'east'): THREE.CanvasTexture {
  const w = 1024;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f4efe6';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(86, 116, 201, 0.24)';
  ctx.fillRect(0, 0, w, 24);
  ctx.fillRect(0, h - 24, w, 24);

  ctx.strokeStyle = 'rgba(86, 116, 201, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();

  for (let m = 0; m <= 360; m += 5) {
    const x = (m / 360) * w;
    if (m % 60 === 0) {
      ctx.strokeStyle = '#382d28';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, 22);
      ctx.lineTo(x, 128);
      ctx.moveTo(x, h - 128);
      ctx.lineTo(x, h - 22);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 45, 40, 0.2)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, 128);
      ctx.lineTo(x, h - 128);
      ctx.stroke();

      const hourOffset = m / 60;
      if (hourOffset > 0 && hourOffset < 6) {
        const label = side === 'west' ? String(6 + hourOffset) : String(hourOffset);
        ctx.fillStyle = '#382d28';
        ctx.font = '600 44px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, x, h / 2);
      } else if ((side === 'west' && hourOffset === 6) || (side === 'east' && hourOffset === 0)) {
        ctx.fillStyle = '#435ca6';
        ctx.font = '600 36px Georgia, serif';
        ctx.textAlign = side === 'west' ? 'right' : 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('XII', side === 'west' ? x - 12 : x + 12, h / 2);
      }
    } else if (m % 30 === 0) {
      ctx.strokeStyle = '#435ca6';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, 88);
      ctx.moveTo(x, h - 88);
      ctx.lineTo(x, h - 24);
      ctx.stroke();
    } else if (m % 15 === 0) {
      ctx.strokeStyle = 'rgba(56, 45, 40, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, 62);
      ctx.moveTo(x, h - 62);
      ctx.lineTo(x, h - 24);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(56, 45, 40, 0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, 44);
      ctx.moveTo(x, h - 44);
      ctx.lineTo(x, h - 24);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Crisp standing round dial texture (Section 4). */
export function createStandingDialTexture(): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#f2ede4';
  ctx.fillRect(0, 0, size, size);

  [0.47, 0.42, 0.28, 0.14].forEach((f, idx) => {
    ctx.strokeStyle = idx === 1 ? '#5674c9' : 'rgba(56, 45, 40, 0.36)';
    ctx.lineWidth = idx === 1 ? 6 : 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, size * f, 0, Math.PI * 2);
    ctx.stroke();
  });

  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const major = i % 5 === 0;
    const r0 = size * (major ? 0.37 : 0.435);
    const r1 = size * 0.468;
    ctx.strokeStyle = major ? '#382d28' : 'rgba(56,45,40,0.28)';
    ctx.lineWidth = major ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Roman hour numerals 1..12
  ctx.fillStyle = '#382d28';
  ctx.font = '600 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(String(i), cx + Math.cos(a) * size * 0.325, cy + Math.sin(a) * size * 0.325);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Central stepwell gauge tower texture showing crisp 25 / 50 / 75 / 100% water marks (A6). */
export function createGaugeTowerTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#ece6dc';
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical brass scale bar
  ctx.fillStyle = '#b08d55';
  ctx.fillRect(28, 36, 6, h - 72);

  // Horizontal graduated marks every 5%
  for (let pct = 0; pct <= 100; pct += 5) {
    const y = h - 42 - (pct / 100) * (h - 84);
    const isMajor = pct % 25 === 0;
    const is75 = pct === 75;
    if (is75) {
      ctx.fillStyle = '#5674c9';
      ctx.fillRect(0, y - 10, w, 20);
      ctx.fillStyle = '#f5f1ea';
      ctx.font = '600 32px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('75%', w / 2 + 12, y);
    } else if (isMajor) {
      ctx.fillStyle = '#382d28';
      ctx.fillRect(22, y - 2, 58, 4);
      ctx.font = '500 24px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${pct}%`, 92, y);
    } else {
      ctx.fillStyle = 'rgba(56, 45, 40, 0.35)';
      ctx.fillRect(28, y - 1, 24, 2);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Curved stone frieze texture with engraved module names directly on the Graviton ring (A8). */
export function createRingFriezeTexture(labels: string[]): THREE.CanvasTexture {
  // Crisp proportional frieze typography (canvas height matched to ring circumference ratio)
  const w = 2048;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#efeae0';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#5674c9';
  ctx.fillRect(0, 0, w, 16);
  ctx.fillRect(0, h - 16, w, 16);
  ctx.fillStyle = 'rgba(56, 45, 40, 0.14)';
  ctx.fillRect(0, 26, w, 3);
  ctx.fillRect(0, h - 29, w, 3);

  const seg = w / labels.length;
  labels.forEach((label, i) => {
    const cx = seg * (i + 0.5);
    ctx.fillStyle = 'rgba(56, 45, 40, 0.25)';
    ctx.fillRect(seg * i - 2, 30, 4, h - 60);

    ctx.fillStyle = '#382d28';
    ctx.font = '600 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.translate(cx, h / 2 + 2);
    ctx.scale(0.68, 1.38); // Counteract wide cylinder circumference wrap for crisp Forum proportions
    ctx.fillText(label.toUpperCase(), 0, 0);
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** Lined 3-sector concave bowl texture for Business Rule Engine (A7). */
export function createRiskBowlTexture(
  sectorIndex: number,
  bgHex: string,
  title: string
): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);

  // Concentric latitude coordinate lines carved inside the Jai Prakash bowl
  ctx.strokeStyle = sectorIndex === 1 ? 'rgba(67, 92, 166, 0.48)' : 'rgba(56, 45, 40, 0.28)';
  ctx.lineWidth = 3;
  for (let r = 1; r <= 5; r++) {
    const y = (r / 6) * h;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  // Meridian radial sub-lines
  for (let k = 1; k < 4; k++) {
    const x = (k / 4) * w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  // Mirror horizontally so text reads upright left-to-right on concave BackSide interior!
  ctx.save();
  ctx.translate(w, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = sectorIndex === 1 ? '#f5f1ea' : '#382d28';
  ctx.font = '600 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, w / 2, h * 0.27);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createPlaqueTexture(title: string, subtitle?: string, dark = false): THREE.CanvasTexture {
  const w = 512;
  const h = 192;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = dark ? '#382d28' : '#f2ede3';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = dark ? '#a5b8ee' : '#5674c9';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  ctx.fillStyle = dark ? '#ede8df' : '#382d28';
  ctx.font = '600 62px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, w / 2, subtitle ? h * 0.44 : h * 0.52);

  if (subtitle) {
    ctx.fillStyle = dark ? '#d7cec0' : '#435ca6';
    ctx.font = '500 28px system-ui, sans-serif';
    ctx.fillText(subtitle, w / 2, h * 0.74);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createMaterialBank(): MaterialBank {
  const disposables: Array<{ dispose: () => void }> = [];

  const stoneMaps = makeLimeStoneMaps(512, 101, [239, 234, 225], 0.045, 7, true);
  stoneMaps.map.repeat.set(1.2, 1.2);
  stoneMaps.bumpMap.repeat.set(1.2, 1.2);
  disposables.push(stoneMaps.map, stoneMaps.bumpMap);

  const warmMaps = makeLimeStoneMaps(512, 202, [229, 219, 204], 0.05, 9, false);
  disposables.push(warmMaps.map, warmMaps.bumpMap);

  const deepMaps = makeLimeStoneMaps(512, 303, [202, 190, 174], 0.055, 10, false);
  disposables.push(deepMaps.map, deepMaps.bumpMap);

  // Pure plain silky cashmere ground — zero tile grid lines (A10)!
  const plazaMaps = makeLimeStoneMaps(512, 404, [237, 232, 223], 0.024, 0, false);
  disposables.push(plazaMaps.map, plazaMaps.bumpMap);

  const marbleMaps = makeLimeStoneMaps(512, 505, [246, 242, 235], 0.028, 0, false);
  disposables.push(marbleMaps.map, marbleMaps.bumpMap);

  const contactShadowTexture = makeContactShadowTexture();
  disposables.push(contactShadowTexture);

  const stone = new THREE.MeshStandardMaterial({
    map: stoneMaps.map,
    bumpMap: stoneMaps.bumpMap,
    bumpScale: 0.022,
    roughness: 0.88,
    metalness: 0.0,
  });

  const stoneWarm = new THREE.MeshStandardMaterial({
    map: warmMaps.map,
    bumpMap: warmMaps.bumpMap,
    bumpScale: 0.025,
    roughness: 0.9,
    metalness: 0.0,
  });

  const stoneDeep = new THREE.MeshStandardMaterial({
    map: deepMaps.map,
    bumpMap: deepMaps.bumpMap,
    bumpScale: 0.03,
    roughness: 0.92,
    metalness: 0.0,
  });

  // Plain cashmere ground fading seamlessly into fog
  const plaza = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ede8df'),
    roughness: 0.96,
    metalness: 0.0,
  });

  const marble = new THREE.MeshStandardMaterial({
    map: marbleMaps.map,
    bumpMap: marbleMaps.bumpMap,
    bumpScale: 0.012,
    roughness: 0.68,
    metalness: 0.02,
  });

  // Vivid true cornflower blue #5674c9 under NoToneMapping (never dark navy!)
  const cornflowerDome = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5674c9'),
    emissive: new THREE.Color('#273b78'),
    emissiveIntensity: 0.22,
    roughness: 0.48,
    metalness: 0.04,
  });

  const cornflowerAccent = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5674c9'),
    emissive: new THREE.Color('#213264'),
    emissiveIntensity: 0.14,
    roughness: 0.52,
    metalness: 0.03,
  });

  const brass = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c29c60'),
    roughness: 0.36,
    metalness: 0.68,
  });

  const espressoInk = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#382d28'),
    roughness: 0.82,
    metalness: 0.02,
  });

  const lampGlow = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffe8bc'),
    emissive: new THREE.Color('#f7bc65'),
    emissiveIntensity: 0.25,
    roughness: 0.25,
    metalness: 0.0,
  });

  // Translucent rippled cornflower water (visible submerged steps!)
  const water = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color('#3f5db3') },
      uShallowColor: { value: new THREE.Color('#6c88d6') },
      uSkyColor: { value: new THREE.Color('#b6c8f2') },
      uOpacity: { value: 0.72 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      void main() {
        vUv = uv;
        vec3 p = position;
        float w1 = sin(p.x * 1.1 + uTime * 1.05) * 0.032;
        float w2 = cos(p.y * 1.35 - uTime * 0.82) * 0.024;
        p.z += w1 + w2;
        float dx = cos(p.x * 1.1 + uTime * 1.05) * 0.035;
        float dy = -sin(p.y * 1.35 - uTime * 0.82) * 0.032;
        vec3 nLocal = normalize(vec3(-dx, -dy, 1.0));
        vNormalW = normalize(mat3(modelMatrix) * nLocal);
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, vNormalW), 0.0), 2.8);
        float edgeDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
        float edgeFoam = smoothstep(0.055, 0.0, edgeDist) * 0.22;
        vec3 base = mix(uDeepColor, uShallowColor, smoothstep(0.0, 0.35, edgeDist));
        vec3 col = mix(base, uSkyColor, fresnel * 0.5) + edgeFoam;
        float alpha = clamp(uOpacity + edgeFoam * 0.25, 0.56, 0.86);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  disposables.push(
    stone,
    stoneWarm,
    stoneDeep,
    plaza,
    marble,
    cornflowerDome,
    cornflowerAccent,
    brass,
    espressoInk,
    lampGlow,
    water
  );

  return {
    stone,
    stoneWarm,
    stoneDeep,
    plaza,
    marble,
    cornflowerDome,
    cornflowerAccent,
    brass,
    espressoInk,
    lampGlow,
    water,
    contactShadowTexture,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
