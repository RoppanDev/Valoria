import * as THREE from 'three';
import defaultConfig from './config.json' with { type: 'json' };

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

function clampNum(value, fallback, min, max) {
  if (value === null || value === undefined || value === '') return fallback;
  const n = Number(value);
  return THREE.MathUtils.clamp(Number.isFinite(n) ? n : fallback, min, max);
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shiftColor(hex, lightnessDelta, satScale = 1) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(
    hsl.h,
    clamp(hsl.s * satScale, 0, 1),
    clamp(hsl.l + lightnessDelta, 0.04, 0.96)
  );
  return `#${c.getHexString()}`;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function drawMapleLeaf(ctx, r) {
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.18);
  ctx.lineTo(r * 0.26, -r * 0.34);
  ctx.lineTo(r * 0.96, -r * 0.44);
  ctx.lineTo(r * 0.52, r * 0.08);
  ctx.lineTo(r * 0.88, r * 0.42);
  ctx.lineTo(r * 0.28, r * 0.48);
  ctx.lineTo(r * 0.14, r * 0.92);
  ctx.lineTo(0, r * 0.62);
  ctx.lineTo(-r * 0.14, r * 0.92);
  ctx.lineTo(-r * 0.28, r * 0.48);
  ctx.lineTo(-r * 0.88, r * 0.42);
  ctx.lineTo(-r * 0.52, r * 0.08);
  ctx.lineTo(-r * 0.96, -r * 0.44);
  ctx.lineTo(-r * 0.26, -r * 0.34);
  ctx.closePath();
  ctx.fill();
}

