import * as THREE from 'three';

/** Deterministic PRNG so procedural stone looks handcrafted and consistent every load. */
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

function makeStoneMaps(
  size: number,
  seed: number,
  baseHex: [number, number, number],
  rows: number,
  cols: number,
  jointAlpha: number,
  variation: number,
  grainStrength: number
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const rand = mulberry32(seed);
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = `rgb(${baseHex[0]}, ${baseHex[1]}, ${baseHex[2]})`;
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#d4d4d4';
  bctx.fillRect(0, 0, size, size);

  // Subtle ashlar stone blocks with natural block-to-block tonal shift
  const rowH = size / rows;
  const colW = size / cols;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? colW * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const delta = (rand() - 0.5) * variation;
      const warm = (rand() - 0.5) * (variation * 0.35);
      const cr = Math.min(255, Math.max(0, Math.round(baseHex[0] + delta + warm)));
      const cg = Math.min(255, Math.max(0, Math.round(baseHex[1] + delta)));
      const cb = Math.min(255, Math.max(0, Math.round(baseHex[2] + delta - warm)));
      ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
      ctx.fillRect(x + 1, y + 1, colW - 2, rowH - 2);

      // Painted micro-AO corner darkening inside each stone course
      const grad = ctx.createLinearGradient(x, y, x, y + rowH);
      grad.addColorStop(0, `rgba(56, 45, 40, ${(0.03 + rand() * 0.035).toFixed(3)})`);
      grad.addColorStop(0.25, 'rgba(56, 45, 40, 0)');
      grad.addColorStop(0.8, 'rgba(56, 45, 40, 0)');
      grad.addColorStop(1, `rgba(56, 45, 40, ${(0.035 + rand() * 0.035).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x + 1, y + 1, colW - 2, rowH - 2);

      // Subtle bump block level
      const bv = Math.round(205 + (rand() - 0.5) * 32);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
    }
  }

  // Fine sandstone mineral grain
  const speckles = Math.round(size * size * 0.08);
  for (let i = 0; i < speckles; i++) {
    const sx = rand() * size;
    const sy = rand() * size;
    const rad = rand() < 0.85 ? 1 : 1.8;
    const isLight = rand() > 0.52;
    ctx.fillStyle = isLight
      ? `rgba(255, 250, 242, ${(rand() * grainStrength).toFixed(3)})`
      : `rgba(56, 45, 40, ${(rand() * grainStrength * 0.9).toFixed(3)})`;
    ctx.fillRect(sx, sy, rad, rad);

    bctx.fillStyle = isLight
      ? 'rgba(245,245,245,0.16)'
      : 'rgba(110,110,110,0.18)';
    bctx.fillRect(sx, sy, rad, rad);
  }

  // Soft mortar joints
  ctx.strokeStyle = `rgba(56, 45, 40, ${jointAlpha})`;
  ctx.lineWidth = Math.max(1.2, size / 280);
  bctx.strokeStyle = 'rgba(70, 70, 70, 0.72)';
  bctx.lineWidth = Math.max(2, size / 220);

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

    if (r < rows) {
      const offset = r % 2 === 1 ? colW * 0.5 : 0;
      for (let c = 0; c <= cols + 1; c++) {
        const x = c * colW + offset;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rowH);
        ctx.stroke();
        bctx.beginPath();
        bctx.moveTo(x, y);
        bctx.lineTo(x, y + rowH);
        bctx.stroke();
      }
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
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
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.1,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(38, 28, 22, 0.42)');
  grad.addColorStop(0.45, 'rgba(38, 28, 22, 0.22)');
  grad.addColorStop(0.8, 'rgba(38, 28, 22, 0.05)');
  grad.addColorStop(1, 'rgba(38, 28, 22, 0)');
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
  opacity = 0.72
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
  mesh.position.y = 0.018;
  return mesh;
}

/** Smooth chamfered stone block geometry so edges catch warm sunlight softly. */
export function createBeveledBox(
  w: number,
  h: number,
  d: number,
  bevel = 0.06
): THREE.BufferGeometry {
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
export function createQuadrantScaleTexture(
  side: 'west' | 'east'
): THREE.CanvasTexture {
  const w = 1024;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Smooth cream-cashmere marble background with faint veining
  ctx.fillStyle = '#f2ede3';
  ctx.fillRect(0, 0, w, h);

  const rand = mulberry32(side === 'west' ? 77 : 99);
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle =
      rand() > 0.5
        ? 'rgba(56, 45, 40, 0.032)'
        : 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(rand() * w, rand() * h, rand() * 3 + 1, 1);
  }

  // Subtle cornflower edge framing bands along both edges (along gnomon axis = V)
  ctx.fillStyle = 'rgba(86, 116, 201, 0.22)';
  ctx.fillRect(0, 0, w, 24);
  ctx.fillRect(0, h - 24, w, 24);

  // Subtle axial centerline rule (equinox line)
  ctx.strokeStyle = 'rgba(86, 116, 201, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();

  // Hour ticks: West runs 6am -> 12pm (u: 0 -> 1); East runs 12pm -> 6pm (u: 0 -> 1)
  const startMin = 0;
  const totalMin = 360; // 6 hours per quadrant = 90 degrees
  for (let m = startMin; m <= totalMin; m += 5) {
    const u = m / totalMin;
    const x = u * w;
    const isHour = m % 60 === 0;
    const isHalf = m % 30 === 0;
    const isQuarter = m % 15 === 0;

    if (isHour) {
      ctx.strokeStyle = '#382d28';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, 22);
      ctx.lineTo(x, 128);
      ctx.moveTo(x, h - 128);
      ctx.lineTo(x, h - 22);
      ctx.stroke();

      // Subtle connecting fine line so shadow alignment reads instantly
      ctx.strokeStyle = 'rgba(56, 45, 40, 0.24)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, 128);
      ctx.lineTo(x, h - 128);
      ctx.stroke();

      // Hour numeral
      const hourOffset = m / 60;
      const label =
        side === 'west'
          ? String(6 + hourOffset)
          : String(hourOffset === 0 ? 12 : hourOffset);
      if (hourOffset > 0 && hourOffset < 6) {
        ctx.fillStyle = '#382d28';
        ctx.font = '600 42px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, x, h / 2);
      } else if (
        (side === 'west' && hourOffset === 6) ||
        (side === 'east' && hourOffset === 0)
      ) {
        ctx.fillStyle = '#435ca6';
        ctx.font = '600 36px Georgia, serif';
        ctx.textAlign = side === 'west' ? 'right' : 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('XII', side === 'west' ? x - 12 : x + 12, h / 2);
      }
    } else if (isHalf) {
      ctx.strokeStyle = '#435ca6';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, 90);
      ctx.moveTo(x, h - 90);
      ctx.lineTo(x, h - 24);
      ctx.stroke();
    } else if (isQuarter) {
      ctx.strokeStyle = 'rgba(56, 45, 40, 0.6)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, 66);
      ctx.moveTo(x, h - 66);
      ctx.lineTo(x, h - 24);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(56, 45, 40, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, 46);
      ctx.moveTo(x, h - 46);
      ctx.lineTo(x, h - 24);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Crisp radial stone texture for the round 12-bar dial (fixes blocky/stretched UVs). */
export function createRoundDialFaceTexture(): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#ece6db';
  ctx.fillRect(0, 0, size, size);

  const rand = mulberry32(414);
  // Concentric marble grain rings
  for (let r = 20; r < size * 0.5; r += 8) {
    ctx.strokeStyle = `rgba(56, 45, 40, ${(0.015 + rand() * 0.025).toFixed(3)})`;
    ctx.lineWidth = 3 + rand() * 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Fine stone speckles
  for (let i = 0; i < 4000; i++) {
    const a = rand() * Math.PI * 2;
    const rad = Math.sqrt(rand()) * size * 0.49;
    ctx.fillStyle =
      rand() > 0.5 ? 'rgba(56,45,40,0.06)' : 'rgba(255,252,246,0.12)';
    ctx.fillRect(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 2, 2);
  }

  // Crisp concentric cornflower and espresso rings
  const ringRadii = [0.22, 0.34, 0.43, 0.475];
  ringRadii.forEach((f, idx) => {
    ctx.strokeStyle = idx === 2 ? '#5674c9' : 'rgba(56, 45, 40, 0.45)';
    ctx.lineWidth = idx === 2 ? 4 : 2;
    ctx.beginPath();
    ctx.arc(cx, cy, size * f, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 12 radial masonry division lines + 60 minor tick marks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isMajor = i % 5 === 0;
    const r0 = size * (isMajor ? 0.16 : 0.44);
    const r1 = size * 0.475;
    ctx.strokeStyle = isMajor ? 'rgba(56,45,40,0.55)' : 'rgba(56,45,40,0.22)';
    ctx.lineWidth = isMajor ? 2.6 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Crisp painted architectural plaque texture for Graviton module pylons. */
export function createPlaqueTexture(
  title: string,
  subtitle?: string,
  dark = false
): THREE.CanvasTexture {
  const w = 512;
  const h = 192;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = dark ? '#382d28' : '#f1ece2';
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

/** Create the shared PBR material bank for the entire observatory. */
export function createMaterialBank(): MaterialBank {
  const disposables: Array<{ dispose: () => void }> = [];

  const stoneMaps = makeStoneMaps(512, 101, [237, 232, 223], 8, 4, 0.14, 10, 0.065);
  stoneMaps.map.repeat.set(1.5, 1.5);
  stoneMaps.bumpMap.repeat.set(1.5, 1.5);
  disposables.push(stoneMaps.map, stoneMaps.bumpMap);

  const warmMaps = makeStoneMaps(512, 202, [225, 214, 198], 8, 4, 0.18, 12, 0.07);
  warmMaps.map.repeat.set(1.4, 1.4);
  warmMaps.bumpMap.repeat.set(1.4, 1.4);
  disposables.push(warmMaps.map, warmMaps.bumpMap);

  const deepMaps = makeStoneMaps(512, 303, [196, 184, 168], 6, 3, 0.22, 14, 0.075);
  deepMaps.map.repeat.set(1.2, 1.2);
  deepMaps.bumpMap.repeat.set(1.2, 1.2);
  disposables.push(deepMaps.map, deepMaps.bumpMap);

  const plazaMaps = makeStoneMaps(512, 404, [232, 225, 213], 6, 6, 0.13, 9, 0.055);
  plazaMaps.map.repeat.set(22, 22);
  plazaMaps.bumpMap.repeat.set(22, 22);
  disposables.push(plazaMaps.map, plazaMaps.bumpMap);

  const marbleMaps = makeStoneMaps(512, 505, [244, 240, 232], 4, 4, 0.06, 6, 0.04);
  disposables.push(marbleMaps.map, marbleMaps.bumpMap);

  const domeMaps = makeStoneMaps(256, 606, [86, 116, 201], 4, 4, 0.04, 8, 0.045);
  disposables.push(domeMaps.map, domeMaps.bumpMap);

  const contactShadowTexture = makeContactShadowTexture();
  disposables.push(contactShadowTexture);

  const stone = new THREE.MeshStandardMaterial({
    map: stoneMaps.map,
    bumpMap: stoneMaps.bumpMap,
    bumpScale: 0.035,
    roughness: 0.87,
    metalness: 0.02,
  });

  const stoneWarm = new THREE.MeshStandardMaterial({
    map: warmMaps.map,
    bumpMap: warmMaps.bumpMap,
    bumpScale: 0.04,
    roughness: 0.89,
    metalness: 0.02,
  });

  const stoneDeep = new THREE.MeshStandardMaterial({
    map: deepMaps.map,
    bumpMap: deepMaps.bumpMap,
    bumpScale: 0.045,
    roughness: 0.91,
    metalness: 0.03,
  });

  const plaza = new THREE.MeshStandardMaterial({
    map: plazaMaps.map,
    bumpMap: plazaMaps.bumpMap,
    bumpScale: 0.028,
    roughness: 0.92,
    metalness: 0.01,
  });

  const marble = new THREE.MeshStandardMaterial({
    map: marbleMaps.map,
    bumpMap: marbleMaps.bumpMap,
    bumpScale: 0.015,
    roughness: 0.62,
    metalness: 0.04,
  });

  const cornflowerDome = new THREE.MeshStandardMaterial({
    map: domeMaps.map,
    bumpMap: domeMaps.bumpMap,
    bumpScale: 0.018,
    roughness: 0.44,
    metalness: 0.06,
  });

  const cornflowerAccent = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5674c9'),
    roughness: 0.52,
    metalness: 0.05,
  });

  const brass = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#b08d55'),
    roughness: 0.34,
    metalness: 0.78,
  });

  const espressoInk = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#382d28'),
    roughness: 0.78,
    metalness: 0.06,
  });

  const lampGlow = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffe2ae'),
    emissive: new THREE.Color('#f4b45e'),
    emissiveIntensity: 0.15,
    roughness: 0.28,
    metalness: 0.0,
  });

  // Gentle translucent animated water shader (soft waves, Fresnel sky sheen, visible submerged steps)
  const water = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color('#354f99') },
      uShallowColor: { value: new THREE.Color('#6f8bd6') },
      uSkyColor: { value: new THREE.Color('#dce4f7') },
      uOpacity: { value: 0.78 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      void main() {
        vUv = uv;
        vec3 p = position;
        float w1 = sin(p.x * 1.15 + uTime * 0.95) * 0.032;
        float w2 = cos(p.y * 1.45 - uTime * 0.78) * 0.025;
        float w3 = sin((p.x + p.y) * 2.1 + uTime * 1.35) * 0.014;
        p.z += w1 + w2 + w3;

        float dx = cos(p.x * 1.15 + uTime * 0.95) * 0.036 + cos((p.x + p.y) * 2.1 + uTime * 1.35) * 0.029;
        float dy = -sin(p.y * 1.45 - uTime * 0.78) * 0.036 + cos((p.x + p.y) * 2.1 + uTime * 1.35) * 0.029;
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
        float fresnel = pow(1.0 - max(dot(viewDir, vNormalW), 0.0), 3.0);
        float edgeDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
        float edgeFoam = smoothstep(0.06, 0.0, edgeDist) * 0.16;
        vec3 base = mix(uDeepColor, uShallowColor, smoothstep(0.0, 0.35, edgeDist));
        vec3 col = mix(base, uSkyColor, fresnel * 0.58) + edgeFoam;
        float alpha = clamp(uOpacity - fresnel * 0.08 + edgeFoam * 0.25, 0.62, 0.88);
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
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