function drawBlossom(ctx, r, petals) {
  for (let p = 0; p < petals; p++) {
    const a = (p / petals) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(
      Math.cos(a) * r * 0.48,
      Math.sin(a) * r * 0.48,
      r * 0.52,
      r * 0.38,
      a,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
}

function drawDroopingStrand(ctx, len, width, curve) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(curve - width, len * 0.42, curve * 1.15, len);
  ctx.quadraticCurveTo(curve + width, len * 0.42, 0, 0);
  ctx.closePath();
  ctx.fill();
}

/**
 * Menghasilkan alphaMap hitam-putih per spesies (anti black-outline).
 * Daun digambar per ranting kecil agar menyisakan celah alami di siluet.
 */
function createTreeLeafAlphaMap(variant, textureSize, rng) {
  const canvas = document.createElement('canvas');
  canvas.width = textureSize;
  canvas.height = textureSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak tersedia untuk tekstur daun pohon.');

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, textureSize, textureSize);

  const cx = textureSize * 0.5;
  const cy = textureSize * 0.5;
  const safeBorder = textureSize * 0.085;
  const blurPx = variant.leafBlur ?? 0.45;
  const shape = variant.leafShape ?? 'oak';
  const canFilter = 'filter' in ctx;

  if (canFilter && blurPx > 0) {
    ctx.filter = `blur(${blurPx}px)`;
  }

  ctx.fillStyle = '#ffffff';

  if (shape === 'willow') {
    const strandCount = 56;
    for (let i = 0; i < strandCount; i++) {
      const spreadX = (rng() - 0.5) * textureSize * 0.56;
      const startY = textureSize * (0.1 + rng() * 0.44);
      const len = textureSize * (0.24 + rng() * 0.25);
      const maxLen = textureSize - safeBorder * 0.65 - startY;
      if (maxLen < textureSize * 0.08) continue;

      const x = clamp(cx + spreadX, safeBorder, textureSize - safeBorder);
      const finalLen = Math.min(len, maxLen);
      const width = textureSize * (0.015 + rng() * 0.014);
      const curve = (rng() - 0.5) * textureSize * 0.16;

      ctx.save();
      ctx.translate(x, startY);
      ctx.rotate((rng() - 0.5) * 0.45);
      drawDroopingStrand(ctx, finalLen, width, curve);
      ctx.restore();
    }
    for (let i = 0; i < 36; i++) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * textureSize * 0.26;
      const x = clamp(cx + Math.cos(a) * d, safeBorder, textureSize - safeBorder);
      const y = clamp(cy * 0.85 + Math.sin(a) * d, safeBorder, textureSize - safeBorder);
      const rx = textureSize * (0.014 + rng() * 0.012);
      const ry = rx * (2.6 + rng() * 1.4);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((rng() - 0.5) * 0.9);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (shape === 'maple') {
    const sprigCount = 11;
    for (let s = 0; s < sprigCount; s++) {
      const sa = (s / sprigCount) * Math.PI * 2 + (rng() - 0.5) * 0.45;
      const sd = (s < 3 ? rng() * 0.12 : 0.14 + rng() * 0.17) * textureSize;
      const sx = cx + Math.cos(sa) * sd;
      const sy = cy + Math.sin(sa) * sd;
      const leavesInSprig = 6 + Math.floor(rng() * 4);

      for (let i = 0; i < leavesInSprig; i++) {
        const a = rng() * Math.PI * 2;
        const d = Math.sqrt(rng()) * textureSize * 0.13;
        const r = textureSize * (0.036 + rng() * 0.024);
        const lx = clamp(sx + Math.cos(a) * d, safeBorder + r, textureSize - safeBorder - r);
        const ly = clamp(sy + Math.sin(a) * d, safeBorder + r, textureSize - safeBorder - r);

        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rng() * Math.PI * 2);
        drawMapleLeaf(ctx, r);
        ctx.restore();
      }
    }
  } else if (shape === 'blossom') {
    const sprigCount = 12;
    for (let s = 0; s < sprigCount; s++) {
      const sa = (s / sprigCount) * Math.PI * 2 + (rng() - 0.5) * 0.4;
      const sd = (s < 3 ? rng() * 0.1 : 0.14 + rng() * 0.18) * textureSize;
      const sx = cx + Math.cos(sa) * sd;
      const sy = cy - textureSize * 0.02 + Math.sin(sa) * sd;
      const flowers = 7 + Math.floor(rng() * 4);

      for (let i = 0; i < flowers; i++) {
        const a = rng() * Math.PI * 2;
        const d = Math.sqrt(rng()) * textureSize * 0.115;
        const r = textureSize * (0.028 + rng() * 0.022);
        const lx = clamp(sx + Math.cos(a) * d, safeBorder + r, textureSize - safeBorder - r);
        const ly = clamp(sy + Math.sin(a) * d, safeBorder + r, textureSize - safeBorder - r);

        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rng() * Math.PI * 2);
        drawBlossom(ctx, r, 5);
        ctx.restore();
      }
    }
    for (let i = 0; i < 20; i++) {
      const lx = clamp(cx + (rng() - 0.5) * textureSize * 0.52, safeBorder, textureSize - safeBorder);
      const startY = textureSize * (0.58 + rng() * 0.12);
      const count = 3 + Math.floor(rng() * 3);
      for (let k = 0; k < count; k++) {
        const r = textureSize * (0.02 + rng() * 0.013) * (1 - k * 0.12);
        const ly = clamp(startY + k * textureSize * 0.042, safeBorder + r, textureSize - safeBorder - r);
        ctx.save();
        ctx.translate(lx + (rng() - 0.5) * textureSize * 0.025, ly);
        drawBlossom(ctx, r, 4);
        ctx.restore();
      }
    }
  } else if (shape === 'sakura') {
    const sprigCount = 13;
    for (let s = 0; s < sprigCount; s++) {
      const sa = (s / sprigCount) * Math.PI * 2 + (rng() - 0.5) * 0.4;
      const sd = (s < 3 ? rng() * 0.11 : 0.14 + rng() * 0.17) * textureSize;
      const sx = cx + Math.cos(sa) * sd;
      const sy = cy - textureSize * 0.03 + Math.sin(sa) * sd * 0.9;
      const petals = 10 + Math.floor(rng() * 5);

      for (let i = 0; i < petals; i++) {
        const a = rng() * Math.PI * 2;
        const d = Math.sqrt(rng()) * textureSize * 0.12;
        const rx = textureSize * (0.019 + rng() * 0.015);
        const ry = rx * (1.2 + rng() * 0.45);
        const lx = clamp(sx + Math.cos(a) * d, safeBorder + ry, textureSize - safeBorder - ry);
        const ly = clamp(sy + Math.sin(a) * d, safeBorder + ry, textureSize - safeBorder - ry);

        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rng() * Math.PI * 2);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    for (let i = 0; i < 18; i++) {
      const tx = cx + (rng() - 0.5) * textureSize * 0.56;
      const startY = textureSize * (0.56 + rng() * 0.12);
      const steps = 4 + Math.floor(rng() * 4);
      for (let k = 0; k < steps; k++) {
        const rx = textureSize * (0.013 + rng() * 0.009) * (1 - k * 0.08);
        const ry = rx * 1.45;
        const lx = clamp(tx + Math.sin(k * 1.1) * textureSize * 0.014, safeBorder + ry, textureSize - safeBorder - ry);
        const ly = clamp(startY + k * textureSize * 0.035, safeBorder + ry, textureSize - safeBorder - ry);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate((rng() - 0.5) * 0.9);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  } else {
    const sprigCount = 14;
    for (let s = 0; s < sprigCount; s++) {
      const sa = (s / sprigCount) * Math.PI * 2 + (rng() - 0.5) * 0.4;
      const sd = (s < 3 ? rng() * 0.11 : 0.15 + rng() * 0.18) * textureSize;
      const sx = cx + Math.cos(sa) * sd;
      const sy = cy + Math.sin(sa) * sd;
      const leafCount = 10 + Math.floor(rng() * 5);

      for (let i = 0; i < leafCount; i++) {
        const a = rng() * Math.PI * 2;
        const d = Math.sqrt(rng()) * textureSize * 0.12;
        const rx = textureSize * (0.02 + rng() * 0.016);
        const ry = rx * (1.28 + rng() * 0.45);
        const lx = clamp(sx + Math.cos(a) * d, safeBorder + ry, textureSize - safeBorder - ry);
        const ly = clamp(sy + Math.sin(a) * d, safeBorder + ry, textureSize - safeBorder - ry);

        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rng() * Math.PI * 2);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  if (canFilter) {
    ctx.filter = 'none';
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function createBarkTexture(seed) {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak tersedia untuk tekstur kulit kayu.');

  const rng = seededRandom(seed);
  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 65; i++) {
    const x0 = rng() * w;
    const isLight = rng() > 0.56;
    ctx.strokeStyle = isLight ? 'rgba(255,255,255,0.28)' : 'rgba(42,36,30,0.42)';
    ctx.lineWidth = 1.5 + rng() * 3.8;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    const wave = (rng() - 0.5) * 14;
    ctx.bezierCurveTo(x0 + wave, h * 0.33, x0 - wave, h * 0.66, x0 + (rng() - 0.5) * 6, h);
    ctx.stroke();
  }

  for (let k = 0; k < 5; k++) {
    const kx = 16 + rng() * (w - 32);
    const ky = 20 + rng() * (h - 40);
    ctx.strokeStyle = 'rgba(38,32,26,0.36)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(kx, ky, 4 + rng() * 4, 11 + rng() * 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createTreeShadowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak tersedia untuk tekstur bayangan pohon.');

  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.30)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.14)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function mergeIndexedGeometries(geometries) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  let vertexOffset = 0;

  for (let g = 0; g < geometries.length; g++) {
    const geo = geometries[g];
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const uv = geo.attributes.uv;
    const col = geo.attributes.color;
    const idx = geo.index;

    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      normals.push(norm ? norm.getX(i) : 0, norm ? norm.getY(i) : 1, norm ? norm.getZ(i) : 0);
      uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      colors.push(col ? col.getX(i) : 1, col ? col.getY(i) : 1, col ? col.getZ(i) : 1);
    }

    if (idx) {
      for (let k = 0; k < idx.count; k++) {
        indices.push(idx.getX(k) + vertexOffset);
      }
    } else {
      for (let k = 0; k < pos.count; k++) {
        indices.push(vertexOffset + k);
      }
    }
    vertexOffset += pos.count;
    geo.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  merged.setIndex(indices);
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

function buildCurvedBranchGeometry(branchDef, barkColor, barkDarkColor, phase) {
  const pts = branchDef.points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubularSegs = branchDef.tubularSegs ?? 14;
  const radialSegs = branchDef.radialSegs ?? 8;
  const rStart = branchDef.rStart ?? 0.28;
  const rEnd = branchDef.rEnd ?? 0.08;
  const flare = branchDef.flare ?? 0;
  const ridgeAmp = branchDef.ridgeAmp ?? 0.075;

  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  const colLight = new THREE.Color(barkColor);
  const colDark = new THREE.Color(barkDarkColor);
  const tempCol = new THREE.Color();
  const center = new THREE.Vector3();
  const p = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, center);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    let baseR = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.88));
    if (flare > 0 && t < 0.26) {
      const ft = 1 - t / 0.26;
      baseR += flare * ft * ft;
    }

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const rootBoost = flare > 0 && t < 0.26 ? (1 - t / 0.26) * 0.22 * Math.cos(theta * 4 + phase) : 0;
      const ridge =
        1 +
        rootBoost +
        Math.sin(theta * 4 + t * 5.2 + phase) * ridgeAmp +
        Math.cos(theta * 3 - t * 3.6) * (ridgeAmp * 0.55);
      const localR = baseR * Math.max(0.55, ridge);

      p.copy(center)
        .addScaledVector(N, Math.cos(theta) * localR)
        .addScaledVector(B, Math.sin(theta) * localR);

      positions.push(p.x, p.y, p.z);
      uvs.push(u * 2.0, t * (branchDef.uvScaleY ?? 2.4));

      const grooveT = clamp((ridge - (1 - ridgeAmp)) / (ridgeAmp * 2 || 1), 0, 1);
      const shadeT = clamp(t * 0.44 + grooveT * 0.36 + (branchDef.shadeBias ?? 0.22), 0, 1);
      tempCol.copy(colDark).lerp(colLight, shadeT);
      colors.push(tempCol.r, tempCol.g, tempCol.b);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const tipCenter = curve.getPointAt(1);
  const tipIdx = positions.length / 3;
  positions.push(tipCenter.x, tipCenter.y, tipCenter.z);
  uvs.push(0.5, 1.0);
  colors.push(colDark.r, colDark.g, colDark.b);
  const lastRingStart = tubularSegs * stride;
  for (let j = 0; j < radialSegs; j++) {
    indices.push(lastRingStart + j, lastRingStart + j + 1, tipIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildTreeFoliageGeometry(variant, blueprint, rng) {
  const basePlane = new THREE.PlaneGeometry(1, 1, 1, 1);
  const srcPos = basePlane.attributes.position;
  const srcUv = basePlane.attributes.uv;
  const srcIndex = basePlane.index;

  const positions = [];
  const uvs = [];
  const indices = [];
  const lobeCenters = [];
  const coreFlags = [];
  let vertexOffset = 0;

  const zAxis = new THREE.Vector3(0, 0, 1);
  const outDir = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const baseQuat = new THREE.Quaternion();
  const jitterQuat = new THREE.Quaternion();
  const jitterEuler = new THREE.Euler();
  const cardQuat = new THREE.Quaternion();
  const matrix = new THREE.Matrix4();
  const tmpVec = new THREE.Vector3();
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const pivotY = blueprint.crownPivotY;

  function appendCard(cardPos, rotationQuat, w, h, lobeCenter, isCore) {
    scale.set(w, h, 1);
    matrix.compose(cardPos, rotationQuat, scale);

    for (let v = 0; v < srcPos.count; v++) {
      tmpVec.fromBufferAttribute(srcPos, v).applyMatrix4(matrix);
      positions.push(tmpVec.x, tmpVec.y - pivotY, tmpVec.z);
      uvs.push(srcUv.getX(v), srcUv.getY(v));
      lobeCenters.push(lobeCenter.x, lobeCenter.y - pivotY, lobeCenter.z);
      coreFlags.push(isCore ? 1 : 0);
    }

    for (let k = 0; k < srcIndex.count; k++) {
      indices.push(srcIndex.getX(k) + vertexOffset);
    }
    vertexOffset += srcPos.count;
  }

  let minY = Infinity;
  let maxY = -Infinity;
  const canopyCenter = new THREE.Vector3();
  let totalWeight = 0;

  blueprint.lobes.forEach((lobe) => {
    canopyCenter.x += lobe.x * lobe.cardCount;
    canopyCenter.y += (lobe.y - pivotY) * lobe.cardCount;
    canopyCenter.z += lobe.z * lobe.cardCount;
    totalWeight += lobe.cardCount;
  });
  if (totalWeight > 0) canopyCenter.divideScalar(totalWeight);

  blueprint.lobes.forEach((lobe) => {
    const centerVec = new THREE.Vector3(lobe.x, lobe.y, lobe.z);
    const coreCount = lobe.coreCount ?? 3;
    const isWillow = variant.leafShape === 'willow';

    for (let i = 0; i < coreCount; i++) {
      const a = (i / Math.max(1, coreCount)) * Math.PI + (rng() - 0.5) * 0.4;
      pos.set(
        lobe.x + (rng() - 0.5) * lobe.rx * 0.35,
        lobe.y + (rng() - 0.5) * lobe.ry * 0.35,
        lobe.z + (rng() - 0.5) * lobe.rz * 0.35
      );
      jitterEuler.set(
        isWillow ? (rng() - 0.5) * 0.25 : (rng() - 0.5) * 0.7,
        a,
        isWillow ? (rng() - 0.5) * 0.3 : rng() * Math.PI * 2
      );
      cardQuat.setFromEuler(jitterEuler);
      const sizeCore = lobe.cardSize * 1.18;
      appendCard(pos, cardQuat, sizeCore, sizeCore * (isWillow ? 1.38 : 1.0), centerVec, true);
    }

    for (let i = 0; i < lobe.cardCount; i++) {
      const t = (i + 0.5) / lobe.cardCount;
      const u = THREE.MathUtils.lerp(-0.92, 0.96, t);
      const ring = Math.sqrt(Math.max(0, 1 - u * u));
      const theta = goldenAngle * i + (rng() - 0.5) * 0.42;
      const radial = 0.62 + rng() * 0.42;

      const ox = Math.cos(theta) * ring * lobe.rx * radial;
      const oy = u * lobe.ry * radial - (lobe.drape && u < 0 ? -u * lobe.drape : 0);
      const oz = Math.sin(theta) * ring * lobe.rz * radial;

      pos.set(lobe.x + ox, lobe.y + oy, lobe.z + oz);

      if (isWillow) {
        const horizYaw = Math.atan2(ox, oz) + (rng() - 0.5) * 0.7;
        jitterEuler.set((rng() - 0.5) * 0.32 - 0.12, horizYaw, (rng() - 0.5) * 0.28);
        cardQuat.setFromEuler(jitterEuler);
      } else {
        outDir.set(ox, oy + (lobe.drape ? -0.18 : 0.08), oz);
        if (outDir.lengthSq() < 1e-6) outDir.set(0, 1, 0);
        else outDir.normalize();

        baseQuat.setFromUnitVectors(zAxis, outDir);
        jitterEuler.set(
          (rng() - 0.5) * 0.78,
          (rng() - 0.5) * 0.78,
          lobe.drape ? (rng() - 0.5) * 0.65 : rng() * Math.PI * 2
        );
        jitterQuat.setFromEuler(jitterEuler);
        cardQuat.copy(baseQuat).multiply(jitterQuat);
      }

      const w = lobe.cardSize * (0.86 + rng() * 0.34);
      const h = isWillow ? w * (1.28 + rng() * 0.32) : w * (0.9 + rng() * 0.28);
      appendCard(pos, cardQuat, w, h, centerVec, false);
    }
  });

  basePlane.dispose();

  for (let i = 1; i < positions.length; i += 3) {
    if (positions[i] < minY) minY = positions[i];
    if (positions[i] > maxY) maxY = positions[i];
  }

  const heightSpan = Math.max(0.001, maxY - minY);
  const vertCount = positions.length / 3;
  const normals = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);

  const shadowCol = new THREE.Color(variant.shadowColor);
  const baseCol = new THREE.Color(variant.baseColor);
  const lightCol = new THREE.Color(variant.lightColor);
  const tempCol = new THREE.Color();
  const nLobe = new THREE.Vector3();
  const nCanopy = new THREE.Vector3();
  const nFinal = new THREE.Vector3();

  for (let v = 0; v < vertCount; v++) {
    const px = positions[v * 3];
    const py = positions[v * 3 + 1];
    const pz = positions[v * 3 + 2];
    const lcx = lobeCenters[v * 3];
    const lcy = lobeCenters[v * 3 + 1];
    const lcz = lobeCenters[v * 3 + 2];

    nLobe.set(px - lcx, py - lcy, pz - lcz);
    if (nLobe.lengthSq() < 1e-6) nLobe.set(0, 1, 0);
    else nLobe.normalize();

    nCanopy.set(px - canopyCenter.x, py - canopyCenter.y, pz - canopyCenter.z);
    if (nCanopy.lengthSq() < 1e-6) nCanopy.set(0, 1, 0);
    else nCanopy.normalize();

    nFinal.copy(nLobe).multiplyScalar(0.68).addScaledVector(nCanopy, 0.32);
    nFinal.y += 0.28;
    nFinal.normalize();

    normals[v * 3] = nFinal.x;
    normals[v * 3 + 1] = nFinal.y;
    normals[v * 3 + 2] = nFinal.z;

    const globalH = clamp((py - minY) / heightSpan, 0, 1);
    const localH = clamp((nLobe.y + 1) * 0.5, 0, 1);
    const shadeT = clamp(globalH * 0.68 + localH * 0.32, 0, 1);

    if (shadeT < 0.48) {
      tempCol.copy(shadowCol).lerp(baseCol, shadeT / 0.48);
    } else {
      tempCol.copy(baseCol).lerp(lightCol, (shadeT - 0.48) / 0.52);
    }
    if (coreFlags[v] === 1) {
      tempCol.lerp(shadowCol, 0.4);
    }

    colors[v * 3] = tempCol.r;
    colors[v * 3 + 1] = tempCol.g;
    colors[v * 3 + 2] = tempCol.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

function getTreeBlueprint(variantId) {
  if (variantId === 'frost') {
    return {
      crownPivotY: 2.0,
      branches: [
        {
          points: [[0.0, -0.18, 0.0], [0.28, 0.65, 0.05], [0.32, 1.45, -0.05], [0.02, 2.35, 0.0]],
          rStart: 0.4,
          rEnd: 0.16,
          flare: 0.24,
          tubularSegs: 14,
          radialSegs: 9,
        },
        {
          points: [[0.18, 1.55, 0.0], [-0.45, 2.1, 0.12], [-0.95, 2.55, 0.05]],
          rStart: 0.2,
          rEnd: 0.07,
          tubularSegs: 8,
          radialSegs: 6,
        },
        {
          points: [[0.22, 1.65, -0.05], [0.75, 2.15, -0.1], [1.1, 2.6, 0.08]],
          rStart: 0.18,
          rEnd: 0.06,
          tubularSegs: 8,
          radialSegs: 6,
        },
      ],
      lobes: [
        { x: 0.05, y: 3.1, z: 0.0, rx: 1.25, ry: 0.92, rz: 1.15, cardCount: 24, cardSize: 1.55, drape: 0.35 },
        { x: -1.12, y: 2.45, z: 0.18, rx: 0.95, ry: 1.02, rz: 0.92, cardCount: 22, cardSize: 1.42, drape: 0.62 },
        { x: 1.05, y: 2.55, z: -0.15, rx: 0.92, ry: 0.95, rz: 0.88, cardCount: 20, cardSize: 1.38, drape: 0.55 },
        { x: -0.25, y: 2.5, z: 0.92, rx: 0.85, ry: 0.85, rz: 0.72, cardCount: 14, cardSize: 1.32, drape: 0.48 },
        { x: 0.18, y: 2.55, z: -0.88, rx: 0.85, ry: 0.85, rz: 0.72, cardCount: 14, cardSize: 1.32, drape: 0.48 },
      ],
    };
  }

  if (variantId === 'sakura') {
    return {
      crownPivotY: 2.75,
      branches: [
        {
          points: [[0.0, -0.18, 0.0], [-0.08, 0.9, 0.05], [0.22, 1.85, -0.04], [0.02, 2.7, 0.0]],
          rStart: 0.3,
          rEnd: 0.17,
          flare: 0.22,
          tubularSegs: 16,
          radialSegs: 9,
        },
        {
          points: [[0.08, 2.42, 0.0], [-0.68, 2.98, 0.1], [-1.22, 3.82, 0.14]],
          rStart: 0.16,
          rEnd: 0.05,
          tubularSegs: 10,
          radialSegs: 7,
        },
        {
          points: [[0.08, 2.52, -0.02], [0.68, 3.05, -0.12], [1.02, 4.02, -0.06]],
          rStart: 0.15,
          rEnd: 0.05,
          tubularSegs: 10,
          radialSegs: 7,
        },
        {
          points: [[0.45, 2.9, -0.06], [0.2, 3.72, 0.28], [0.05, 4.35, 0.18]],
          rStart: 0.11,
          rEnd: 0.04,
          tubularSegs: 8,
          radialSegs: 6,
        },
      ],
      lobes: [
        { x: -1.15, y: 4.18, z: 0.12, rx: 1.18, ry: 0.96, rz: 1.05, cardCount: 24, cardSize: 1.5, drape: 0.5 },
        { x: -0.15, y: 4.78, z: -0.05, rx: 1.28, ry: 0.95, rz: 1.12, cardCount: 26, cardSize: 1.58, drape: 0.32 },
        { x: 1.02, y: 4.18, z: -0.08, rx: 1.05, ry: 0.88, rz: 0.96, cardCount: 20, cardSize: 1.44, drape: 0.48 },
        { x: -1.78, y: 3.62, z: 0.08, rx: 0.72, ry: 0.82, rz: 0.74, cardCount: 14, cardSize: 1.26, drape: 0.58 },
        { x: 0.22, y: 3.92, z: 0.78, rx: 0.82, ry: 0.72, rz: 0.72, cardCount: 14, cardSize: 1.32, drape: 0.42 },
      ],
    };
  }

  if (variantId === 'emerald') {
    return {
      crownPivotY: 1.65,
      branches: [
        {
          points: [[0.0, -0.18, 0.0], [0.06, 0.95, 0.03], [-0.08, 2.15, -0.02], [0.04, 3.65, 0.0]],
          rStart: 0.16,
          rEnd: 0.04,
          flare: 0.11,
          tubularSegs: 14,
          radialSegs: 7,
        },
        {
          points: [[0.04, 0.95, 0.0], [0.42, 1.58, 0.1], [0.68, 2.55, 0.04]],
          rStart: 0.08,
          rEnd: 0.025,
          tubularSegs: 8,
          radialSegs: 6,
        },
        {
          points: [[0.02, 1.15, 0.02], [-0.36, 1.78, -0.08], [-0.52, 2.85, -0.04]],
          rStart: 0.075,
          rEnd: 0.025,
          tubularSegs: 8,
          radialSegs: 6,
        },
        {
          points: [[0.38, 1.48, 0.08], [0.88, 1.75, -0.05], [1.02, 1.45, -0.12]],
          rStart: 0.045,
          rEnd: 0.018,
          tubularSegs: 6,
          radialSegs: 5,
        },
      ],
      lobes: [
        { x: 0.0, y: 2.38, z: 0.0, rx: 0.92, ry: 0.95, rz: 0.88, cardCount: 22, cardSize: 1.32, coreCount: 4 },
        { x: 0.02, y: 3.38, z: 0.02, rx: 0.86, ry: 0.95, rz: 0.84, cardCount: 22, cardSize: 1.3, coreCount: 4 },
        { x: -0.04, y: 4.35, z: -0.02, rx: 0.68, ry: 0.82, rz: 0.68, cardCount: 18, cardSize: 1.18, coreCount: 3 },
        { x: 0.48, y: 2.75, z: 0.25, rx: 0.56, ry: 0.72, rz: 0.56, cardCount: 12, cardSize: 1.08, coreCount: 2 },
        { x: -0.45, y: 2.85, z: -0.15, rx: 0.54, ry: 0.7, rz: 0.54, cardCount: 12, cardSize: 1.06, coreCount: 2 },
      ],
    };
  }

  if (variantId === 'autumn') {
    return {
      crownPivotY: 2.1,
      branches: [
        {
          points: [
            [-0.45, -0.18, 0.0],
            [0.65, 0.48, 0.1],
            [0.35, 1.18, -0.08],
            [-0.52, 1.65, 0.04],
            [-0.08, 2.28, 0.0],
          ],
          rStart: 0.28,
          rEnd: 0.13,
          flare: 0.2,
          tubularSegs: 18,
          radialSegs: 9,
        },
        {
          points: [[-0.25, 1.98, 0.02], [-0.92, 2.38, 0.12], [-1.35, 2.58, 0.08]],
          rStart: 0.12,
          rEnd: 0.04,
          tubularSegs: 8,
          radialSegs: 6,
        },
        {
          points: [[-0.1, 2.08, 0.0], [0.75, 2.35, -0.1], [1.32, 2.48, 0.05]],
          rStart: 0.12,
          rEnd: 0.04,
          tubularSegs: 8,
          radialSegs: 6,
        },
      ],
      lobes: [
        { x: -0.08, y: 2.95, z: 0.0, rx: 1.15, ry: 0.72, rz: 1.08, cardCount: 24, cardSize: 1.44, drape: 0.2 },
        { x: -1.18, y: 2.52, z: 0.14, rx: 0.94, ry: 0.68, rz: 0.88, cardCount: 18, cardSize: 1.32, drape: 0.25 },
        { x: 1.12, y: 2.48, z: -0.1, rx: 0.98, ry: 0.66, rz: 0.9, cardCount: 18, cardSize: 1.34, drape: 0.25 },
        { x: 0.08, y: 2.58, z: 0.88, rx: 0.86, ry: 0.58, rz: 0.68, cardCount: 14, cardSize: 1.24, drape: 0.2 },
        { x: -0.14, y: 2.6, z: -0.85, rx: 0.84, ry: 0.58, rz: 0.68, cardCount: 14, cardSize: 1.24, drape: 0.2 },
      ],
    };
  }

  return {
    crownPivotY: 3.1,
    branches: [
      {
        points: [
          [0.0, -0.18, 0.0],
          [0.08, 1.05, 0.05],
          [0.32, 2.2, -0.06],
          [0.06, 3.25, 0.0],
        ],
        rStart: 0.44,
        rEnd: 0.24,
        flare: 0.3,
        tubularSegs: 16,
        radialSegs: 10,
      },
      {
        points: [[-0.22, 1.25, 0.06], [-0.58, 1.62, 0.14], [-0.78, 1.88, 0.2]],
        rStart: 0.15,
        rEnd: 0.03,
        tubularSegs: 6,
        radialSegs: 6,
      },
      {
        points: [[0.14, 2.75, 0.02], [-0.82, 3.35, 0.14], [-1.52, 4.18, 0.18]],
        rStart: 0.21,
        rEnd: 0.07,
        tubularSegs: 10,
        radialSegs: 7,
      },
      {
        points: [[0.18, 2.9, -0.04], [0.92, 3.45, -0.15], [1.62, 4.12, -0.08]],
        rStart: 0.2,
        rEnd: 0.065,
        tubularSegs: 10,
        radialSegs: 7,
      },
      {
        points: [[0.12, 3.1, 0.0], [0.35, 4.25, 0.08], [0.58, 5.25, 0.04]],
        rStart: 0.18,
        rEnd: 0.06,
        tubularSegs: 10,
        radialSegs: 7,
      },
      {
        points: [[0.28, 3.85, 0.05], [-0.35, 4.78, -0.18], [-0.62, 5.42, -0.12]],
        rStart: 0.12,
        rEnd: 0.04,
        tubularSegs: 8,
        radialSegs: 6,
      },
    ],
    lobes: [
      { x: 0.55, y: 5.75, z: 0.02, rx: 1.32, ry: 0.92, rz: 1.22, cardCount: 24, cardSize: 1.56, coreCount: 4 },
      { x: -0.62, y: 5.38, z: -0.1, rx: 1.12, ry: 0.85, rz: 1.04, cardCount: 20, cardSize: 1.44, coreCount: 3 },
      { x: -1.68, y: 4.32, z: 0.16, rx: 1.14, ry: 0.82, rz: 1.05, cardCount: 20, cardSize: 1.46, coreCount: 3 },
      { x: 1.58, y: 4.22, z: -0.08, rx: 1.18, ry: 0.8, rz: 1.08, cardCount: 20, cardSize: 1.48, coreCount: 3 },
      { x: 0.12, y: 4.48, z: 0.95, rx: 1.08, ry: 0.78, rz: 0.88, cardCount: 18, cardSize: 1.42, coreCount: 3 },
      { x: -0.05, y: 4.35, z: -0.95, rx: 1.05, ry: 0.78, rz: 0.88, cardCount: 16, cardSize: 1.4, coreCount: 3 },
    ],
  };
}

/**
 * Dinding batu berlubang lengkung (archway) yang benar-benar terbuka di tengah.
 */
function buildArchSpandrelGeo(outerW, totalH, archR, jambH, thickness) {
  const hw = outerW * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-hw, 0);
  s.lineTo(-archR, 0);
  s.lineTo(-archR, jambH);
  s.absarc(0, jambH, archR, Math.PI, 0, true);
  s.lineTo(archR, 0);
  s.lineTo(hw, 0);
  s.lineTo(hw, totalH);
  s.lineTo(-hw, totalH);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 10,
  });
  geo.translate(0, 0, -thickness * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Daun pintu ganda berujung lengkung agar pas rapat di dalam lengkungan batu.
 * side = 'left'  -> pivot di x = 0, daun membentang ke +X hingga r
 * side = 'right' -> pivot di x = 0, daun membentang ke -X hingga -r
 */
function buildArchDoorLeafGeo(r, jambH, thickness, side) {
  const s = new THREE.Shape();
  if (side === 'left') {
    s.moveTo(0, 0);
    s.lineTo(0, jambH);
    s.absarc(r, jambH, r, Math.PI, Math.PI * 0.5, true);
    s.lineTo(r, 0);
    s.closePath();
  } else {
    s.moveTo(-r, 0);
    s.lineTo(-r, jambH + r);
    s.absarc(-r, jambH, r, Math.PI * 0.5, 0, true);
    s.lineTo(0, 0);
    s.closePath();
  }
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.01,
    bevelSegments: 1,
    curveSegments: 8,
  });
  geo.translate(0, 0, -thickness * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Dinding segitiga gable tertutup yang sejajar sumbu Z (untuk sisi kiri/kanan rumah).
 */
function buildGableWallGeo(spanDepth, roofH, thickness) {
  const hd = spanDepth * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-hd, 0);
  s.lineTo(hd, 0);
  s.lineTo(0, roofH);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -thickness * 0.5);
  geo.rotateY(Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Bendera pennant ekor burung.
 */
function buildPennantGeo(length = 1.65, height = 0.68) {
  const hh = height * 0.5;
  const s = new THREE.Shape();
  s.moveTo(0, -hh);
  s.lineTo(length, -hh * 0.72);
  s.lineTo(length * 0.72, 0);
  s.lineTo(length, hh * 0.72);
  s.lineTo(0, hh);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.055,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -0.0275);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sistem Dunia / Bangunan & Dekorasi Valoria v2.
 * Rumah & Kastil realistis low-poly dengan pintu/gerbang interaktif
 * (klik/tap langsung atau tekan tombol E).
 */
export function createWorldSystem(options = {}) {
  const config = structuredClone(options.config ?? defaultConfig);
  config.village = config.village ?? {};

  const rawTreeSettings = config.treeSettings ?? defaultConfig.treeSettings ?? {};
  config.treeSettings = {
    textureSize: Math.floor(clampNum(rawTreeSettings.textureSize, 320, 64, 1024)),
    alphaTest: clampNum(rawTreeSettings.alphaTest, 0.44, 0.01, 0.99),
    castShadow: rawTreeSettings.castShadow === true,
    receiveShadow: rawTreeSettings.receiveShadow === true,
    showGroundShadow: rawTreeSettings.showGroundShadow !== false,
    windSwayStrength: clampNum(rawTreeSettings.windSwayStrength, 0.018, 0, 0.25),
    windSwaySpeed: clampNum(rawTreeSettings.windSwaySpeed, 1.35, 0, 8),
  };

  const rawVariants =
    config.treeVariants && Object.keys(config.treeVariants).length > 0
      ? config.treeVariants
      : structuredClone(defaultConfig.treeVariants ?? {});
  config.treeVariants = {};
  Object.entries(rawVariants).forEach(([id, v]) => {
    config.treeVariants[id] = {
      ...v,
      leafBlur: clampNum(v.leafBlur, 0.45, 0, 8),
      shadowRadius: clampNum(v.shadowRadius, 2.4, 0.2, 10),
    };
  });

  config.village.houses = (Array.isArray(config.village.houses) ? config.village.houses : [])
    .slice(0, 30)
    .map((house) => ({
      ...house,
      w: clampNum(house.w, 7.6, 4.8, 20),
      d: clampNum(house.d, 6.4, 4.2, 20),
      h: clampNum(house.h, 4.8, 3.6, 15),
    }));

  config.village.trees = (Array.isArray(config.village.trees) ? config.village.trees : [])
    .slice(0, 100)
    .map((tree) => ({
      ...tree,
      scale: clampNum(tree.scale, 1, 0.1, 5),
      variant: typeof tree.variant === 'string' && tree.variant.trim() ? tree.variant.trim() : 'oak',
      rotY:
        tree.rotY !== null && tree.rotY !== undefined && tree.rotY !== '' && Number.isFinite(Number(tree.rotY))
          ? Number(tree.rotY)
          : undefined,
    }));

  const recipe = options.recipe;
  const helpers = options.helpers ?? {};
  let scene = null;
  let camera = null;
  let events = null;
  let domEl = null;
  let prevCursor = '';
  let rootGroup = null;
  let worldCullOccluders = null;

  const matCache = new Map();
  const bakedMatCache = new Map();
  const treeAssetCache = new Map();
  const disposables = [];
  const animatedFlags = [];
  const animatedGlows = [];
  const animatedCanopies = [];
  const smokePuffs = [];
  const shaderUniforms = { uTime: { value: 0 } };
  let sharedTreeShadowGeo = null;
  let sharedTreeShadowTex = null;
  let elapsedTime = 0;

  // Frustum & distance culling (sinkron dengan fogFar)
  const cullables = [];
  let cullDistance = 80;
  let unsubAtmosphere = null;
  const projScreenMatrix = new THREE.Matrix4();
  const frustum = new THREE.Frustum();

  // Sistem pintu & gerbang interaktif
  const doors = [];
  const doorRaycastMeshes = [];
  const dynamicDoorPivots = new Set();
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const pointerDownPos = { x: 0, y: 0, active: false, pointerId: null };
  const tmpWorldPos = new THREE.Vector3();
  const hitMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  disposables.push(hitMat);

  function trackGeo(geo) {
    disposables.push(geo);
    return geo;
  }

  function mat(hex, opts = {}) {
    const em = opts.emissive ?? 0x000000;
    const emInt = opts.emissiveIntensity ?? 0;
    const side = opts.side ?? THREE.FrontSide;
    const key = `${hex}_${em}_${emInt}_${side}`;
    if (matCache.has(key)) return matCache.get(key);
    const m = new THREE.MeshLambertMaterial({
      color: hex,
      emissive: em,
      emissiveIntensity: emInt,
      side,
    });
    matCache.set(key, m);
    disposables.push(m);
    return m;
  }

  function makeMesh(geo, material, castShadow = false, receiveShadow = false) {
    disposables.push(geo);
    const m = new THREE.Mesh(geo, material);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    return m;
  }

  function addSharedMesh(parent, geo, material, castShadow = false, receiveShadow = false) {
    const m = new THREE.Mesh(geo, material);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    parent.add(m);
    return m;
  }

  function getBakedMaterial(key, side, emHex, emInt) {
    if (bakedMatCache.has(key)) return bakedMatCache.get(key);
    const m = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      vertexColors: true,
      side,
      emissive: emHex,
      emissiveIntensity: emInt,
    });
    bakedMatCache.set(key, m);
    disposables.push(m);
    return m;
  }

  function buildExcludeSet(includeDoorPivots) {
    const set = new Set();
    animatedFlags.forEach((f) => set.add(f));
    animatedGlows.forEach((g) => set.add(g));
    smokePuffs.forEach((p) => set.add(p.mesh));
    doorRaycastMeshes.forEach((m) => set.add(m));
    if (includeDoorPivots) {
      dynamicDoorPivots.forEach((pv) => set.add(pv));
    }
    return set;
  }

  function bakeStaticMeshes(target, excludeSet) {
    target.updateMatrixWorld(true);
    const invRoot = new THREE.Matrix4().copy(target.matrixWorld).invert();
    const relMat = new THREE.Matrix4();
    const buckets = new Map();
    const toRemove = [];
    const vColor = new THREE.Color();
    const matColor = new THREE.Color();

    function collect(node) {
      if (excludeSet.has(node)) return;
      if (node.isMesh && !node.isInstancedMesh && !node.isSkinnedMesh) {
        const m = node.material;
        if (
          m &&
          !Array.isArray(m) &&
          !m.transparent &&
          !m.map &&
          !m.alphaMap &&
          !m.isShaderMaterial &&
          !m.isRawShaderMaterial &&
          !m.isMeshBasicMaterial &&
          (m.isMeshLambertMaterial || m.isMeshStandardMaterial)
        ) {
          const raw = node.geometry;
          if (!raw || !raw.attributes?.position) return;

          const emHex = m.emissive ? m.emissive.getHex() : 0;
          const emInt = emHex !== 0 ? (m.emissiveIntensity ?? 1) : 0;
          const side = m.side ?? THREE.FrontSide;
          const key = `${side}_${emHex}_${emInt.toFixed(2)}`;
          let b = buckets.get(key);
          if (!b) {
            b = { side, emHex, emInt, positions: [], normals: [], colors: [] };
            buckets.set(key, b);
          }

          const g = raw.index ? raw.toNonIndexed() : raw.clone();
          relMat.multiplyMatrices(invRoot, node.matrixWorld);
          g.applyMatrix4(relMat);
          const flipped = relMat.determinant() < 0;
          if (flipped) {
            const pA = g.getAttribute('position');
            const cA = m.vertexColors ? g.getAttribute('color') : null;
            for (let i = 0; i < pA.count; i += 3) {
              const x1 = pA.getX(i + 1), y1 = pA.getY(i + 1), z1 = pA.getZ(i + 1);
              pA.setXYZ(i + 1, pA.getX(i + 2), pA.getY(i + 2), pA.getZ(i + 2));
              pA.setXYZ(i + 2, x1, y1, z1);
              if (cA) {
                const r1 = cA.getX(i + 1), g1 = cA.getY(i + 1), b1 = cA.getZ(i + 1);
                cA.setXYZ(i + 1, cA.getX(i + 2), cA.getY(i + 2), cA.getZ(i + 2));
                cA.setXYZ(i + 2, r1, g1, b1);
              }
            }
            pA.needsUpdate = true;
            if (cA) cA.needsUpdate = true;
          }
          g.computeVertexNormals();

          const pAttr = g.getAttribute('position');
          const nAttr = g.getAttribute('normal');
          const cAttr = m.vertexColors ? g.getAttribute('color') : null;
          if (m.color) matColor.copy(m.color);
          else matColor.setRGB(1, 1, 1);

          for (let i = 0; i < pAttr.count; i++) {
            b.positions.push(pAttr.getX(i), pAttr.getY(i), pAttr.getZ(i));
            b.normals.push(nAttr.getX(i), nAttr.getY(i), nAttr.getZ(i));
            if (cAttr) {
              vColor.setRGB(
                cAttr.getX(i) * matColor.r,
                cAttr.getY(i) * matColor.g,
                cAttr.getZ(i) * matColor.b
              );
            } else {
              vColor.copy(matColor);
            }
            b.colors.push(vColor.r, vColor.g, vColor.b);
          }

          g.dispose();
          toRemove.push(node);
        }
        return;
      }

      const kids = node.children;
      for (let i = 0; i < kids.length; i++) collect(kids[i]);
    }

    collect(target);

    for (let i = 0; i < toRemove.length; i++) {
      const mesh = toRemove[i];
      if (mesh.parent) mesh.parent.remove(mesh);
    }

    buckets.forEach((b, key) => {
      if (b.positions.length === 0) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.positions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.normals, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(b.colors, 3));
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
      disposables.push(geo);

      const bakedMesh = new THREE.Mesh(geo, getBakedMaterial(key, b.side, b.emHex, b.emInt));
      bakedMesh.castShadow = false;
      bakedMesh.receiveShadow = false;
      target.add(bakedMesh);
    });
  }

  function addCullable(obj, pad = 2.0) {
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const sphere = new THREE.Sphere();
    if (box.isEmpty()) {
      sphere.set(obj.position.clone(), 4 + pad);
    } else {
      box.getBoundingSphere(sphere);
      sphere.radius += pad;
    }
    cullables.push({ obj, sphere });
  }

  function isObjVisible(obj) {
    let cur = obj;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  }

  function registerDoor({ id, label, anchorObj, meshes, speed = 1.6, maxDist = 28, applyProgress }) {
    const entry = {
      id,
      label,
      anchorObj,
      isOpen: false,
      progress: 0,
      speed,
      maxDist,
      applyProgress,
    };
    doors.push(entry);
    meshes.forEach((m) => {
      m.userData.doorEntry = entry;
      doorRaycastMeshes.push(m);
      if (m.parent) dynamicDoorPivots.add(m.parent);
    });
    applyProgress(0);
    return entry;
  }

  function setDoorOpen(idOrEntry, open) {
    const entry = typeof idOrEntry === 'string'
      ? doors.find((d) => d.id === idOrEntry)
      : idOrEntry;
    if (!entry) return false;
    entry.isOpen = Boolean(open);
    events?.emit?.('world:doorToggle', {
      id: entry.id,
      label: entry.label,
      isOpen: entry.isOpen,
    });
    return true;
  }

  function toggleDoor(idOrEntry) {
    const entry = typeof idOrEntry === 'string'
      ? doors.find((d) => d.id === idOrEntry)
      : idOrEntry;
    if (!entry) return false;
    return setDoorOpen(entry, !entry.isOpen);
  }

  function pickDoorAtClient(clientX, clientY) {
    if (!domEl || !camera || doorRaycastMeshes.length === 0) return null;
    const rect = domEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(doorRaycastMeshes, false);
    if (hits.length === 0) return null;
    return hits[0].object.userData.doorEntry ?? null;
  }

  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointerDownPos.active = true;
    pointerDownPos.pointerId = e.pointerId;
    pointerDownPos.x = e.clientX;
    pointerDownPos.y = e.clientY;
  }

  function onPointerUp(e) {
    if (!pointerDownPos.active || e.pointerId !== pointerDownPos.pointerId) return;
    pointerDownPos.active = false;
    pointerDownPos.pointerId = null;
    const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (moved > 7) return;
    const entry = pickDoorAtClient(e.clientX, e.clientY);
    if (entry) toggleDoor(entry);
  }

  function onPointerMove(e) {
    if (!domEl || pointerDownPos.active || e.pointerType !== 'mouse') return;
    const entry = pickDoorAtClient(e.clientX, e.clientY);
    domEl.style.cursor = entry ? 'pointer' : prevCursor;
  }

  function onKeyDown(e) {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '')) return;
    if (e.code !== 'KeyE' || !camera || doors.length === 0) return;
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < doors.length; i++) {
      const d = doors[i];
      d.anchorObj.getWorldPosition(tmpWorldPos);
      const dist = tmpWorldPos.distanceTo(camera.position);
      if (dist <= d.maxDist && dist < bestDist) {
        bestDist = dist;
        best = d;
      }
    }
    if (best) toggleDoor(best);
  }

  function createShopSignTexture(type) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = type === 'blacksmith' ? '#4a2518' : '#2e1f47';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#e0b648';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 240, 112);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(type === 'blacksmith' ? 'PANDAI BESI' : 'ALKIMIA', 128, 66);
    const tex = new THREE.CanvasTexture(canvas);
    disposables.push(tex);
    return tex;
  }

  /**
   * Menambahkan jendela berbingkai, teralis silang, sill batu/kayu,
   * daun jendela terbuka (shutters), dan kotak bunga opsional.
   */
  function addWindowUnit(parent, opts) {
    const {
      x, y, z, rotY = 0, w = 0.96, h = 1.06,
      matFrame, matGlass, matShutter, matSill, matIron,
      flowerBox = false, matLeaf, matPetalA, matPetalB,
    } = opts;

    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;

    // Latar gelap & kaca hangat sedikit menjorok ke dalam bingkai
    wg.add(makeMesh(new THREE.BoxGeometry(w, h, 0.14), matFrame));
    const glass = makeMesh(new THREE.BoxGeometry(w - 0.18, h - 0.18, 0.1), matGlass, false, false);
    glass.position.z = 0.025;
    wg.add(glass);

    // Teralis silang jendela
    const vMull = makeMesh(new THREE.BoxGeometry(0.06, h - 0.12, 0.15), matFrame, false, false);
    vMull.position.z = 0.055;
    const hMull = makeMesh(new THREE.BoxGeometry(w - 0.12, 0.06, 0.15), matFrame, false, false);
    hMull.position.set(0, 0.06, 0.055);
    wg.add(vMull, hMull);

    // Ambang bawah (sill) & topi atas (lintel)
    const sill = makeMesh(new THREE.BoxGeometry(w + 0.24, 0.12, 0.28), matSill);
    sill.position.set(0, -h * 0.5 - 0.05, 0.08);
    const header = makeMesh(new THREE.BoxGeometry(w + 0.22, 0.13, 0.22), matFrame);
    header.position.set(0, h * 0.5 + 0.06, 0.04);
    wg.add(sill, header);

    // Daun jendela terbuka kiri & kanan + engsel besi
    if (matShutter) {
      const shW = w * 0.44;
      for (const sx of [-1, 1]) {
        const sh = new THREE.Group();
        sh.position.set(sx * (w * 0.5 + 0.03), 0, 0.08);
        sh.rotation.y = -sx * 0.26;
        const board = makeMesh(new THREE.BoxGeometry(shW, h - 0.04, 0.06), matShutter);
        board.position.x = sx * (shW * 0.5);
        sh.add(board);
        for (const hy of [-h * 0.3, h * 0.3]) {
          const strap = makeMesh(new THREE.BoxGeometry(shW * 0.85, 0.05, 0.08), matIron, false, false);
          strap.position.set(sx * (shW * 0.46), hy, 0.01);
          sh.add(strap);
        }
        wg.add(sh);
      }
    }

    // Kotak bunga kayu di bawah sill
    if (flowerBox && matLeaf) {
      const box = makeMesh(new THREE.BoxGeometry(w + 0.06, 0.2, 0.26), matFrame);
      box.position.set(0, -h * 0.5 - 0.16, 0.17);
      wg.add(box);
      const soil = makeMesh(new THREE.BoxGeometry(w - 0.06, 0.06, 0.18), mat(0x473322));
      soil.position.set(0, -h * 0.5 - 0.06, 0.17);
      wg.add(soil);
      for (let i = -2; i <= 2; i++) {
        const fx = i * ((w - 0.18) / 4.2);
        const tuft = makeMesh(new THREE.DodecahedronGeometry(0.11, 0), matLeaf, false, false);
        tuft.position.set(fx, -h * 0.5 - 0.01, 0.17 + (i % 2 === 0 ? 0.02 : -0.02));
        tuft.scale.set(1.1, 0.8, 0.9);
        wg.add(tuft);
        if (Math.abs(i) % 2 === 1 && matPetalA) {
          const fl = makeMesh(new THREE.OctahedronGeometry(0.055, 0), i < 0 ? matPetalA : matPetalB, false, false);
          fl.position.set(fx, -h * 0.5 + 0.09, 0.18);
          wg.add(fl);
        }
      }
    }

    parent.add(wg);
  }

  /**
   * Anglo api besi/batu (brazier) dengan bara & nyala api animasi.
   */
  function createBrazier(scale = 1) {
    const g = new THREE.Group();
    const stone = mat(config.palette.castleStoneDark, { roughness: 0.94 });
    const iron = mat(0x2e3238, { metalness: 0.72, roughness: 0.45 });
    const flameMat = mat(0xff8c2b, { emissive: 0xe64d10, emissiveIntensity: 0.9, roughness: 0.4 });
    const flameCoreMat = mat(0xffdf6e, { emissive: 0xffaa22, emissiveIntensity: 0.95, roughness: 0.3 });

    const ped = makeMesh(new THREE.CylinderGeometry(0.32, 0.42, 0.72, 6), stone);
    ped.position.y = 0.36;
    const bowl = makeMesh(new THREE.CylinderGeometry(0.46, 0.24, 0.34, 8), iron);
    bowl.position.y = 0.86;
    const rim = makeMesh(new THREE.TorusGeometry(0.46, 0.045, 5, 8), iron);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 1.02;
    const coal = makeMesh(new THREE.CylinderGeometry(0.34, 0.24, 0.12, 7), mat(0x3a2016, { emissive: 0x8a2808, emissiveIntensity: 0.55 }));
    coal.position.y = 0.98;
    const flameOuter = makeMesh(new THREE.ConeGeometry(0.24, 0.58, 5), flameMat, false, false);
    flameOuter.position.y = 1.28;
    const flameInner = makeMesh(new THREE.ConeGeometry(0.12, 0.38, 4), flameCoreMat, false, false);
    flameInner.position.set(0.03, 1.2, 0.02);

    animatedGlows.push(flameOuter);
    g.add(ped, bowl, rim, coal, flameOuter, flameInner);
    g.scale.setScalar(scale);
    return g;
  }

  /**
   * Lentera gantung kecil untuk beranda rumah & lorong kastil.
   */
  function createLantern(ironMat, glowMat) {
    const g = new THREE.Group();
    const hook = makeMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 4), ironMat, false, false);
    hook.position.y = -0.09;
    const cap = makeMesh(new THREE.ConeGeometry(0.15, 0.12, 4), ironMat, false, false);
    cap.rotation.y = Math.PI * 0.25;
    cap.position.y = -0.22;
    const core = makeMesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), glowMat, false, false);
    core.position.y = -0.37;
    const base = makeMesh(new THREE.BoxGeometry(0.2, 0.05, 0.2), ironMat, false, false);
    base.position.y = -0.5;
    animatedGlows.push(core);
    g.add(hook, cap, core, base);
    return g;
  }

  /**
   * Menambahkan balok diagonal timber antara dua titik lokal (x1,y1,z) dan (x2,y2,z).
   */
  function addDiagonalBrace(parent, x1, y1, z, x2, y2, thickness, depth, material) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const beam = makeMesh(new THREE.BoxGeometry(len, thickness, depth), material);
    beam.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, z);
    beam.rotation.z = Math.atan2(dy, dx);
    parent.add(beam);
    return beam;
  }

  /**
   * Rumah medieval half-timbered realistis dengan:
   * - pondasi batu & batu sudut (quoins) + 2 anak tangga depan
   * - lantai 2 maju (jetty) + konsol kayu + rangka diagonal
   * - dinding segitiga gable tertutup (tidak bolong di bawah atap)
   * - atap genteng berlapis, rafter tails, dormer depan & cerobong eksterior
   * - pintu kayu papan INTERAKTIF yang membuka ke interior berperabot
   */
  function createHouse(width = 7.6, depth = 6.4, height = 4.8, roofColor = config.palette.roofRed, houseIdx = 0) {
    const group = new THREE.Group();
    const p = config.palette;

    const wallMat = mat(p.plasterCream, { roughness: 0.9 });
    const wallInnerMat = mat(shiftColor(p.plasterCream, -0.06, 0.9), { roughness: 0.94 });
    const stoneMat = mat(p.castleStoneDark, { roughness: 0.94 });
    const stoneLightMat = mat(p.castleStone, { roughness: 0.92 });
    const timberMat = mat(p.timber, { roughness: 0.88 });
    const timberDark = mat(p.timberDark, { roughness: 0.9 });
    const roofMat = mat(roofColor, { roughness: 0.82 });
    const roofAltMat = mat(shiftColor(roofColor, -0.07, 1.04), { roughness: 0.84 });
    const ridgeMat = mat(p.roofDark, { roughness: 0.84 });
    const ironMat = mat(0x32363d, { metalness: 0.72, roughness: 0.44 });
    const goldMat = mat(p.gold, { metalness: 0.72, roughness: 0.34 });
    const winMat = mat(0xffd28a, { roughness: 0.35, emissive: 0xd98a2b, emissiveIntensity: 0.48 });
    const shutterMat = mat(shiftColor(roofColor, -0.1, 0.85), { roughness: 0.86 });
    const leafMat = mat(0x3d7d34, { roughness: 0.9 });
    const petalA = mat(0xe85a4f, { roughness: 0.8 });
    const petalB = mat(0xf6c945, { roughness: 0.8 });
    const floorMat = mat(0x7c5c3e, { roughness: 0.9 });
    const rugMat = mat(0x8e352e, { roughness: 0.96 });
    const doorWoodMat = mat(0x5e3b1f, { roughness: 0.86 });
    const doorWoodAlt = mat(0x6e4727, { roughness: 0.86 });
    const emberMat = mat(0xe86420, { emissive: 0xd94010, emissiveIntensity: 0.85 });

    const floorY = 0.36;
    const wallT = 0.34;
    const halfW = width * 0.5;
    const halfD = depth * 0.5;
    const groundH = Math.max(2.65, (height - floorY) * 0.58);
    const upperH = Math.max(1.95, (height - floorY) * 0.44);
    const midY = floorY + groundH;
    const wallTopY = midY + upperH;

    // 1. Pondasi batu tertanam + water-table ledge + batu sudut (quoins)
    const plinth = makeMesh(new THREE.BoxGeometry(width + 0.32, 0.82, depth + 0.32), stoneMat);
    plinth.position.y = -0.05;
    const plinthCap = makeMesh(new THREE.BoxGeometry(width + 0.42, 0.1, depth + 0.42), stoneLightMat);
    plinthCap.position.y = floorY - 0.03;
    group.add(plinth, plinthCap);

    // Batu sudut staggered di 4 pojok lantai dasar
    const quoinGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.24, 0.46));
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        for (let r = 0; r < 4; r++) {
          const q = addSharedMesh(group, quoinGeo, r % 2 === 0 ? stoneLightMat : stoneMat);
          const qx = r % 2 === 0 ? 0.06 : 0;
          const qz = r % 2 === 1 ? 0.06 : 0;
          q.position.set(sx * (halfW - 0.1 + qx), floorY + 0.18 + r * 0.34, sz * (halfD - 0.1 + qz));
        }
      }
    }

    // 2. Tangga batu depan menuju pintu masuk (z = +halfD)
    const doorW = 1.44;
    const doorH = 2.18;
    const stepTop = makeMesh(new THREE.BoxGeometry(doorW + 0.86, 0.36, 0.72), stoneLightMat);
    stepTop.position.set(0, 0.18, halfD + 0.36);
    const stepLow = makeMesh(new THREE.BoxGeometry(doorW + 1.04, 0.18, 0.56), stoneMat);
    stepLow.position.set(0, 0.09, halfD + 0.88);
    group.add(stepTop, stepLow);
    for (const sx of [-1, 1]) {
      const cheek = makeMesh(new THREE.BoxGeometry(0.24, 0.5, 1.08), stoneMat);
      cheek.position.set(sx * (doorW * 0.5 + 0.44), 0.25, halfD + 0.54);
      group.add(cheek);
    }

    // 3. Lantai dasar berdinding tebal + bukaan pintu nyata
    const innerFloor = makeMesh(new THREE.BoxGeometry(width - wallT * 1.6, 0.14, depth - wallT * 1.6), floorMat);
    innerFloor.position.set(0, floorY - 0.04, 0);
    group.add(innerFloor);

    const gWallY = floorY + groundH * 0.5;
    const sideFrontW = (width - doorW) * 0.5;
    const addBoxWall = (w, h, d, x, y, z, m = wallMat) => {
      const mesh = makeMesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.position.set(x, y, z);
      group.add(mesh);
      return mesh;
    };
    addBoxWall(sideFrontW, groundH, wallT, -(doorW + sideFrontW) * 0.5, gWallY, halfD - wallT * 0.5);
    addBoxWall(sideFrontW, groundH, wallT, (doorW + sideFrontW) * 0.5, gWallY, halfD - wallT * 0.5);
    addBoxWall(doorW + 0.04, groundH - doorH, wallT, 0, floorY + doorH + (groundH - doorH) * 0.5, halfD - wallT * 0.5);
    addBoxWall(width, groundH, wallT, 0, gWallY, -halfD + wallT * 0.5);
    addBoxWall(wallT, groundH, depth - wallT * 2, -halfW + wallT * 0.5, gWallY, 0);
    addBoxWall(wallT, groundH, depth - wallT * 2, halfW - wallT * 0.5, gWallY, 0);

    // Tiang & balok lantai dasar
    const postGeoG = trackGeo(new THREE.BoxGeometry(0.24, groundH + 0.06, 0.24));
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = addSharedMesh(group, postGeoG, timberDark);
        post.position.set(sx * (halfW - 0.04), gWallY, sz * (halfD - 0.04));
      }
    }
    // Kusen kayu tebal mengelilingi lubang pintu
    const jambGeo = trackGeo(new THREE.BoxGeometry(0.16, doorH + 0.14, wallT + 0.12));
    for (const sx of [-1, 1]) {
      const jamb = addSharedMesh(group, jambGeo, timberDark);
      jamb.position.set(sx * (doorW * 0.5 + 0.05), floorY + doorH * 0.5, halfD - wallT * 0.45);
    }
    const lintel = makeMesh(new THREE.BoxGeometry(doorW + 0.42, 0.18, wallT + 0.16), timberDark);
    lintel.position.set(0, floorY + doorH + 0.07, halfD - wallT * 0.42);
    group.add(lintel);

    // 4. INTERIOR RUMAH (terlihat jelas saat pintu dibuka!)
    const rug = makeMesh(new THREE.BoxGeometry(width * 0.34, 0.035, depth * 0.32), rugMat, false, true);
    rug.position.set(0.35, floorY + 0.035, 0.05);
    group.add(rug);

    // Plafon balok lantai 2 dari dalam
    const ceiling = makeMesh(new THREE.BoxGeometry(width - 0.24, 0.14, depth - 0.24), wallInnerMat);
    ceiling.position.set(0, midY - 0.05, 0);
    group.add(ceiling);
    for (let bx = -1; bx <= 1; bx++) {
      const joist = makeMesh(new THREE.BoxGeometry(0.18, 0.2, depth - 0.4), timberDark, false, false);
      joist.position.set(bx * (width * 0.26), midY - 0.18, 0);
      group.add(joist);
    }

    // Perapian batu di sisi kanan dalam (selaras dengan cerobong luar!)
    const hearthZ = -depth * 0.12;
    const hearth = new THREE.Group();
    hearth.position.set(halfW - wallT - 0.32, floorY, hearthZ);
    const hBase = makeMesh(new THREE.BoxGeometry(0.76, 0.14, 1.55), stoneMat);
    hBase.position.y = 0.07;
    const hBack = makeMesh(new THREE.BoxGeometry(0.26, 2.25, 1.38), stoneMat);
    hBack.position.set(0.24, 1.15, 0);
    const hSideL = makeMesh(new THREE.BoxGeometry(0.68, 1.2, 0.22), stoneLightMat);
    hSideL.position.set(0, 0.62, 0.56);
    const hSideR = hSideL.clone();
    hSideR.position.z = -0.56;
    const hMantle = makeMesh(new THREE.BoxGeometry(0.78, 0.16, 1.52), timberDark);
    hMantle.position.set(-0.02, 1.26, 0);
    const hHood = makeMesh(new THREE.BoxGeometry(0.54, 1.25, 1.16), stoneLightMat);
    hHood.position.set(0.1, 1.94, 0);
    const hEmber = makeMesh(new THREE.DodecahedronGeometry(0.22, 0), emberMat, false, false);
    hEmber.position.set(0.02, 0.28, 0);
    hEmber.scale.set(0.85, 0.65, 1.35);
    animatedGlows.push(hEmber);
    hearth.add(hBase, hBack, hSideL, hSideR, hMantle, hHood, hEmber);
    group.add(hearth);

    // Meja kayu & 2 bangku (di sisi kanan/tengah, bebas dari ayunan pintu kiri)
    const table = new THREE.Group();
    table.position.set(width * 0.12, floorY, -depth * 0.1);
    const tTop = makeMesh(new THREE.BoxGeometry(1.48, 0.1, 0.88), timberMat);
    tTop.position.y = 0.78;
    const tLegGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.78, 0.1));
    for (const lx of [-0.62, 0.62]) {
      for (const lz of [-0.32, 0.32]) {
        const leg = addSharedMesh(table, tLegGeo, timberDark);
        leg.position.set(lx, 0.39, lz);
      }
    }
    const mug = makeMesh(new THREE.CylinderGeometry(0.07, 0.08, 0.16, 6), goldMat, false, false);
    mug.position.set(0.32, 0.91, 0.05);
    table.add(tTop, mug);
    group.add(table);

    for (const sz of [-0.64, 0.64]) {
      const stool = makeMesh(new THREE.BoxGeometry(0.46, 0.44, 0.32), timberDark);
      stool.position.set(width * 0.12, floorY + 0.22, -depth * 0.1 + sz);
      group.add(stool);
    }

    // Rak buku kayu menempel dinding belakang
    const shelf = new THREE.Group();
    shelf.position.set(-width * 0.22, floorY, -halfD + wallT + 0.22);
    const sBody = makeMesh(new THREE.BoxGeometry(1.38, 1.92, 0.38), timberDark);
    sBody.position.y = 0.96;
    shelf.add(sBody);
    for (let r = 0; r < 3; r++) {
      const books = makeMesh(
        new THREE.BoxGeometry(1.06, 0.28, 0.28),
        r === 0 ? mat(0x9e3429) : r === 1 ? mat(0x3a6185) : mat(0x4f7c3c),
        false, false
      );
      books.position.set(0, 0.46 + r * 0.52, 0.08);
      shelf.add(books);
    }
    group.add(shelf);

    // 5. PINTU KAYU INTERAKTIF (berengsel di kusen kiri, ayun ke dalam)
    const leafW = doorW - 0.06;
    const leafH = doorH - 0.06;
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-doorW * 0.5 + 0.03, floorY + 0.02, halfD - wallT * 0.32);
    const plankCount = 5;
    const plankW = leafW / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const pk = makeMesh(
        new THREE.BoxGeometry(plankW - 0.012, leafH, 0.095),
        i % 2 === 0 ? doorWoodMat : doorWoodAlt
      );
      pk.position.set(plankW * (i + 0.5), leafH * 0.5, 0);
      doorPivot.add(pk);
    }
    // Palang Z belakang pintu + engsel besi + ring pegangan kuningan
    const braceTop = makeMesh(new THREE.BoxGeometry(leafW - 0.14, 0.13, 0.045), timberDark);
    braceTop.position.set(leafW * 0.5, leafH * 0.78, -0.06);
    const braceBot = braceTop.clone();
    braceBot.position.y = leafH * 0.22;
    const braceDiag = addDiagonalBrace(doorPivot, 0.12, leafH * 0.24, -0.06, leafW - 0.12, leafH * 0.76, 0.1, 0.04, timberDark);
    doorPivot.add(braceTop, braceBot, braceDiag);

    for (const hy of [leafH * 0.22, leafH * 0.78]) {
      const strap = makeMesh(new THREE.BoxGeometry(leafW * 0.62, 0.085, 0.03), ironMat, false, false);
      strap.position.set(leafW * 0.31, hy, 0.056);
      doorPivot.add(strap);
    }
    const handlePlate = makeMesh(new THREE.BoxGeometry(0.11, 0.24, 0.03), ironMat, false, false);
    handlePlate.position.set(leafW - 0.18, 0.96, 0.058);
    const handleRing = makeMesh(new THREE.TorusGeometry(0.065, 0.016, 5, 8), goldMat, false, false);
    handleRing.position.set(leafW - 0.18, 0.9, 0.08);
    const handleKnobIn = makeMesh(new THREE.SphereGeometry(0.055, 7, 6), goldMat, false, false);
    handleKnobIn.position.set(leafW - 0.18, 0.96, -0.09);
    doorPivot.add(handlePlate, handleRing, handleKnobIn);

    // Hitbox klik/tap agar mudah dijangkau pada PC & mobile
    const doorHit = makeMesh(new THREE.BoxGeometry(leafW + 0.14, leafH + 0.12, 0.28), hitMat, false, false);
    doorHit.position.set(leafW * 0.5, leafH * 0.5, 0.02);
    doorPivot.add(doorHit);
    group.add(doorPivot);

    registerDoor({
      id: `house_${houseIdx}`,
      label: `Pintu Rumah ${houseIdx + 1}`,
      anchorObj: doorPivot,
      meshes: [doorHit],
      speed: 2.1,
      maxDist: 22,
      applyProgress(t) {
        const e = smoothstep(0, 1, t);
        doorPivot.rotation.y = e * 1.72; // ayun rapi ke dalam ruangan
      },
    });

    // Kanopi teras depan + lentera gantung
    const hoodGroup = new THREE.Group();
    hoodGroup.position.set(0, floorY + doorH + 0.42, halfD - 0.02);
    const hoodRoof = makeMesh(new THREE.BoxGeometry(doorW + 0.9, 0.12, 1.02), roofAltMat);
    hoodRoof.position.set(0, -0.06, 0.44);
    hoodRoof.rotation.x = 0.36;
    const hoodBeam = makeMesh(new THREE.BoxGeometry(doorW + 0.86, 0.12, 0.12), timberDark);
    hoodBeam.position.set(0, -0.22, 0.82);
    hoodGroup.add(hoodRoof, hoodBeam);
    for (const sx of [-1, 1]) {
      addDiagonalBrace(hoodGroup, sx * (doorW * 0.5 + 0.32), -0.68, 0.08, sx * (doorW * 0.5 + 0.32), -0.22, 0.1, 0.1, timberDark);
      const sideKnee = makeMesh(new THREE.BoxGeometry(0.11, 0.11, 0.78), timberDark);
      sideKnee.position.set(sx * (doorW * 0.5 + 0.32), -0.22, 0.44);
      hoodGroup.add(sideKnee);
    }
    const lantern = createLantern(ironMat, winMat);
    lantern.position.set(doorW * 0.5 + 0.44, -0.28, 0.74);
    hoodGroup.add(lantern);
    group.add(hoodGroup);

    // 6. LANTAI 2 MAJU (medieval jetty) + rangka kayu half-timbered
    const jettyZ = 0.2;
    const jettyX = 0.12;
    const uW = width + jettyX * 2;
    const uD = depth + jettyZ * 2;
    const uHalfW = uW * 0.5;
    const uHalfD = uD * 0.5;

    // Balok lantai & konsol penyangga jetty
    const girtBelt = makeMesh(new THREE.BoxGeometry(uW + 0.14, 0.24, uD + 0.14), timberDark);
    girtBelt.position.y = midY;
    group.add(girtBelt);

    const corbelGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.24, 0.26));
    const corbelSteps = Math.max(4, Math.floor(width / 1.55));
    for (let i = 0; i <= corbelSteps; i++) {
      const cx = -halfW + 0.28 + ((width - 0.56) * i) / corbelSteps;
      for (const sz of [-1, 1]) {
        const cb = addSharedMesh(group, corbelGeo, timberDark);
        cb.position.set(cx, midY - 0.2, sz * (halfD + 0.08));
      }
    }

    // Dinding lantai 2 utuh
    const upperBody = makeMesh(new THREE.BoxGeometry(uW, upperH, uD), wallMat);
    upperBody.position.y = midY + upperH * 0.5;
    group.add(upperBody);

    // Rangka kayu luar lantai 2 (sudut + tiang pembagi + wind-brace diagonal)
    const uPostGeo = trackGeo(new THREE.BoxGeometry(0.22, upperH + 0.06, 0.22));
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const pCorner = addSharedMesh(group, uPostGeo, timberDark);
        pCorner.position.set(sx * uHalfW, midY + upperH * 0.5, sz * uHalfD);
      }
      for (const sz of [-1, 1]) {
        const fStud = makeMesh(new THREE.BoxGeometry(0.15, upperH, 0.12), timberMat);
        fStud.position.set(sx * (uW * 0.18), midY + upperH * 0.5, sz * (uHalfD + 0.03));
        group.add(fStud);
        addDiagonalBrace(
          group,
          sx * (uHalfW - 0.08), midY + 0.14, sz * (uHalfD + 0.04),
          sx * (uHalfW - 0.92), wallTopY - 0.14,
          0.11, 0.08, timberMat
        );
      }
    }
    const topPlate = makeMesh(new THREE.BoxGeometry(uW + 0.18, 0.22, uD + 0.18), timberDark);
    topPlate.position.y = wallTopY;
    group.add(topPlate);

    // 7. DINDING SEGITIGA GABLE TERTUTUP + rangka king-post
    const roofH = Math.max(2.35, uD * 0.48);
    const gableGeo = trackGeo(buildGableWallGeo(uD, roofH, 0.34));
    for (const sx of [-1, 1]) {
      const gx = sx * (uHalfW - 0.17);
      const gable = addSharedMesh(group, gableGeo, wallMat);
      gable.position.set(gx, wallTopY, 0);

      // King-post & palang segitiga kayu luar
      const kPost = makeMesh(new THREE.BoxGeometry(0.1, roofH * 0.94, 0.18), timberDark);
      kPost.position.set(sx * (uHalfW + 0.01), wallTopY + roofH * 0.47, 0);
      const collar = makeMesh(new THREE.BoxGeometry(0.1, 0.15, uD * 0.52), timberMat);
      collar.position.set(sx * (uHalfW + 0.01), wallTopY + roofH * 0.46, 0);
      group.add(kPost, collar);
    }

    // 8. JENDELA REALISTIS (lantai 1, lantai 2, samping, & loteng gable)
    const gWinY = floorY + groundH * 0.56;
    const uWinY = midY + upperH * 0.52;
    const frontWinX = Math.max(doorW * 0.5 + 1.05, width * 0.29);
    for (const sx of [-1, 1]) {
      addWindowUnit(group, {
        x: sx * frontWinX, y: gWinY, z: halfD + 0.01, rotY: 0, w: 0.96, h: 1.06,
        matFrame: timberDark, matGlass: winMat, matShutter: shutterMat, matSill: stoneLightMat, matIron: ironMat,
        flowerBox: true, matLeaf: leafMat, matPetalA: petalA, matPetalB: petalB,
      });
      addWindowUnit(group, {
        x: sx * frontWinX, y: uWinY, z: uHalfD + 0.01, rotY: 0, w: 0.88, h: 0.94,
        matFrame: timberDark, matGlass: winMat, matShutter: shutterMat, matSill: timberMat, matIron: ironMat,
        flowerBox: sx < 0, matLeaf: leafMat, matPetalA: petalA, matPetalB: petalB,
      });
      // Jendela belakang
      addWindowUnit(group, {
        x: sx * frontWinX, y: uWinY, z: -uHalfD - 0.01, rotY: Math.PI, w: 0.88, h: 0.94,
        matFrame: timberDark, matGlass: winMat, matShutter: shutterMat, matSill: timberMat, matIron: ironMat,
      });
    }
    // Jendela samping kiri + jendela loteng kedua gable
    addWindowUnit(group, {
      x: -halfW - 0.01, y: gWinY, z: 0.15, rotY: -Math.PI * 0.5, w: 0.98, h: 1.04,
      matFrame: timberDark, matGlass: winMat, matShutter: shutterMat, matSill: stoneLightMat, matIron: ironMat,
      flowerBox: true, matLeaf: leafMat, matPetalA: petalA, matPetalB: petalB,
    });
    for (const sx of [-1, 1]) {
      addWindowUnit(group, {
        x: sx * (uHalfW + 0.01), y: wallTopY + roofH * 0.34, z: 0, rotY: sx * Math.PI * 0.5, w: 0.72, h: 0.78,
        matFrame: timberDark, matGlass: winMat, matShutter: null, matSill: timberMat, matIron: ironMat,
      });
    }

    // 9. ATAP GABLE BERLAPIS GENTENG + RAFTER TAILS + BARGEBOARDS + DORMER
    const overhangX = 0.56;
    const overhangZ = 0.6;
    const roofW = uW + overhangX * 2;
    const slopeAngle = Math.atan2(roofH, uHalfD);
    const eaveRunZ = uHalfD + overhangZ;
    const slopeLen = eaveRunZ / Math.cos(slopeAngle);
    const slabT = 0.2;

    const addRoofSlope = (dirZ) => {
      const sg = new THREE.Group();
      sg.position.set(0, wallTopY + roofH, 0);
      sg.rotation.x = dirZ * slopeAngle;

      const baseSlab = makeMesh(new THREE.BoxGeometry(roofW, slabT, slopeLen), roofMat);
      baseSlab.position.set(0, slabT * 0.5, dirZ * slopeLen * 0.5);
      sg.add(baseSlab);

      // Lapisan genteng bertingkat agar tekstur atap kaya & low-poly tajam
      const rows = 4;
      const rowLen = slopeLen / rows;
      for (let r = 0; r < rows; r++) {
        const course = makeMesh(
          new THREE.BoxGeometry(roofW + 0.04, 0.075, rowLen * 1.06),
          r % 2 === 0 ? roofAltMat : roofMat
        );
        const cz = dirZ * ((r + 0.5) * rowLen);
        course.position.set(0, slabT + 0.032, cz);
        course.rotation.x = -dirZ * 0.055;
        sg.add(course);
      }

      // Bargeboard kanan-kiri & ujung kasau (rafter tails) di bawah lisplang
      for (const sx of [-1, 1]) {
        const barge = makeMesh(new THREE.BoxGeometry(0.14, 0.34, slopeLen + 0.1), timberDark);
        barge.position.set(sx * (roofW * 0.5 - 0.02), slabT * 0.35, dirZ * slopeLen * 0.5);
        sg.add(barge);
      }
      const rafterCount = Math.max(5, Math.floor(roofW / 1.1));
      const rafterGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.14, 0.52));
      for (let i = 0; i <= rafterCount; i++) {
        const rx = -roofW * 0.46 + (roofW * 0.92 * i) / rafterCount;
        const rf = addSharedMesh(sg, rafterGeo, timberDark);
        rf.position.set(rx, -0.05, dirZ * (slopeLen - 0.24));
      }

      group.add(sg);
    };
    addRoofSlope(1);
    addRoofSlope(-1);

    // Bubungan genteng bersegmen + finial ujung gable
    const ridgeCapCount = Math.max(6, Math.round(roofW / 0.9));
    const capGeo = trackGeo(new THREE.BoxGeometry(roofW / ridgeCapCount - 0.04, 0.26, 0.34));
    for (let i = 0; i < ridgeCapCount; i++) {
      const cap = addSharedMesh(group, capGeo, ridgeMat);
      cap.position.set(-roofW * 0.5 + (i + 0.5) * (roofW / ridgeCapCount), wallTopY + roofH + slabT + 0.07, 0);
    }
    for (const sx of [-1, 1]) {
      const finial = makeMesh(new THREE.ConeGeometry(0.11, 0.52, 5), timberDark);
      finial.position.set(sx * (roofW * 0.5 - 0.04), wallTopY + roofH + slabT + 0.34, 0);
      group.add(finial);
    }

    // Jendela Dormer kecil di atap depan
    const dormer = new THREE.Group();
    const dW = 1.38;
    const dH = 1.12;
    const dD = 2.05;
    dormer.position.set(0, wallTopY + roofH * 0.34, uHalfD * 0.56);
    const dBody = makeMesh(new THREE.BoxGeometry(dW, dH, dD), wallMat);
    dBody.position.set(0, dH * 0.5, -0.35);
    const dRoofL = makeMesh(new THREE.BoxGeometry(dW * 0.68, 0.14, dD + 0.36), roofAltMat);
    dRoofL.position.set(-dW * 0.32, dH + 0.26, -0.26);
    dRoofL.rotation.z = 0.62;
    const dRoofR = makeMesh(new THREE.BoxGeometry(dW * 0.68, 0.14, dD + 0.36), roofAltMat);
    dRoofR.position.set(dW * 0.32, dH + 0.26, -0.26);
    dRoofR.rotation.z = -0.62;
    const dRidge = makeMesh(new THREE.BoxGeometry(0.22, 0.18, dD + 0.42), ridgeMat);
    dRidge.position.set(0, dH + 0.56, -0.26);
    const dGable = makeMesh(new THREE.ConeGeometry(dW * 0.54, 0.62, 4), wallMat);
    dGable.scale.set(1.22, 1, 0.22);
    dGable.rotation.y = Math.PI * 0.25;
    dGable.position.set(0, dH + 0.2, 0.56);
    dormer.add(dBody, dRoofL, dRoofR, dRidge, dGable);
    addWindowUnit(dormer, {
      x: 0, y: dH * 0.52, z: 0.68, rotY: 0, w: 0.72, h: 0.76,
      matFrame: timberDark, matGlass: winMat, matShutter: null, matSill: timberMat, matIron: ironMat,
    });
    group.add(dormer);

    // 10. Cerobong batu eksterior bertingkat yang menapak sampai tanah (+ asap tipis)
    const chimX = halfW + 0.44;
    const chimBase = makeMesh(new THREE.BoxGeometry(1.06, groundH + 0.9, 1.38), stoneMat);
    chimBase.position.set(chimX, (groundH + 0.9) * 0.5 - 0.35, hearthZ);
    const chimMidH = upperH + roofH * 0.55;
    const chimMid = makeMesh(new THREE.BoxGeometry(0.84, chimMidH, 1.04), stoneLightMat);
    chimMid.position.set(chimX - 0.04, midY + chimMidH * 0.5, hearthZ);
    const chimTopY = wallTopY + roofH + 1.15;
    const chimUpperH = Math.max(1.2, chimTopY - (midY + chimMidH) + 0.4);
    const chimUpper = makeMesh(new THREE.BoxGeometry(0.68, chimUpperH, 0.8), stoneMat);
    chimUpper.position.set(chimX - 0.08, chimTopY - chimUpperH * 0.5, hearthZ);
    const chimCrown = makeMesh(new THREE.BoxGeometry(0.86, 0.2, 0.98), stoneLightMat);
    chimCrown.position.set(chimX - 0.08, chimTopY + 0.06, hearthZ);
    const chimPot = makeMesh(new THREE.CylinderGeometry(0.18, 0.22, 0.42, 7), mat(0x8c4f3a));
    chimPot.position.set(chimX - 0.08, chimTopY + 0.34, hearthZ);
    group.add(chimBase, chimMid, chimUpper, chimCrown, chimPot);

    const smokeGeo = trackGeo(new THREE.IcosahedronGeometry(0.24, 0));
    for (let i = 0; i < 2; i++) {
      const sMat = new THREE.MeshLambertMaterial({
        color: 0xe6e4de,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      });
      disposables.push(sMat);
      const puff = new THREE.Mesh(smokeGeo, sMat);
      puff.position.set(chimX - 0.08, chimTopY + 0.65, hearthZ);
      group.add(puff);
      smokePuffs.push({
        mesh: puff,
        baseX: chimX - 0.08,
        baseY: chimTopY + 0.68,
        baseZ: hearthZ,
        phase: i * 0.5 + houseIdx * 0.27,
        speed: 0.19,
      });
    }

    return group;
  }

  function createShopHouse(type) {
    const isSmith = type === 'blacksmith';
    const group = new THREE.Group();
    const wallMat = mat(isSmith ? 0xeadbc0 : 0xe9e1cf);
    const stoneMat = mat(config.palette.castleStoneDark);
    const timberMat = mat(config.palette.timber);
    const timberDark = mat(config.palette.timberDark);
    const roofMat = mat(isSmith ? config.palette.roofRed : 0x7b4e43);
    const ridgeMat = mat(isSmith ? config.palette.roofDark : 0x5c362e);
    const awningA = mat(isSmith ? 0xa63a2a : 0x5e3c7f);
    const awningB = mat(0xe6d6b8);

    const width = 4.4;
    const depth = 3.2;
    const plinth = makeMesh(new THREE.BoxGeometry(width + 0.35, 1.15, depth + 0.35), stoneMat);
    plinth.position.y = -0.325;
    group.add(plinth);

    const porchFloor = makeMesh(new THREE.BoxGeometry(width + 0.2, 0.28, 1.15), timberMat);
    porchFloor.position.set(0, 0.11, depth * 0.5 + 0.5);
    group.add(porchFloor);

    const body = makeMesh(new THREE.BoxGeometry(width, 2.85, depth), wallMat);
    body.position.set(0, 0.25 + 1.425, 0);
    group.add(body);

    const counter = makeMesh(new THREE.BoxGeometry(2.58, 0.84, 0.56), timberDark);
    counter.position.set(0, 0.67, 1.72);
    const counterTop = makeMesh(new THREE.BoxGeometry(2.74, 0.11, 0.68), mat(0x9e7448));
    counterTop.position.set(0, 1.13, 1.72);
    group.add(counter, counterTop);

    const stripes = 6;
    const awningW = 3.24;
    const stripeW = awningW / stripes;
    for (let i = 0; i < stripes; i++) {
      const s = makeMesh(new THREE.BoxGeometry(stripeW + 0.01, 0.11, 1.24), i % 2 === 0 ? awningA : awningB);
      s.position.set(-awningW * 0.5 + stripeW * (i + 0.5), 2.74, 2.08);
      s.rotation.x = 0.28;
      group.add(s);
    }

    const upperW = 4.76;
    const roofHeight = 2.05;
    const halfD = 1.78;
    const slopeLen = Math.hypot(halfD, roofHeight) + 0.48;
    const slopeAngle = Math.atan2(roofHeight, halfD);
    const slabGeom = new THREE.BoxGeometry(upperW + 0.68, 0.22, slopeLen);
    disposables.push(slabGeom);

    const slopeF = new THREE.Mesh(slabGeom, roofMat);
    slopeF.position.set(0, 3.1 + roofHeight * 0.48, halfD * 0.52);
    slopeF.rotation.x = slopeAngle;
    const slopeB = new THREE.Mesh(slabGeom, roofMat);
    slopeB.position.set(0, 3.1 + roofHeight * 0.48, -halfD * 0.52);
    slopeB.rotation.x = -slopeAngle;
    const ridge = makeMesh(new THREE.BoxGeometry(upperW + 0.74, 0.24, 0.28), ridgeMat);
    ridge.position.y = 3.1 + roofHeight + 0.03;
    group.add(slopeF, slopeB, ridge);

    const chimX = isSmith ? -1.55 : 1.5;
    const chimZ = -0.68;
    const chimTopY = 3.1 + roofHeight + 0.85;
    const chimney = makeMesh(new THREE.BoxGeometry(0.76, 2.55, 0.76), stoneMat);
    chimney.position.set(chimX, chimTopY - 1.25, chimZ);
    group.add(chimney);

    const smokeGeom = new THREE.IcosahedronGeometry(0.28, 0);
    disposables.push(smokeGeom);
    for (let i = 0; i < 3; i++) {
      const sMat = new THREE.MeshLambertMaterial({
        color: 0xe6e4de,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      });
      disposables.push(sMat);
      const puff = new THREE.Mesh(smokeGeom, sMat);
      puff.position.set(chimX, chimTopY + 0.25, chimZ);
      group.add(puff);
      smokePuffs.push({ mesh: puff, baseX: chimX, baseY: chimTopY + 0.28, baseZ: chimZ, phase: i * 0.33, speed: 0.24 });
    }

    const signTex = createShopSignTexture(type);
    const signBoard = makeMesh(new THREE.BoxGeometry(1.42, 0.68, 0.09), timberDark);
    signBoard.position.set(0, 3.16, 2.28);
    const signFaceMat = new THREE.MeshBasicMaterial({ map: signTex });
    disposables.push(signFaceMat);
    const signFront = makeMesh(new THREE.PlaneGeometry(1.32, 0.6), signFaceMat, false, false);
    signFront.position.set(0, 3.16, 2.33);
    group.add(signBoard, signFront);

    if (isSmith) {
      const ember = makeMesh(new THREE.OctahedronGeometry(0.22, 0), mat(0xe06424, { emissive: 0xc9420e, emissiveIntensity: 0.65 }), false, false);
      ember.position.set(-1.74, 1.24, 2.08);
      group.add(ember);
      animatedGlows.push(ember);
      const anvil = makeMesh(new THREE.BoxGeometry(0.56, 0.24, 0.28), mat(0x4b5258, { metalness: 0.55, roughness: 0.48 }));
      anvil.position.set(1.78, 0.78, 1.98);
      group.add(anvil);
    } else {
      const brew = makeMesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 8), mat(0x4ec96b, { emissive: 0x1d7533, emissiveIntensity: 0.55 }), false, false);
      brew.position.set(1.78, 0.81, 1.98);
      group.add(brew);
      animatedGlows.push(brew);
    }

    return group;
  }

  /**
   * Kastil abad pertengahan realistis low-poly:
   * - gerbang lengkung (voussoir arch) + 2 daun pintu kayu + portcullis besi 2-tahap
   * - dinding tirai crenellated dengan corbel, celah panah & tangga patroli
   * - 4 menara sudut berlapis + menara belakang ber-lucarne + pennant
   * - Keep (Donjon) dengan pintu ganda INTERAKTIF menuju Great Hall & 4 bartizan
   */
  function createCastle() {
    const group = new THREE.Group();
    const p = config.palette;

    const stoneMat = mat(p.castleStone, { roughness: 0.9 });
    const stoneLight = mat(shiftColor(p.castleStone, 0.08, 0.9), { roughness: 0.88 });
    const stoneDark = mat(p.castleStoneDark, { roughness: 0.94 });
    const stoneTrim = mat(shiftColor(p.castleStone, -0.06, 0.95), { roughness: 0.92 });
    const cobbleMat = mat(shiftColor(p.castleStone, -0.04, 0.82), { roughness: 0.94 });
    const cobbleAlt = mat(shiftColor(p.castleStoneDark, 0.04, 0.86), { roughness: 0.95 });
    const roofRed = mat(p.roofRed, { roughness: 0.78 });
    const roofOrange = mat(p.roofOrange, { roughness: 0.78 });
    const roofDark = mat(p.roofDark, { roughness: 0.82 });
    const flagMat = mat(p.castleFlag, { roughness: 0.72, side: THREE.DoubleSide });
    const timberMat = mat(p.timber, { roughness: 0.88 });
    const timberDark = mat(p.timberDark, { roughness: 0.9 });
    const ironMat = mat(0x2c3038, { metalness: 0.76, roughness: 0.42 });
    const goldMat = mat(p.gold, { metalness: 0.74, roughness: 0.32 });
    const carpetMat = mat(0x9a2926, { roughness: 0.94 });
    const winWarm = mat(0xffc873, { roughness: 0.32, emissive: 0xc9761c, emissiveIntensity: 0.56 });
    const slitMat = mat(0x1f2228, { roughness: 0.96 });
    const emberMat = mat(0xff6b1a, { emissive: 0xd6400c, emissiveIntensity: 0.85 });
    const pennantGeo = trackGeo(buildPennantGeo(1.75, 0.68));
    const smallPennantGeo = trackGeo(buildPennantGeo(1.05, 0.44));

    const courtY = 0.12;
    const halfW = 10.4;
    const frontZ = 7.2;
    const backZ = -7.6;
    const wallT = 1.5;
    const wallH = 5.8;

    function addFlag(parent, x, y, z, poleH, big = true) {
      const pole = makeMesh(new THREE.CylinderGeometry(0.055, 0.085, poleH, 6), ironMat);
      pole.position.set(x, y + poleH * 0.5, z);
      const orb = makeMesh(new THREE.SphereGeometry(big ? 0.17 : 0.12, 8, 6), goldMat);
      orb.position.set(x, y + poleH + 0.05, z);
      const flagPivot = new THREE.Group();
      flagPivot.position.set(x + 0.04, y + poleH - (big ? 0.42 : 0.3), z);
      const cloth = addSharedMesh(flagPivot, big ? pennantGeo : smallPennantGeo, flagMat);
      cloth.position.x = 0.02;
      animatedFlags.push(flagPivot);
      parent.add(pole, orb, flagPivot);
    }

    function addBattlements(parent, len, thick, baseY, x, z, rotY = 0, bothSides = false) {
      const bg = new THREE.Group();
      bg.position.set(x, baseY, z);
      bg.rotation.y = rotY;
      const sides = bothSides ? [1, -1] : [1];
      const merlonW = 0.92;
      const gapW = 0.68;
      const pitch = merlonW + gapW;
      const count = Math.max(2, Math.floor((len + gapW) / pitch));
      const span = count * pitch - gapW;
      const merlonGeo = trackGeo(new THREE.BoxGeometry(merlonW, 0.88, 0.42));
      const capGeo = trackGeo(new THREE.BoxGeometry(merlonW + 0.1, 0.13, 0.5));
      const corbelGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.38, 0.34));

      for (const sd of sides) {
        const edgeZ = sd * (thick * 0.5 - 0.16);
        const sill = makeMesh(new THREE.BoxGeometry(len + 0.12, 0.46, 0.42), stoneLight);
        sill.position.set(0, 0.23, edgeZ);
        bg.add(sill);

        for (let i = 0; i < count; i++) {
          const mx = -span * 0.5 + merlonW * 0.5 + i * pitch;
          const m = addSharedMesh(bg, merlonGeo, stoneMat);
          m.position.set(mx, 0.9, edgeZ);
          const cap = addSharedMesh(bg, capGeo, stoneLight);
          cap.position.set(mx, 1.38, edgeZ);
        }

        const cCount = Math.max(3, Math.floor(len / 1.1));
        for (let i = 0; i <= cCount; i++) {
          const cx = -len * 0.46 + (len * 0.92 * i) / cCount;
          const cb = addSharedMesh(bg, corbelGeo, stoneDark);
          cb.position.set(cx, -0.18, sd * (thick * 0.5 + 0.04));
        }
      }
      parent.add(bg);
    }

    function addArchVoussoirs(parent, archR, jambH, frontZPos, thickness = 0.28, keystoneScale = 1.25) {
      const vg = new THREE.Group();
      const segs = 9;
      for (let i = 0; i < segs; i++) {
        const a = Math.PI - ((i + 0.5) / segs) * Math.PI;
        const isKey = i === Math.floor(segs / 2);
        const vW = isKey ? 0.52 * keystoneScale : 0.42;
        const vH = isKey ? 0.58 * keystoneScale : 0.46;
        const vD = isKey ? thickness + 0.12 : thickness;
        const stone = makeMesh(new THREE.BoxGeometry(vW, vH, vD), isKey ? stoneLight : (i % 2 === 0 ? stoneTrim : stoneMat));
        const rad = archR + 0.2;
        stone.position.set(Math.cos(a) * rad, jambH + Math.sin(a) * rad, frontZPos);
        stone.rotation.z = a - Math.PI * 0.5;
        vg.add(stone);
      }
      // Pilar batu jamb kiri & kanan
      const jStoneGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.5, thickness));
      const rows = Math.max(3, Math.floor(jambH / 0.56));
      for (const sx of [-1, 1]) {
        for (let r = 0; r < rows; r++) {
          const js = addSharedMesh(vg, jStoneGeo, r % 2 === 0 ? stoneLight : stoneTrim);
          js.position.set(sx * (archR + 0.18), 0.26 + r * (jambH / rows), frontZPos);
        }
      }
      parent.add(vg);
    }

    function buildDoubleArchDoors(id, label, centerX, floorYPos, zPos, archR, jambH) {
      const pivotGroup = new THREE.Group();
      pivotGroup.position.set(centerX, floorYPos, zPos);

      const leafR = archR - 0.035;
      const leafT = 0.16;
      const leftPivot = new THREE.Group();
      leftPivot.position.set(-archR + 0.02, 0, 0);
      const rightPivot = new THREE.Group();
      rightPivot.position.set(archR - 0.02, 0, 0);

      const leftGeo = buildArchDoorLeafGeo(leafR, jambH, leafT, 'left');
      const rightGeo = buildArchDoorLeafGeo(leafR, jambH, leafT, 'right');
      const leftLeaf = makeMesh(leftGeo, timberDark);
      const rightLeaf = makeMesh(rightGeo, timberDark);
      leftPivot.add(leftLeaf);
      rightPivot.add(rightLeaf);

      // Pita besi penguat, paku keling & ring pegangan di kedua daun pintu
      const hitMeshes = [];
      [
        { pv: leftPivot, dir: 1 },
        { pv: rightPivot, dir: -1 },
      ].forEach(({ pv, dir }) => {
        for (const by of [0.58, jambH * 0.56, jambH - 0.18]) {
          const band = makeMesh(new THREE.BoxGeometry(leafR - 0.08, 0.14, leafT + 0.06), ironMat, false, false);
          band.position.set(dir * (leafR * 0.5), by, 0);
          pv.add(band);
          for (const st of [0.22, 0.52, 0.8]) {
            const stud = makeMesh(new THREE.SphereGeometry(0.04, 5, 4), ironMat, false, false);
            stud.position.set(dir * (leafR * st), by, leafT * 0.5 + 0.035);
            pv.add(stud);
          }
        }
        const ringBase = makeMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 7), goldMat, false, false);
        ringBase.rotation.x = Math.PI * 0.5;
        ringBase.position.set(dir * (leafR - 0.28), 1.32, leafT * 0.5 + 0.03);
        const ring = makeMesh(new THREE.TorusGeometry(0.11, 0.022, 5, 8), goldMat, false, false);
        ring.position.set(dir * (leafR - 0.28), 1.22, leafT * 0.5 + 0.06);
        pv.add(ringBase, ring);

        const hBox = makeMesh(new THREE.BoxGeometry(leafR + 0.08, jambH + archR * 0.85, 0.34), hitMat, false, false);
        hBox.position.set(dir * (leafR * 0.5), (jambH + archR * 0.85) * 0.5, 0);
        pv.add(hBox);
        hitMeshes.push(hBox);
      });

      pivotGroup.add(leftPivot, rightPivot);
      return { pivotGroup, leftPivot, rightPivot, hitMeshes };
    }

    function addTower(tx, tz, radius, height, roofMat, opts = {}) {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);

      // Dasar miring (battered plinth) agar menara terlihat kokoh menancap tanah
      const baseH = 2.0;
      const batter = makeMesh(new THREE.CylinderGeometry(radius * 1.04, radius * 1.24, baseH, 8), stoneDark);
      batter.position.y = baseH * 0.5 - 0.35;
      tg.add(batter);

      // Batang menara sedikit meruncing + 2 lis sabuk batu
      const shaft = makeMesh(new THREE.CylinderGeometry(radius * 0.94, radius * 1.04, height, 8), stoneMat);
      shaft.position.y = height * 0.5;
      const belt1 = makeMesh(new THREE.CylinderGeometry(radius * 1.07, radius * 1.07, 0.28, 8), stoneLight);
      belt1.position.y = height * 0.44;
      const belt2 = makeMesh(new THREE.CylinderGeometry(radius * 1.02, radius * 1.02, 0.26, 8), stoneLight);
      belt2.position.y = height * 0.78;
      tg.add(shaft, belt1, belt2);

      // Celah panah spiral pada tubuh menara
      const slitGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.78, 0.14));
      const slitAngles = opts.slitAngles ?? [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5];
      slitAngles.forEach((a, i) => {
        const sy = 3.2 + (i % 3) * 2.2;
        if (sy > height - 1.2) return;
        const sl = addSharedMesh(tg, slitGeo, slitMat, false, false);
        const sr = THREE.MathUtils.lerp(radius * 1.04, radius * 0.94, sy / height) + 0.02;
        sl.position.set(Math.sin(a) * sr, sy, Math.cos(a) * sr);
        sl.rotation.y = a;
      });

      // Kerah machicolation + konsol batu + mahkota merlon melingkar
      const collarR = radius * 1.16;
      const collar = makeMesh(new THREE.CylinderGeometry(collarR, radius * 0.96, 0.72, 8), stoneDark);
      collar.position.y = height + 0.18;
      tg.add(collar);

      const merlonCount = 8;
      const mGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.82, 0.34));
      const mCapGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.12, 0.42));
      const corbGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.48, 0.36));
      for (let i = 0; i < merlonCount; i++) {
        const a = (i / merlonCount) * Math.PI * 2 + Math.PI / 8;
        const cb = addSharedMesh(tg, corbGeo, stoneTrim);
        cb.position.set(Math.sin(a) * (radius * 1.04), height - 0.18, Math.cos(a) * (radius * 1.04));
        cb.rotation.y = a;

        const mr = collarR - 0.16;
        const m = addSharedMesh(tg, mGeo, stoneMat);
        m.position.set(Math.sin(a) * mr, height + 0.9, Math.cos(a) * mr);
        m.rotation.y = a;
        const mc = addSharedMesh(tg, mCapGeo, stoneLight);
        mc.position.set(Math.sin(a) * mr, height + 1.36, Math.cos(a) * mr);
        mc.rotation.y = a;
      }

      // Atap kerucut runcing di dalam ring battlement
      const spireH = opts.spireH ?? radius * 2.55;
      const spire = makeMesh(new THREE.ConeGeometry(radius * 1.08, spireH, 8), roofMat);
      spire.position.y = height + 0.65 + spireH * 0.5;
      tg.add(spire);

      // Jendela menara kecil (lucarne/dormer) pada menara belakang
      if (opts.dormers) {
        for (const da of [0, Math.PI]) {
          const d = new THREE.Group();
          d.rotation.y = da;
          const dBody = makeMesh(new THREE.BoxGeometry(0.68, 0.92, 0.95), stoneLight);
          dBody.position.set(0, height + 1.68, radius * 0.72);
          const dGlow = makeMesh(new THREE.BoxGeometry(0.32, 0.48, 0.12), winWarm, false, false);
          dGlow.position.set(0, height + 1.62, radius * 0.72 + 0.46);
          const dCap = makeMesh(new THREE.ConeGeometry(0.56, 0.68, 4), roofDark);
          dCap.rotation.y = Math.PI * 0.25;
          dCap.position.set(0, height + 2.48, radius * 0.74);
          d.add(dBody, dGlow, dCap);
          tg.add(d);
        }
      }

      addFlag(tg, 0, height + 0.6 + spireH, 0, opts.poleH ?? 2.3, opts.bigFlag !== false);
      group.add(tg);
    }

    // ---------------------------------------------------------
    // 1. HALAMAN DALAM, JALAN BATU & RAMPA MASUK GERBANG
    // ---------------------------------------------------------
    const courtFloor = makeMesh(new THREE.BoxGeometry(halfW * 2 + 1.2, 0.72, frontZ - backZ + 1.2), cobbleMat, false, true);
    courtFloor.position.set(0, courtY - 0.36, (frontZ + backZ) * 0.5);
    group.add(courtFloor);

    // Jalur cobble tengah dari gerbang lurus ke tangga Keep
    const pathSlab = makeMesh(new THREE.BoxGeometry(3.4, 0.05, 9.6), stoneLight, false, true);
    pathSlab.position.set(0, courtY + 0.02, 5.2);
    group.add(pathSlab);

    // Rampa batu landai dari tanah luar (y=0) menuju ambang gerbang (y=courtY)
    const ramp = makeMesh(new THREE.BoxGeometry(4.2, 0.24, 4.0), cobbleAlt, false, true);
    ramp.position.set(0, -0.02, frontZ + 3.0);
    ramp.rotation.x = 0.032;
    group.add(ramp);
    for (const sx of [-1, 1]) {
      const curb = makeMesh(new THREE.BoxGeometry(0.45, 0.58, 3.8), stoneDark);
      curb.position.set(sx * 2.15, 0.22, frontZ + 2.9);
      const cap = makeMesh(new THREE.BoxGeometry(0.56, 0.14, 0.56), stoneLight);
      cap.position.set(sx * 2.15, 0.58, frontZ + 4.55);
      group.add(curb, cap);
    }

    // ---------------------------------------------------------
    // 2. GERBANG DEPAN (GATEHOUSE) + PORTCULLIS & PINTU GANDA
    // ---------------------------------------------------------
    const gateW = 4.6;
    const gateD = 2.8;
    const gateH = 7.8;
    const gateArchR = 1.55;
    const gateJambH = 2.65;

    const gateBodyGeo = trackGeo(buildArchSpandrelGeo(gateW, gateH, gateArchR, gateJambH, gateD));
    const gateBody = addSharedMesh(group, gateBodyGeo, stoneMat);
    gateBody.position.set(0, 0, frontZ);

    // Lapisan arch voussoir depan & belakang terowongan gerbang
    addArchVoussoirs(group, gateArchR, gateJambH, frontZ + gateD * 0.5 + 0.04, 0.34, 1.3);
    addArchVoussoirs(group, gateArchR, gateJambH, frontZ - gateD * 0.5 - 0.04, 0.26, 1.15);

    // Lis mahkota batu & battlement di atas gerbang
    const gateDeck = makeMesh(new THREE.BoxGeometry(gateW + 0.4, 0.34, gateD + 0.46), stoneLight);
    gateDeck.position.set(0, gateH + 0.12, frontZ);
    group.add(gateDeck);
    addBattlements(group, gateW - 0.2, gateD + 0.3, gateH + 0.28, 0, frontZ, 0, true);

    // Jendela ruang jaga & spanduk merah di atas gerbang depan
    const gBanner = makeMesh(new THREE.BoxGeometry(0.92, 1.85, 0.08), flagMat, false, false);
    gBanner.position.set(0, gateH - 1.55, frontZ + gateD * 0.5 + 0.08);
    const gStripe = makeMesh(new THREE.BoxGeometry(0.22, 1.45, 0.1), goldMat, false, false);
    gStripe.position.set(0, gateH - 1.55, frontZ + gateD * 0.5 + 0.09);
    group.add(gBanner, gStripe);

    // Dua menara drum pengapit gerbang depan
    addTower(-3.55, frontZ + 0.35, 1.7, 9.5, roofOrange, { spireH: 4.1, poleH: 2.0, bigFlag: false });
    addTower(3.55, frontZ + 0.35, 1.7, 9.5, roofOrange, { spireH: 4.1, poleH: 2.0, bigFlag: false });

    // Obor / brazier penyambut di kedua sisi luar gerbang
    for (const sx of [-1, 1]) {
      const bz = createBrazier(0.92);
      bz.position.set(sx * 2.15, 0.12, frontZ + 2.35);
      group.add(bz);
    }

    // Teralis Besi (Portcullis) — naik ke dalam tembok saat dibuka!
    const portGroup = new THREE.Group();
    const portH = gateJambH + gateArchR - 0.15;
    portGroup.position.set(0, courtY, frontZ + 0.72);
    const barCount = 7;
    const barGeo = trackGeo(new THREE.BoxGeometry(0.095, portH, 0.095));
    const spikeGeo = trackGeo(new THREE.ConeGeometry(0.085, 0.34, 4));
    for (let i = 0; i < barCount; i++) {
      const bx = -gateArchR + 0.24 + ((gateArchR * 2 - 0.48) * i) / (barCount - 1);
      const bar = addSharedMesh(portGroup, barGeo, ironMat);
      bar.position.set(bx, portH * 0.5 + 0.18, 0);
      const sp = addSharedMesh(portGroup, spikeGeo, ironMat);
      sp.rotation.x = Math.PI;
      sp.position.set(bx, 0.15, 0);
    }
    const crossGeo = trackGeo(new THREE.BoxGeometry(gateArchR * 2 - 0.28, 0.11, 0.12));
    for (let r = 0; r < 4; r++) {
      const cr = addSharedMesh(portGroup, crossGeo, ironMat);
      cr.position.set(0, 0.65 + r * 0.85, 0);
    }
    const portHit = makeMesh(new THREE.BoxGeometry(gateArchR * 1.9, portH, 0.26), hitMat, false, false);
    portHit.position.set(0, portH * 0.5, 0);
    portGroup.add(portHit);
    group.add(portGroup);

    // Dua daun pintu kayu besar di belakang teralis besi
    const outerDoors = buildDoubleArchDoors('castle_gate', 'Gerbang Kastil', 0, courtY, frontZ - 0.15, gateArchR, gateJambH);
    group.add(outerDoors.pivotGroup);

    // Registrasi gerbang 2-tahap (teralis naik dulu, lalu pintu terbuka ke dalam)
    registerDoor({
      id: 'castle_gate',
      label: 'Gerbang Kastil',
      anchorObj: outerDoors.pivotGroup,
      meshes: [portHit, ...outerDoors.hitMeshes],
      speed: 0.95,
      maxDist: 38,
      applyProgress(t) {
        const portT = smoothstep(0.0, 0.58, t);
        const leafT = smoothstep(0.28, 1.0, t);
        portGroup.position.y = courtY + portT * (portH - 0.62);
        outerDoors.leftPivot.rotation.y = leafT * 1.54;
        outerDoors.rightPivot.rotation.y = -leafT * 1.54;
      },
    });

    // ---------------------------------------------------------
    // 3. DINDING TIRAI (CURTAIN WALL) + 4 MENARA SUDUT
    // ---------------------------------------------------------
    const addCurtainWall = (len, x, z, rotY) => {
      const wg = new THREE.Group();
      wg.position.set(x, 0, z);
      wg.rotation.y = rotY;
      const batter = makeMesh(new THREE.BoxGeometry(len, 1.35, wallT + 0.55), stoneDark);
      batter.position.y = 0.3;
      const wall = makeMesh(new THREE.BoxGeometry(len, wallH, wallT), stoneMat);
      wall.position.y = wallH * 0.5;
      const walk = makeMesh(new THREE.BoxGeometry(len, 0.24, wallT + 0.36), stoneLight);
      walk.position.y = wallH;
      wg.add(batter, wall, walk);

      // Celah panah sepanjang dinding luar
      const slitGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.88, 0.14));
      const sCount = Math.max(2, Math.floor(len / 3.4));
      for (let i = 0; i < sCount; i++) {
        const sx = -len * 0.36 + (len * 0.72 * i) / Math.max(1, sCount - 1);
        const sl = addSharedMesh(wg, slitGeo, slitMat, false, false);
        sl.position.set(sx, 3.25, wallT * 0.5 + 0.02);
      }

      addBattlements(wg, len - 0.2, wallT + 0.34, wallH + 0.12, 0, 0, 0, false);
      group.add(wg);
    };

    // Sayap depan kiri & kanan
    addCurtainWall(5.6, -7.2, frontZ, 0);
    addCurtainWall(5.6, 7.2, frontZ, 0);
    // Dinding samping kiri & kanan (arah luar +X / -X)
    addCurtainWall(14.8, -halfW, (frontZ + backZ) * 0.5, -Math.PI * 0.5);
    addCurtainWall(14.8, halfW, (frontZ + backZ) * 0.5, Math.PI * 0.5);
    // Dinding belakang
    addCurtainWall(halfW * 2, 0, backZ, Math.PI);

    // 4 menara sudut (menara belakang lebih tinggi + dormers)
    addTower(-halfW, frontZ, 2.0, 9.4, roofOrange, { spireH: 4.5, poleH: 2.2 });
    addTower(halfW, frontZ, 2.0, 9.4, roofOrange, { spireH: 4.5, poleH: 2.2 });
    addTower(-halfW, backZ, 2.25, 11.8, roofRed, { spireH: 5.4, poleH: 2.6, dormers: true });
    addTower(halfW, backZ, 2.25, 11.8, roofRed, { spireH: 5.4, poleH: 2.6, dormers: true });

    // Tangga kayu di sisi dalam dinding kanan menuju jalan patroli atas
    const stairSteps = 9;
    const stairGrp = new THREE.Group();
    stairGrp.position.set(halfW - 1.55, courtY, 4.6);
    for (let i = 0; i < stairSteps; i++) {
      const sh = (wallH / stairSteps) * (i + 1);
      const st = makeMesh(new THREE.BoxGeometry(1.15, 0.22, 0.72), timberMat);
      st.position.set(0, sh - 0.11, -i * 0.62);
      stairGrp.add(st);
    }
    const postStair = makeMesh(new THREE.BoxGeometry(0.2, wallH, 0.2), timberDark);
    postStair.position.set(-0.48, wallH * 0.5, -(stairSteps - 1) * 0.62);
    stairGrp.add(postStair);
    group.add(stairGrp);

    // Properti halaman dalam (peti kayu & tong di sisi kiri)
    const propGrp = new THREE.Group();
    propGrp.position.set(-halfW + 2.2, courtY, 3.6);
    const crate1 = makeMesh(new THREE.BoxGeometry(1.0, 0.9, 1.0), timberMat);
    crate1.position.set(0, 0.45, 0);
    const crate2 = makeMesh(new THREE.BoxGeometry(0.76, 0.76, 0.76), timberDark);
    crate2.position.set(0.1, 1.28, -0.08);
    crate2.rotation.y = 0.35;
    const barrel1 = makeMesh(new THREE.CylinderGeometry(0.38, 0.35, 0.96, 8), timberMat);
    barrel1.position.set(0.95, 0.48, 0.52);
    const barrelBand = makeMesh(new THREE.TorusGeometry(0.37, 0.03, 4, 8), ironMat);
    barrelBand.rotation.x = Math.PI * 0.5;
    barrelBand.position.set(0.95, 0.72, 0.52);
    const barrel2 = makeMesh(new THREE.CylinderGeometry(0.36, 0.34, 0.92, 8), timberDark);
    barrel2.position.set(1.05, 0.46, -0.46);
    propGrp.add(crate1, crate2, barrel1, barrelBand, barrel2);
    group.add(propGrp);

    // ---------------------------------------------------------
    // 4. KEEP (DONJON) UTAMA + GREAT HALL + PINTU GANDA INTERAKTIF
    // ---------------------------------------------------------
    const keepGroup = new THREE.Group();
    keepGroup.position.set(0, 0, -2.7);
    const kW = 10.6;
    const kD = 6.6;
    const kFloorY = 1.0;
    const kBodyH = 11.4;
    const kTopY = kFloorY + kBodyH;
    const kWallT = 0.72;
    const kArchR = 1.32;
    const kJambH = 2.65;

    // Pondasi batu kuat Keep + tangga agung depan
    const kPlinth = makeMesh(new THREE.BoxGeometry(kW + 0.8, kFloorY + 0.5, kD + 0.8), stoneDark);
    kPlinth.position.y = (kFloorY - 0.5) * 0.5;
    keepGroup.add(kPlinth);

    const kLanding = makeMesh(new THREE.BoxGeometry(4.2, kFloorY - courtY, 1.35), stoneLight);
    kLanding.position.set(0, courtY + (kFloorY - courtY) * 0.5, kD * 0.5 + 0.68);
    keepGroup.add(kLanding);
    for (let s = 0; s < 4; s++) {
      const sh = (kFloorY - courtY) * ((4 - s) / 4);
      const step = makeMesh(new THREE.BoxGeometry(4.0, sh, 0.46), s % 2 === 0 ? stoneLight : stoneTrim);
      step.position.set(0, courtY + sh * 0.5, kD * 0.5 + 1.48 + s * 0.44);
      keepGroup.add(step);
    }
    for (const sx of [-1, 1]) {
      const rail = makeMesh(new THREE.BoxGeometry(0.46, 0.96, 2.7), stoneMat);
      rail.position.set(sx * 2.18, courtY + 0.48, kD * 0.5 + 1.5);
      const bz = createBrazier(0.86);
      bz.position.set(sx * 2.18, courtY + 0.96, kD * 0.5 + 2.6);
      keepGroup.add(rail, bz);
    }

    // Dinding depan bawah Keep (berlubang lengkung menuju Great Hall!)
    const lowH = 5.2;
    const kFrontLowGeo = trackGeo(buildArchSpandrelGeo(kW, lowH, kArchR, kJambH, kWallT));
    const kFrontLow = addSharedMesh(keepGroup, kFrontLowGeo, stoneMat);
    kFrontLow.position.set(0, kFloorY, kD * 0.5 - kWallT * 0.5);
    addArchVoussoirs(keepGroup, kArchR, kFloorY + kJambH, kD * 0.5 + 0.05, 0.34, 1.35);

    // Ruang dalam Great Hall (lantai, karpet merah, pilar & perapian hangat)
    const hallFloor = makeMesh(new THREE.BoxGeometry(kW - 0.8, 0.14, kD - 0.8), stoneLight, false, true);
    hallFloor.position.set(0, kFloorY - 0.02, 0);
    const royalCarpet = makeMesh(new THREE.BoxGeometry(1.75, 0.04, kD - 0.9), carpetMat, false, true);
    royalCarpet.position.set(0, kFloorY + 0.07, 0);
    const hallCeiling = makeMesh(new THREE.BoxGeometry(kW - 0.8, 0.2, kD - 0.8), timberDark);
    hallCeiling.position.set(0, kFloorY + lowH, 0);
    keepGroup.add(hallFloor, royalCarpet, hallCeiling);

    // Perapian & lambang singgasana hangat di ujung belakang Great Hall
    const throneBack = makeMesh(new THREE.BoxGeometry(2.6, 3.2, 0.45), stoneDark);
    throneBack.position.set(0, kFloorY + 1.6, -kD * 0.5 + 0.7);
    const throneFire = makeMesh(new THREE.BoxGeometry(1.25, 0.72, 0.35), emberMat, false, false);
    throneFire.position.set(0, kFloorY + 0.55, -kD * 0.5 + 0.88);
    animatedGlows.push(throneFire);
    keepGroup.add(throneBack, throneFire);

    // Dinding samping & belakang lantai bawah + tubuh atas Keep
    const kUpperBody = makeMesh(new THREE.BoxGeometry(kW, kBodyH - lowH, kD), stoneMat);
    kUpperBody.position.set(0, kFloorY + lowH + (kBodyH - lowH) * 0.5, 0);
    const kSideL = makeMesh(new THREE.BoxGeometry(kWallT, lowH, kD - kWallT), stoneMat);
    kSideL.position.set(-kW * 0.5 + kWallT * 0.5, kFloorY + lowH * 0.5, -kWallT * 0.5);
    const kSideR = kSideL.clone();
    kSideR.position.x = kW * 0.5 - kWallT * 0.5;
    const kBack = makeMesh(new THREE.BoxGeometry(kW, lowH, kWallT), stoneMat);
    kBack.position.set(0, kFloorY + lowH * 0.5, -kD * 0.5 + kWallT * 0.5);
    keepGroup.add(kUpperBody, kSideL, kSideR, kBack);

    // 4 buttress (penopang miring batu) di sudut & tengah fasad Keep
    for (const bx of [-kW * 0.5 + 0.1, -2.8, 2.8, kW * 0.5 - 0.1]) {
      for (const sz of [-1, 1]) {
        const bLow = makeMesh(new THREE.BoxGeometry(0.86, kBodyH * 0.65, 0.62), stoneTrim);
        bLow.position.set(bx, kFloorY + kBodyH * 0.325, sz * (kD * 0.5 + 0.16));
        const bTop = makeMesh(new THREE.BoxGeometry(0.68, kBodyH * 0.32, 0.42), stoneLight);
        bTop.position.set(bx, kFloorY + kBodyH * 0.81, sz * (kD * 0.5 + 0.08));
        keepGroup.add(bLow, bTop);
      }
    }

    // Sabuk batu horizontal + jendela besar menyala + spanduk kerajaan
    const stringBelt = makeMesh(new THREE.BoxGeometry(kW + 0.4, 0.32, kD + 0.4), stoneLight);
    stringBelt.position.set(0, kFloorY + lowH + 0.05, 0);
    keepGroup.add(stringBelt);

    const addKeepWindow = (wx, wy, wz, rotY, w = 0.92, h = 1.85) => {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      wg.rotation.y = rotY;
      wg.add(makeMesh(new THREE.BoxGeometry(w + 0.24, h + 0.24, 0.24), stoneLight));
      const g = makeMesh(new THREE.BoxGeometry(w, h, 0.16), winWarm, false, false);
      g.position.z = 0.06;
      const mV = makeMesh(new THREE.BoxGeometry(0.08, h, 0.24), stoneDark, false, false);
      mV.position.z = 0.09;
      const mH = makeMesh(new THREE.BoxGeometry(w, 0.08, 0.24), stoneDark, false, false);
      mH.position.set(0, 0.18, 0.09);
      wg.add(g, mV, mH);
      keepGroup.add(wg);
    };
    addKeepWindow(0, kFloorY + 8.3, kD * 0.5 + 0.06, 0, 1.45, 2.35);
    addKeepWindow(-3.8, kFloorY + 8.2, kD * 0.5 + 0.06, 0, 0.86, 1.65);
    addKeepWindow(3.8, kFloorY + 8.2, kD * 0.5 + 0.06, 0, 0.86, 1.65);
    addKeepWindow(0, kFloorY + 8.3, -kD * 0.5 - 0.06, Math.PI, 1.3, 2.15);
    for (const sx of [-1, 1]) {
      addKeepWindow(sx * (kW * 0.5 + 0.06), kFloorY + 8.2, 0, sx * Math.PI * 0.5, 0.96, 1.8);
      // Spanduk merah ber-lis emas di samping gerbang Keep
      const ban = makeMesh(new THREE.BoxGeometry(0.86, 3.3, 0.09), flagMat, false, false);
      ban.position.set(sx * 2.8, kFloorY + 6.9, kD * 0.5 + 0.44);
      const bGold = makeMesh(new THREE.BoxGeometry(0.24, 2.75, 0.11), goldMat, false, false);
      bGold.position.set(sx * 2.8, kFloorY + 6.9, kD * 0.5 + 0.45);
      keepGroup.add(ban, bGold);
    }

    // Pintu ganda Keep (INTERAKTIF menuju Great Hall!)
    const keepDoors = buildDoubleArchDoors('castle_keep', 'Pintu Keep', 0, kFloorY, kD * 0.5 - 0.34, kArchR, kJambH);
    keepGroup.add(keepDoors.pivotGroup);
    registerDoor({
      id: 'castle_keep',
      label: 'Pintu Keep',
      anchorObj: keepDoors.pivotGroup,
      meshes: keepDoors.hitMeshes,
      speed: 1.5,
      maxDist: 32,
      applyProgress(t) {
        const e = smoothstep(0, 1, t);
        keepDoors.leftPivot.rotation.y = e * 1.55;
        keepDoors.rightPivot.rotation.y = -e * 1.55;
      },
    });

    // Mahkota battlement Keep + 4 bartizan sudut + atap pelana tinggi + cerobong kembar
    const kCrown = makeMesh(new THREE.BoxGeometry(kW + 0.72, 0.42, kD + 0.72), stoneDark);
    kCrown.position.y = kTopY + 0.1;
    keepGroup.add(kCrown);
    addBattlements(keepGroup, kW + 0.45, kD + 0.55, kTopY + 0.3, 0, 0, 0, true);
    addBattlements(keepGroup, kD + 0.45, kW + 0.55, kTopY + 0.3, 0, 0, Math.PI * 0.5, true);

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const bart = new THREE.Group();
        bart.position.set(sx * (kW * 0.5 + 0.25), kTopY - 1.2, sz * (kD * 0.5 + 0.25));
        const bConeBase = makeMesh(new THREE.ConeGeometry(0.95, 1.4, 6), stoneDark);
        bConeBase.rotation.x = Math.PI;
        bConeBase.position.y = -0.5;
        const bBody = makeMesh(new THREE.CylinderGeometry(0.92, 0.88, 2.3, 6), stoneLight);
        bBody.position.y = 1.25;
        const bRoof = makeMesh(new THREE.ConeGeometry(1.18, 2.4, 6), roofRed);
        bRoof.position.y = 3.55;
        const bFin = makeMesh(new THREE.SphereGeometry(0.11, 6, 5), goldMat);
        bFin.position.y = 4.82;
        bart.add(bConeBase, bBody, bRoof, bFin);
        keepGroup.add(bart);
      }
    }

    // Atap pelana tengah Keep + 2 cerobong batu + tiang bendera tertinggi
    const kRoofH = 3.6;
    const kRoofHalfD = kD * 0.46;
    const kSlopeA = Math.atan2(kRoofH, kRoofHalfD);
    const kSlopeLen = Math.hypot(kRoofHalfD, kRoofH) + 0.32;
    for (const dirZ of [-1, 1]) {
      const sg = new THREE.Group();
      sg.position.set(0, kTopY + 0.5 + kRoofH, 0);
      sg.rotation.x = dirZ * kSlopeA;
      const slab = makeMesh(new THREE.BoxGeometry(kW - 0.6, 0.22, kSlopeLen), roofRed);
      slab.position.set(0, 0.11, dirZ * kSlopeLen * 0.5);
      sg.add(slab);
      keepGroup.add(sg);
    }
    const kGableGeo = trackGeo(buildGableWallGeo(kRoofHalfD * 2, kRoofH, 0.42));
    for (const sx of [-1, 1]) {
      const kg = addSharedMesh(keepGroup, kGableGeo, stoneLight);
      kg.position.set(sx * (kW * 0.5 - 0.52), kTopY + 0.5, 0);
      const ch = makeMesh(new THREE.BoxGeometry(0.86, 2.6, 0.86), stoneDark);
      ch.position.set(sx * 3.1, kTopY + 3.0, -0.5);
      const chCap = makeMesh(new THREE.BoxGeometry(1.06, 0.22, 1.06), stoneLight);
      chCap.position.set(sx * 3.1, kTopY + 4.35, -0.5);
      keepGroup.add(ch, chCap);
    }
    const kRidge = makeMesh(new THREE.BoxGeometry(kW - 0.4, 0.32, 0.36), roofDark);
    kRidge.position.y = kTopY + 0.62 + kRoofH;
    keepGroup.add(kRidge);
    addFlag(keepGroup, 0, kTopY + 0.72 + kRoofH, 0, 3.8, true);

    group.add(keepGroup);
    return group;
  }

  function createWell() {
    const group = new THREE.Group();
    const stone = mat(config.palette.castleStoneDark);
    const timber = mat(config.palette.timber);
    const roof = mat(config.palette.roofOrange);
    const wall = makeMesh(new THREE.CylinderGeometry(1.25, 1.32, 1.1, 8), stone);
    wall.position.y = 0.55;

    const waterMat = new THREE.ShaderMaterial({
      uniforms: { uTime: shaderUniforms.uTime },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float r = length(p.xz);
          p.y += sin(r * 10.0 - uTime * 3.2) * 0.018;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 c = (vUv - 0.5) * 2.0;
          float r = length(c);
          float ripple = 0.5 + 0.5 * sin(r * 18.0 - uTime * 3.8);
          float caustic = smoothstep(0.45, 0.92, sin(c.x * 11.0 + uTime * 1.8) * sin(c.y * 11.0 - uTime * 1.5));
          vec3 col = mix(vec3(0.24, 0.66, 0.88), vec3(0.08, 0.36, 0.58), smoothstep(0.1, 0.95, r));
          col += vec3(0.45, 0.72, 0.92) * (caustic * 0.38 + ripple * 0.14);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    disposables.push(waterMat);
    const water = makeMesh(new THREE.CylinderGeometry(0.95, 0.95, 0.14, 16), waterMat, false, false);
    water.position.y = 0.95;

    const postL = makeMesh(new THREE.BoxGeometry(0.18, 2.4, 0.18), timber);
    postL.position.set(1.1, 1.8, 0);
    const postR = postL.clone();
    postR.position.x = -1.1;
    const roofCone = makeMesh(new THREE.ConeGeometry(1.95, 1.25, 4), roof);
    roofCone.rotation.y = Math.PI * 0.25;
    roofCone.position.y = 3.3;
    group.add(wall, water, postL, postR, roofCone);
    return group;
  }

  function getOrBuildTreeAssets(variantId) {
    const variants = config.treeVariants;
    const safeId = variants[variantId]
      ? variantId
      : (variants.oak ? 'oak' : Object.keys(variants)[0]);
    if (treeAssetCache.has(safeId)) return treeAssetCache.get(safeId);

    const variant = variants[safeId];
    const settings = config.treeSettings;
    const seed = hashString(safeId) + 4099;
    const rng = seededRandom(seed);

    const blueprint = getTreeBlueprint(safeId);

    const branchGeos = blueprint.branches.map((branchDef, idx) =>
      buildCurvedBranchGeometry(branchDef, variant.trunkColor, variant.trunkDarkColor, idx * 1.7 + 0.4)
    );
    const trunkGeo = mergeIndexedGeometries(branchGeos);
    const barkTex = createBarkTexture(seed + 19);
    const trunkMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      map: barkTex,
      vertexColors: true,
    });

    const alphaMap = createTreeLeafAlphaMap(variant, settings.textureSize, rng);
    const foliageGeo = buildTreeFoliageGeometry(variant, blueprint, rng);
    const foliageMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      vertexColors: true,
      alphaMap,
      alphaTest: settings.alphaTest,
      side: THREE.DoubleSide,
    });

    const depthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      alphaMap,
      alphaTest: settings.alphaTest,
    });

    let shadowMat = null;
    if (settings.showGroundShadow) {
      if (!sharedTreeShadowGeo) {
        sharedTreeShadowGeo = new THREE.CircleGeometry(1, 20);
        sharedTreeShadowGeo.rotateX(-Math.PI / 2);
        disposables.push(sharedTreeShadowGeo);
      }
      if (!sharedTreeShadowTex) {
        sharedTreeShadowTex = createTreeShadowTexture();
        disposables.push(sharedTreeShadowTex);
      }
      shadowMat = new THREE.MeshBasicMaterial({
        map: sharedTreeShadowTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      disposables.push(shadowMat);
    }

    disposables.push(trunkGeo, barkTex, trunkMat, alphaMap, foliageGeo, foliageMat, depthMat);

    const assets = {
      trunkGeo,
      trunkMat,
      foliageGeo,
      foliageMat,
      depthMat,
      shadowMat,
      crownPivotY: blueprint.crownPivotY,
      shadowRadius: variant.shadowRadius ?? 2.4,
    };
    treeAssetCache.set(safeId, assets);
    return assets;
  }

  function createStylizedTree(variantId = 'oak', scale = 1.0, rotY = 0, phase = 0) {
    const settings = config.treeSettings;
    const assets = getOrBuildTreeAssets(variantId);
    const group = new THREE.Group();

    const trunkMesh = new THREE.Mesh(assets.trunkGeo, assets.trunkMat);
    trunkMesh.name = 'tree-trunk';
    trunkMesh.castShadow = settings.castShadow;
    trunkMesh.receiveShadow = settings.receiveShadow;
    group.add(trunkMesh);

    const foliagePivot = new THREE.Group();
    foliagePivot.position.y = assets.crownPivotY;
    const foliageMesh = new THREE.Mesh(assets.foliageGeo, assets.foliageMat);
    foliageMesh.castShadow = settings.castShadow;
    foliageMesh.receiveShadow = settings.receiveShadow;
    foliageMesh.customDepthMaterial = assets.depthMat;
    foliagePivot.add(foliageMesh);
    group.add(foliagePivot);
    animatedCanopies.push({ pivot: foliagePivot, phase });

    if (assets.shadowMat && sharedTreeShadowGeo) {
      const groundShadow = new THREE.Mesh(sharedTreeShadowGeo, assets.shadowMat);
      groundShadow.position.y = 0.02;
      groundShadow.scale.set(assets.shadowRadius, 1, assets.shadowRadius);
      groundShadow.castShadow = false;
      groundShadow.receiveShadow = false;
      group.add(groundShadow);
    }

    group.rotation.y = rotY;
    group.scale.setScalar(scale);
    return group;
  }

  return {
    name: 'world',
    doors,
    getCullOccluders() {
      return worldCullOccluders;
    },
    toggleDoor,
    setDoorOpen,

    init(game) {
      scene = game.scene;
      camera = game.camera ?? null;
      events = game.events ?? null;
      domEl = game.renderer?.domElement ?? null;
      rootGroup = new THREE.Group();
      rootGroup.name = 'world';

      if (scene.fog && scene.fog.isFog) {
        cullDistance = Math.max(scene.fog.far + 6, 25);
      }

      const castle = createCastle();
      castle.position.set(config.village.castle.x, 0, config.village.castle.z);
      castle.rotation.y = config.village.castle.rotY ?? 0;
      rootGroup.add(castle);

      const well = createWell();
      well.position.set(config.village.well.x, 0, config.village.well.z);
      rootGroup.add(well);

      const smith = createShopHouse('blacksmith');
      smith.position.set(config.village.blacksmith.x, 0, config.village.blacksmith.z);
      smith.rotation.y = config.village.blacksmith.rotY;
      rootGroup.add(smith);

      const alchemy = createShopHouse('alchemy');
      alchemy.position.set(config.village.alchemy.x, 0, config.village.alchemy.z);
      alchemy.rotation.y = config.village.alchemy.rotY;
      rootGroup.add(alchemy);

      const houses = config.village.houses.map((h, idx) => {
        const house = createHouse(h.w, h.d, h.h, h.roof, idx);
        house.position.set(h.x, 0, h.z);
        house.rotation.y = h.rotY;
        rootGroup.add(house);
        return house;
      });

      const trees = config.village.trees.map((t, idx) => {
        const rotY = t.rotY !== undefined ? t.rotY : idx * 1.37;
        const tree = createStylizedTree(t.variant, t.scale, rotY, idx * 0.93);
        tree.position.set(t.x, 0, t.z);
        rootGroup.add(tree);
        return tree;
      });

      const buildingExclude = buildExcludeSet(true);
      bakeStaticMeshes(castle, buildingExclude);
      bakeStaticMeshes(well, buildingExclude);
      bakeStaticMeshes(smith, buildingExclude);
      bakeStaticMeshes(alchemy, buildingExclude);
      houses.forEach((house) => bakeStaticMeshes(house, buildingExclude));

      rootGroup.updateMatrixWorld(true);
      const pivotExclude = buildExcludeSet(false);
      dynamicDoorPivots.forEach((pv) => bakeStaticMeshes(pv, pivotExclude));

      const usedGeos = new Set();
      rootGroup.traverse((o) => {
        if (o.isMesh && o.geometry) usedGeos.add(o.geometry);
      });
      for (let i = disposables.length - 1; i >= 0; i--) {
        const item = disposables[i];
        if (item && item.isBufferGeometry && !usedGeos.has(item)) {
          item.dispose();
          disposables.splice(i, 1);
        }
      }

      addCullable(castle, 3.0);
      addCullable(well, 1.0);
      addCullable(smith, 3.0);
      addCullable(alchemy, 3.0);
      houses.forEach((house) => addCullable(house, 3.0));
      trees.forEach((tree) => addCullable(tree, 0.8));

      const worldOccluders = { boxes: [], cylinders: [] };
      const addBuildingOccluder = (obj, shrinkMargin = 0.25) => {
        obj.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(obj);
        if (box.isEmpty()) return;
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        worldOccluders.boxes.push({
          x: center.x,
          z: center.z,
          halfWidth: size.x * 0.5,
          halfDepth: size.z * 0.5,
          height: size.y,
          baseY: box.min.y,
          rotationY: obj.rotation.y,
          shrinkMargin,
        });
      };
      addBuildingOccluder(castle, 0.25);
      addBuildingOccluder(smith, 0.25);
      addBuildingOccluder(alchemy, 0.25);
      houses.forEach((house) => addBuildingOccluder(house, 0.25));

      trees.forEach((tree) => {
        tree.updateMatrixWorld(true);
        tree.traverse((obj) => {
          if (obj.name !== 'tree-trunk' || !obj.isMesh) return;
          obj.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(obj);
          if (box.isEmpty()) return;
          const center = box.getCenter(new THREE.Vector3());
          const size = box.getSize(new THREE.Vector3());
          worldOccluders.cylinders.push({
            x: center.x,
            z: center.z,
            radius: Math.max(size.x, size.z) * 0.5,
            height: size.y,
            baseY: box.min.y,
          });
        });
      });

      worldCullOccluders = worldOccluders;
      events?.emit?.('world:cullOccluders', worldOccluders);

      scene.add(rootGroup);
      if (recipe) recipe.apply(rootGroup, THREE, config, helpers);
      game.systems.validateAssetRoot(rootGroup);

      unsubAtmosphere = events?.on?.('environment:atmosphere', (info) => {
        if (typeof info?.fogFar === 'number') {
          cullDistance = Math.max(info.fogFar + 6, 25);
        }
      }) ?? null;

      if (domEl) {
        prevCursor = domEl.style.cursor;
        domEl.addEventListener('pointerdown', onPointerDown);
        domEl.addEventListener('pointerup', onPointerUp);
        domEl.addEventListener('pointermove', onPointerMove);
      }
      window.addEventListener('keydown', onKeyDown);
    },

    update(dt) {
      elapsedTime += dt;
      shaderUniforms.uTime.value = elapsedTime;

      if (camera && cullables.length > 0) {
        camera.updateMatrixWorld();
        projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        frustum.setFromProjectionMatrix(projScreenMatrix);
        const cx = camera.position.x;
        const cz = camera.position.z;

        for (let i = 0; i < cullables.length; i++) {
          const c = cullables[i];
          const dx = c.sphere.center.x - cx;
          const dz = c.sphere.center.z - cz;
          const edgeDist = Math.hypot(dx, dz) - c.sphere.radius;
          c.obj.visible = edgeDist <= cullDistance && frustum.intersectsSphere(c.sphere);
        }
      }

      animatedFlags.forEach((flag, idx) => {
        if (!isObjVisible(flag)) return;
        flag.rotation.y = Math.sin(elapsedTime * 3.2 + idx * 1.1) * 0.16;
      });

      animatedGlows.forEach((g, idx) => {
        if (!isObjVisible(g)) return;
        if (!g.userData.baseScale) g.userData.baseScale = g.scale.clone();
        const s = 0.92 + Math.sin(elapsedTime * 4.5 + idx) * 0.12;
        g.scale.copy(g.userData.baseScale).multiplyScalar(s);
      });

      const swayStrength = config.treeSettings.windSwayStrength;
      const swaySpeed = config.treeSettings.windSwaySpeed;
      animatedCanopies.forEach((c) => {
        if (!isObjVisible(c.pivot)) return;
        c.pivot.rotation.z = Math.sin(elapsedTime * swaySpeed + c.phase) * swayStrength;
        c.pivot.rotation.x = Math.cos(elapsedTime * swaySpeed * 0.8 + c.phase * 1.3) * (swayStrength * 0.65);
      });

      smokePuffs.forEach((p) => {
        if (!isObjVisible(p.mesh)) return;
        if (p.baseOpacity === undefined) p.baseOpacity = p.mesh.material.opacity;
        const t = (elapsedTime * p.speed + p.phase) % 1;
        p.mesh.position.set(
          p.baseX + Math.sin(elapsedTime + p.phase * 6) * 0.25,
          p.baseY + t * 2.8,
          p.baseZ + Math.cos(elapsedTime * 0.8 + p.phase * 4) * 0.15
        );
        p.mesh.scale.setScalar(0.7 + t * 1.2);
        p.mesh.material.opacity = clamp((1 - t) * p.baseOpacity, 0, p.baseOpacity);
      });

      doors.forEach((d) => {
        const target = d.isOpen ? 1 : 0;
        if (Math.abs(d.progress - target) > 0.0005) {
          const step = dt * d.speed;
          d.progress = d.progress < target
            ? Math.min(target, d.progress + step)
            : Math.max(target, d.progress - step);
          d.applyProgress(d.progress);
        }
      });
    },

    dispose() {
      if (unsubAtmosphere) unsubAtmosphere();
      unsubAtmosphere = null;

      if (domEl) {
        domEl.removeEventListener('pointerdown', onPointerDown);
        domEl.removeEventListener('pointerup', onPointerUp);
        domEl.removeEventListener('pointermove', onPointerMove);
        domEl.style.cursor = prevCursor;
      }
      window.removeEventListener('keydown', onKeyDown);

      if (rootGroup && scene) scene.remove(rootGroup);
      disposables.forEach((d) => d.dispose && d.dispose());
      disposables.length = 0;
      if (helpers.disposeResources) helpers.disposeResources();

      matCache.clear();
      bakedMatCache.clear();
      treeAssetCache.clear();
      animatedFlags.length = 0;
      animatedGlows.length = 0;
      animatedCanopies.length = 0;
      smokePuffs.length = 0;
      doors.length = 0;
      doorRaycastMeshes.length = 0;
      dynamicDoorPivots.clear();
      cullables.length = 0;

      pointerDownPos.active = false;
      pointerDownPos.pointerId = null;

      sharedTreeShadowGeo = null;
      sharedTreeShadowTex = null;
      worldCullOccluders = null;
      rootGroup = null;
      scene = null;
      camera = null;
      events = null;
      domEl = null;
    },
  };
}