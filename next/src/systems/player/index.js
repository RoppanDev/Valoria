import * as THREE from 'three';
import defaultConfig from './config.json' with { type: 'json' };

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

function clampNum(value, fallback, min, max) {
  if (value === null || value === undefined || value === '') return fallback;
  const n = Number(value);
  return THREE.MathUtils.clamp(Number.isFinite(n) ? n : fallback, min, max);
}

function clampByte(n) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function createRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parseRgb(hexInput, fallback = { r: 224, g: 177, b: 140 }) {
  try {
    const c = new THREE.Color(hexInput);
    if (!Number.isFinite(c.r) || !Number.isFinite(c.g) || !Number.isFinite(c.b)) {
      return fallback;
    }
    return {
      r: clampByte(c.r * 255),
      g: clampByte(c.g * 255),
      b: clampByte(c.b * 255),
    };
  } catch {
    return fallback;
  }
}

function rgbStr(base, dr, dg, db, a) {
  const r = clampByte(base.r + dr);
  const g = clampByte(base.g + dg);
  const b = clampByte(base.b + db);
  return a !== undefined ? `rgba(${r},${g},${b},${a})` : `rgb(${r},${g},${b})`;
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

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function softOval(ctx2, x, y, rx, ry, colorA, colorB) {
  ctx2.save();
  ctx2.translate(x, y);
  ctx2.scale(rx, ry);
  const g = ctx2.createRadialGradient(0, 0, 0.05, 0, 0, 1.0);
  g.addColorStop(0.0, colorA);
  g.addColorStop(1.0, colorB);
  ctx2.fillStyle = g;
  ctx2.beginPath();
  ctx2.arc(0, 0, 1.0, 0, Math.PI * 2);
  ctx2.fill();
  ctx2.restore();
}

function lerpDamp(cur, target, dt, lambda) {
  const t = 1 - Math.exp(-lambda * dt);
  return cur + (target - cur) * t;
}

function smoothstep01(edge0, edge1, x) {
  const t = clamp((x - edge0) / Math.max(1e-5, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// =========================================================================
// GEOMETRY BUILDERS (CH-MP01 Loft, Band, Tube, ZLoft, Eyes, Ears, Blade)
// =========================================================================

function buildLoftGeo(rings, segs, capBottom = true, capTop = true) {
  const stride = segs + 1;
  const pos = [];
  const uv = [];
  const idx = [];
  const yMin = rings[0].y;
  const yMax = rings[rings.length - 1].y;
  const ySpan = Math.max(0.0001, yMax - yMin);

  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    const v = ring.v !== undefined ? ring.v : (ring.y - yMin) / ySpan;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const theta = u * Math.PI * 2;
      const pt = ring.sample(theta, Math.cos(theta), Math.sin(theta));
      pos.push(pt[0], pt[1], pt[2]);
      uv.push(u, v);
    }
  }

  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < segs; i++) {
      const a = r * stride + i;
      const b = r * stride + i + 1;
      const d = (r + 1) * stride + i;
      const c = (r + 1) * stride + i + 1;
      idx.push(a, d, b, b, d, c);
    }
  }

  if (capBottom) {
    const bc = rings[0].center || [0, rings[0].y, 0];
    const bcIdx = pos.length / 3;
    pos.push(bc[0], bc[1], bc[2]);
    uv.push(0.5, 0.0);
    for (let i = 0; i < segs; i++) idx.push(bcIdx, i, i + 1);
  }

  if (capTop) {
    const last = rings.length - 1;
    const base = last * stride;
    const tc = rings[last].center || [0, rings[last].y, 0];
    const tcIdx = pos.length / 3;
    pos.push(tc[0], tc[1], tc[2]);
    uv.push(0.5, 1.0);
    for (let i = 0; i < segs; i++) idx.push(tcIdx, base + i + 1, base + i);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function buildThickBandGeo(outerRings, innerRings, segs) {
  const stride = segs + 1;
  const nR = outerRings.length;
  const pos = [];
  const uv = [];
  const idx = [];

  for (let r = 0; r < nR; r++) {
    const v = r / Math.max(1, nR - 1);
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const th = u * Math.PI * 2;
      const pt = outerRings[r](th, Math.cos(th), Math.sin(th));
      pos.push(pt[0], pt[1], pt[2]);
      uv.push(u, v);
    }
  }

  const inOffset = pos.length / 3;
  for (let r = 0; r < nR; r++) {
    const v = r / Math.max(1, nR - 1);
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const th = u * Math.PI * 2;
      const pt = innerRings[r](th, Math.cos(th), Math.sin(th));
      pos.push(pt[0], pt[1], pt[2]);
      uv.push(u, v);
    }
  }

  for (let r = 0; r < nR - 1; r++) {
    for (let i = 0; i < segs; i++) {
      const a = r * stride + i;
      const b = r * stride + i + 1;
      const d = (r + 1) * stride + i;
      const c = (r + 1) * stride + i + 1;
      idx.push(a, d, b, b, d, c);
      const ia = inOffset + a;
      const ib = inOffset + b;
      const id = inOffset + d;
      const ic = inOffset + c;
      idx.push(ia, ib, id, ib, ic, id);
    }
  }

  const topO = (nR - 1) * stride;
  const topI = inOffset + topO;
  for (let i = 0; i < segs; i++) {
    idx.push(topO + i, topI + i, topO + i + 1, topO + i + 1, topI + i, topI + i + 1);
    idx.push(i, i + 1, inOffset + i, i + 1, inOffset + i + 1, inOffset + i);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function buildTubeAlongPath(pts, radiiX, radiiZ, segs, capStart = true, capEnd = true) {
  const n = pts.length;
  const stride = segs + 1;
  const tangents = [];

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const norm = (a) => {
    const len = Math.hypot(a[0], a[1], a[2]);
    return len < 1e-6 ? [0, -1, 0] : [a[0] / len, a[1] / len, a[2] / len];
  };

  for (let k = 0; k < n; k++) {
    if (k === 0) tangents.push(norm(sub(pts[1], pts[0])));
    else if (k === n - 1) tangents.push(norm(sub(pts[n - 1], pts[n - 2])));
    else tangents.push(norm(sub(pts[k + 1], pts[k - 1])));
  }

  const pos = [];
  const uv = [];
  const idx = [];
  const ref0 = Math.abs(tangents[0][2]) < 0.88 ? [0, 0, 1] : [1, 0, 0];
  let N = norm(cross(tangents[0], ref0));
  let B = norm(cross(tangents[0], N));

  for (let k = 0; k < n; k++) {
    const T = tangents[k];
    if (k > 0) {
      const proj = sub(N, scale(T, dot(N, T)));
      const pLen = Math.hypot(proj[0], proj[1], proj[2]);
      if (pLen > 1e-5) N = scale(proj, 1 / pLen);
      else {
        const ref = Math.abs(T[2]) < 0.88 ? [0, 0, 1] : [1, 0, 0];
        N = norm(cross(T, ref));
      }
      B = norm(cross(T, N));
    }
    const rx = radiiX[k];
    const rz = radiiZ[k];
    const v = k / Math.max(1, n - 1);
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const th = u * Math.PI * 2;
      const c = Math.cos(th);
      const s = Math.sin(th);
      pos.push(
        pts[k][0] + N[0] * c * rx + B[0] * s * rz,
        pts[k][1] + N[1] * c * rx + B[1] * s * rz,
        pts[k][2] + N[2] * c * rx + B[2] * s * rz
      );
      uv.push(u, v);
    }
  }

  for (let k = 0; k < n - 1; k++) {
    for (let i = 0; i < segs; i++) {
      const a = k * stride + i;
      const b = k * stride + i + 1;
      const d = (k + 1) * stride + i;
      const c = (k + 1) * stride + i + 1;
      idx.push(a, b, d, b, c, d);
    }
  }

  if (capStart) {
    const scIdx = pos.length / 3;
    pos.push(pts[0][0], pts[0][1], pts[0][2]);
    uv.push(0.5, 0.0);
    for (let i = 0; i < segs; i++) idx.push(scIdx, i + 1, i);
  }

  if (capEnd) {
    const last = n - 1;
    const base = last * stride;
    const ecIdx = pos.length / 3;
    pos.push(pts[last][0], pts[last][1], pts[last][2]);
    uv.push(0.5, 1.0);
    for (let i = 0; i < segs; i++) idx.push(ecIdx, base + i, base + i + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function buildZLoftGeo(slices, segs, capBack = true, capFront = true) {
  const stride = segs + 1;
  const pos = [];
  const uv = [];
  const idx = [];
  const zMin = slices[0].z;
  const zMax = slices[slices.length - 1].z;
  const zSpan = Math.max(0.0001, zMax - zMin);

  for (let k = 0; k < slices.length; k++) {
    const sl = slices[k];
    const v = (sl.z - zMin) / zSpan;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const th = u * Math.PI * 2;
      const pt = sl.sample(th, Math.cos(th), Math.sin(th));
      pos.push(pt[0], pt[1], pt[2]);
      uv.push(u, v);
    }
  }

  for (let k = 0; k < slices.length - 1; k++) {
    for (let i = 0; i < segs; i++) {
      const a = k * stride + i;
      const b = k * stride + i + 1;
      const d = (k + 1) * stride + i;
      const c = (k + 1) * stride + i + 1;
      idx.push(a, b, d, b, c, d);
    }
  }

  if (capBack) {
    const bc = slices[0].center;
    const bcIdx = pos.length / 3;
    pos.push(bc[0], bc[1], bc[2]);
    uv.push(0.5, 0.0);
    for (let i = 0; i < segs; i++) idx.push(bcIdx, i + 1, i);
  }

  if (capFront) {
    const last = slices.length - 1;
    const base = last * stride;
    const fc = slices[last].center;
    const fcIdx = pos.length / 3;
    pos.push(fc[0], fc[1], fc[2]);
    uv.push(0.5, 1.0);
    for (let i = 0; i < segs; i++) idx.push(fcIdx, base + i, base + i + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function buildToeLoftGeo(length, rX, rY, bendX) {
  const defs = [
    { z: -0.008, cx: 0.0, rx: rX * 1.02, ry: rY * 1.02 },
    { z: length * 0.44, cx: bendX * 0.42, rx: rX * 0.96, ry: rY * 0.94 },
    { z: length * 0.8, cx: bendX * 0.82, rx: rX * 0.84, ry: rY * 0.78 },
    { z: length, cx: bendX, rx: rX * 0.56, ry: rY * 0.52 },
  ];
  const slices = defs.map((df) => {
    const cy = -0.479 + df.ry;
    return {
      z: df.z,
      center: [df.cx, cy, df.z],
      sample(_th, c, s) {
        const px = df.cx + c * df.rx;
        let py = cy + s * df.ry;
        if (s < -0.35 || py < -0.479) py = -0.479;
        return [px, py, df.z];
      },
    };
  });
  return buildZLoftGeo(slices, 8, true, true);
}

function buildCurvedEyeGeo(w, h, curveX, curveY) {
  const geo = new THREE.PlaneGeometry(w, h, 4, 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const nx = p.getX(i) / (w * 0.5);
    const ny = p.getY(i) / (h * 0.5);
    p.setZ(i, -curveX * nx * nx - curveY * ny * ny);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildCurvedEyelidGeo(w, h, curveX, curveY) {
  const geo = buildCurvedEyeGeo(w, h, curveX, curveY);
  geo.translate(0, -h * 0.5, 0);
  return geo;
}

function buildEarGeo() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.014, -0.028);
  shape.quadraticCurveTo(-0.022, 0.004, -0.014, 0.03);
  shape.quadraticCurveTo(0.004, 0.036, 0.018, 0.018);
  shape.quadraticCurveTo(0.022, -0.006, 0.012, -0.028);
  shape.quadraticCurveTo(0.0, -0.034, -0.014, -0.028);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.011,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.0055);
  geo.rotateY(Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function buildDiamondBladeGeometry(length = 0.94, baseHalfW = 0.046, baseHalfT = 0.016) {
  const rings = [
    { y: 0.0, hw: baseHalfW * 0.96, ht: baseHalfT },
    { y: length * 0.14, hw: baseHalfW * 1.04, ht: baseHalfT * 1.05 },
    { y: length * 0.68, hw: baseHalfW * 0.86, ht: baseHalfT * 0.86 },
    { y: length * 0.84, hw: baseHalfW * 0.62, ht: baseHalfT * 0.62 },
  ];
  const positions = [];
  const pushTri = (a, b, c) => positions.push(...a, ...b, ...c);
  const ringPts = (r) => [
    [r.hw, r.y, 0],
    [0, r.y, r.ht],
    [-r.hw, r.y, 0],
    [0, r.y, -r.ht],
  ];
  for (let s = 0; s < rings.length - 1; s++) {
    const a = ringPts(rings[s]);
    const b = ringPts(rings[s + 1]);
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4;
      pushTri(a[i], b[i], b[next]);
      pushTri(a[i], b[next], a[next]);
    }
  }
  const last = ringPts(rings[rings.length - 1]);
  const tip = [0, length, 0];
  for (let i = 0; i < 4; i++) pushTri(last[i], tip, last[(i + 1) % 4]);
  const base = ringPts(rings[0]);
  pushTri(base[0], base[1], base[2]);
  pushTri(base[0], base[2], base[3]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function createHeaterShieldShape(halfW, topY, bottomY) {
  const s = new THREE.Shape();
  s.moveTo(0, bottomY);
  s.quadraticCurveTo(halfW * 0.78, bottomY * 0.56, halfW, topY * 0.14);
  s.lineTo(halfW, topY * 0.76);
  s.quadraticCurveTo(halfW * 0.45, topY * 1.06, 0, topY);
  s.quadraticCurveTo(-halfW * 0.45, topY * 1.06, -halfW, topY * 0.76);
  s.lineTo(-halfW, topY * 0.14);
  s.quadraticCurveTo(-halfW * 0.78, bottomY * 0.56, 0, bottomY);
  return s;
}

// =========================================================================
// PROCEDURAL TEXTURES (CH-MP01 Torso Muscle, Limb/Face, Eyes, Shorts)
// =========================================================================

function buildTorsoSkinTextures(base, yMin, yMax) {
  const W = 512;
  const H = 512;
  const colC = makeCanvas(W, H);
  const cctx = colC.getContext('2d');
  const bmpC = makeCanvas(W, H);
  const bctx = bmpC.getContext('2d');
  const rng = createRng(101);

  const wy = (worldY) => H * (1.0 - (worldY - yMin) / Math.max(0.0001, yMax - yMin));

  const grad = cctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0.0, rgbStr(base, -6, -12, -12));
  grad.addColorStop(0.18, rgbStr(base, 18, 9, 3));
  grad.addColorStop(0.45, rgbStr(base, 8, 1, -2));
  grad.addColorStop(0.76, rgbStr(base, -6, -10, -10));
  grad.addColorStop(1.0, rgbStr(base, -18, -20, -18));
  cctx.fillStyle = grad;
  cctx.fillRect(0, 0, W, H);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 650; i++) {
    const px = rng() * W;
    const py = rng() * H;
    const r = 6 + rng() * 18;
    const delta = (rng() - 0.5) * 14;
    softOval(cctx, px, py, r, r * 0.85, rgbStr(base, delta, delta * 0.72, delta * 0.55, 0.09), rgbStr(base, 0, 0, 0, 0));
  }

  const fx = W * 0.25;
  const bx = W * 0.75;

  softOval(cctx, fx - 38, wy(0.388), 36, 26, rgbStr(base, 26, 15, 9, 0.46), rgbStr(base, 0, 0, 0, 0));
  softOval(cctx, fx + 38, wy(0.388), 36, 26, rgbStr(base, 26, 15, 9, 0.46), rgbStr(base, 0, 0, 0, 0));
  softOval(bctx, fx - 38, wy(0.388), 34, 24, 'rgba(182,182,182,0.45)', 'rgba(128,128,128,0)');
  softOval(bctx, fx + 38, wy(0.388), 34, 24, 'rgba(182,182,182,0.45)', 'rgba(128,128,128,0)');

  cctx.strokeStyle = rgbStr(base, -56, -54, -46, 0.54);
  cctx.lineCap = 'round';
  cctx.lineWidth = 6;
  cctx.beginPath();
  cctx.moveTo(fx, wy(0.456));
  cctx.lineTo(fx, wy(0.312));
  cctx.moveTo(fx - 76, wy(0.345));
  cctx.quadraticCurveTo(fx - 38, wy(0.304), fx - 4, wy(0.324));
  cctx.moveTo(fx + 76, wy(0.345));
  cctx.quadraticCurveTo(fx + 38, wy(0.304), fx + 4, wy(0.324));
  cctx.stroke();

  bctx.lineCap = 'round';
  bctx.strokeStyle = 'rgba(72,72,72,0.68)';
  bctx.lineWidth = 7;
  bctx.beginPath();
  bctx.moveTo(fx, wy(0.456));
  bctx.lineTo(fx, wy(0.056));
  bctx.moveTo(fx - 76, wy(0.345));
  bctx.quadraticCurveTo(fx - 38, wy(0.304), fx - 4, wy(0.324));
  bctx.moveTo(fx + 76, wy(0.345));
  bctx.quadraticCurveTo(fx + 38, wy(0.304), fx + 4, wy(0.324));
  bctx.stroke();

  for (const ayWorld of [0.268, 0.194, 0.122]) {
    const ay = wy(ayWorld);
    softOval(cctx, fx - 20, ay, 18, 22, rgbStr(base, 22, 12, 8, 0.4), rgbStr(base, 0, 0, 0, 0));
    softOval(cctx, fx + 20, ay, 18, 22, rgbStr(base, 22, 12, 8, 0.4), rgbStr(base, 0, 0, 0, 0));
    softOval(bctx, fx - 20, ay, 17, 20, 'rgba(196,196,196,0.58)', 'rgba(128,128,128,0)');
    softOval(bctx, fx + 20, ay, 17, 20, 'rgba(196,196,196,0.58)', 'rgba(128,128,128,0)');
  }

  cctx.strokeStyle = rgbStr(base, -54, -52, -46, 0.56);
  cctx.lineWidth = 7;
  cctx.beginPath();
  cctx.moveTo(bx, wy(0.514));
  cctx.lineTo(bx, wy(0.056));
  cctx.stroke();

  return { colC, bmpC };
}

function buildLimbAndFaceCanvases(base, headYMin, headYMax) {
  const W = 256;
  const H = 256;
  const colC = makeCanvas(W, H);
  const cctx = colC.getContext('2d');
  const rng = createRng(202);

  const g = cctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0.0, rgbStr(base, 12, 6, 2));
  g.addColorStop(0.5, rgbStr(base, 0, 0, 0));
  g.addColorStop(1.0, rgbStr(base, -14, -16, -15));
  cctx.fillStyle = g;
  cctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 320; i++) {
    const px = rng() * W;
    const py = rng() * H;
    const r = 6 + rng() * 16;
    const d = (rng() - 0.5) * 14;
    softOval(cctx, px, py, r, r, rgbStr(base, d, d * 0.72, d * 0.55, 0.085), rgbStr(base, 0, 0, 0, 0));
  }

  const FW = 512;
  const FH = 512;
  const fCol = makeCanvas(FW, FH);
  const fctx = fCol.getContext('2d');
  const fRng = createRng(303);
  const hy = (worldY) => FH * (1.0 - (worldY - headYMin) / Math.max(0.0001, headYMax - headYMin));

  const fg = fctx.createLinearGradient(0, 0, 0, FH);
  fg.addColorStop(0.0, rgbStr(base, 14, 8, 4));
  fg.addColorStop(0.38, rgbStr(base, 6, 3, 1));
  fg.addColorStop(0.8, rgbStr(base, 0, -2, -2));
  fg.addColorStop(1.0, rgbStr(base, -18, -18, -16));
  fctx.fillStyle = fg;
  fctx.fillRect(0, 0, FW, FH);

  for (let i = 0; i < 280; i++) {
    const px = fRng() * FW;
    const py = fRng() * FH;
    const r = 8 + fRng() * 20;
    const d = (fRng() - 0.5) * 10;
    softOval(fctx, px, py, r, r, rgbStr(base, d, d * 0.72, d * 0.55, 0.07), rgbStr(base, 0, 0, 0, 0));
  }

  const wfx = FW * 0.25;
  softOval(fctx, wfx, hy(0.285), 54, 34, rgbStr(base, 22, 13, 8, 0.34), rgbStr(base, 0, 0, 0, 0));
  softOval(fctx, wfx - 30, hy(0.162), 25, 16, rgbStr(base, 16, -18, -20, 0.22), rgbStr(base, 0, 0, 0, 0));
  softOval(fctx, wfx + 30, hy(0.162), 25, 16, rgbStr(base, 16, -18, -20, 0.22), rgbStr(base, 0, 0, 0, 0));
  softOval(fctx, wfx, hy(0.108), 19, 5, rgbStr(base, -22, -36, -36, 0.44), rgbStr(base, 0, 0, 0, 0));
  fctx.strokeStyle = rgbStr(base, -68, -66, -60, 0.62);
  fctx.lineWidth = 3.5;
  fctx.beginPath();
  fctx.moveTo(wfx - 20, hy(0.104));
  fctx.quadraticCurveTo(wfx, hy(0.106), wfx + 20, hy(0.104));
  fctx.stroke();

  return { limbCanvas: colC, faceCanvas: fCol };
}

function buildEyeCanvas() {
  const W = 256;
  const H = 256;
  const c = makeCanvas(W, H);
  const ctx2 = c.getContext('2d');
  ctx2.fillStyle = '#f3eee6';
  ctx2.fillRect(0, 0, W, H);

  const cx = W * 0.5;
  const cy = H * 0.52;
  ctx2.beginPath();
  ctx2.arc(cx, cy, 68, 0, Math.PI * 2);
  ctx2.fillStyle = '#241209';
  ctx2.fill();

  const ig = ctx2.createRadialGradient(cx, cy + 16, 12, cx, cy, 62);
  ig.addColorStop(0.0, '#b5743c');
  ig.addColorStop(0.55, '#6b3b1c');
  ig.addColorStop(1.0, '#2c1509');
  ctx2.beginPath();
  ctx2.arc(cx, cy, 61, 0, Math.PI * 2);
  ctx2.fillStyle = ig;
  ctx2.fill();

  ctx2.beginPath();
  ctx2.arc(cx, cy, 29, 0, Math.PI * 2);
  ctx2.fillStyle = '#0d0705';
  ctx2.fill();

  ctx2.beginPath();
  ctx2.arc(cx - 22, cy - 22, 13, 0, Math.PI * 2);
  ctx2.fillStyle = 'rgba(255,252,244,0.94)';
  ctx2.fill();

  ctx2.fillStyle = '#23120a';
  ctx2.fillRect(0, 0, W, 38);
  return c;
}

function buildShortsCanvases(mode) {
  const W = 512;
  const H = 256;
  const c = makeCanvas(W, H);
  const ctx2 = c.getContext('2d');
  const b = makeCanvas(W, H);
  const bctx = b.getContext('2d');

  const g = ctx2.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0.0, '#7c6c5e');
  g.addColorStop(0.5, '#685a4e');
  g.addColorStop(1.0, '#564a40');
  ctx2.fillStyle = g;
  ctx2.fillRect(0, 0, W, H);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, W, H);

  for (let y = 0; y < H; y += 4) {
    ctx2.fillStyle = y % 8 === 0 ? 'rgba(255,240,224,0.05)' : 'rgba(30,22,16,0.05)';
    ctx2.fillRect(0, y, W, 2);
  }
  if (mode === 'pelvis') {
    ctx2.fillStyle = '#4e4238';
    ctx2.fillRect(0, 0, W, 44);
  } else {
    ctx2.fillStyle = '#4c4036';
    ctx2.fillRect(0, H - 32, W, 32);
  }
  return { colC: c, bmpC: b };
}

// =========================================================================
// PLAYER SYSTEM
// =========================================================================

export function createPlayerSystem(options = {}) {
  const config = structuredClone(options.config ?? defaultConfig);
  const rawCam = config.camera ?? defaultConfig.camera;
  const rawColors = config.colors ?? {};

  config.moveSpeed = clampNum(config.moveSpeed, 6.5, 0, 30);
  config.sprintMultiplier = clampNum(config.sprintMultiplier, 1.55, 1, 3);
  config.blockMoveMultiplier = clampNum(config.blockMoveMultiplier, 0.48, 0.1, 1);
  config.jumpVelocity = clampNum(config.jumpVelocity, 9.2, 0, 30);
  config.gravity = clampNum(config.gravity, 24, 1, 100);
  config.coyoteTime = clampNum(config.coyoteTime, 0.14, 0, 0.6);
  config.bodyRadius = clampNum(config.bodyRadius, 0.55, 0.15, 3);
  config.playBoundary = clampNum(config.playBoundary, 68, 10, 100);
  config.maxStamina = clampNum(config.maxStamina, 100, 10, 1000);
  config.sprintStaminaPerSec = clampNum(config.sprintStaminaPerSec, 22, 0, 200);
  config.staminaRegenPerSec = clampNum(config.staminaRegenPerSec, 20, 0, 200);
  config.blockStaminaRegenMult = clampNum(config.blockStaminaRegenMult, 0.25, 0, 1);
  config.parryWindow = clampNum(config.parryWindow, 0.25, 0.05, 1);
  config.swingDuration = clampNum(config.swingDuration, 0.42, 0.1, 2);
  config.attackCooldown = clampNum(config.attackCooldown, 0.48, 0.1, 3);

  const defaultDist = clampNum(rawCam.defaultDistance, 10.5, 2, 30);
  const minDist = clampNum(rawCam.minDistance, 4.8, 1, defaultDist);
  const maxDist = clampNum(rawCam.maxDistance, 18.0, defaultDist, 50);
  const minPitch = clampNum(rawCam.minPitch, 0.14, -0.2, 1.4);
  const maxPitch = clampNum(rawCam.maxPitch, 1.05, minPitch, 1.5);
  config.camera = {
    defaultDistance: defaultDist,
    minDistance: minDist,
    maxDistance: maxDist,
    defaultPitch: clampNum(rawCam.defaultPitch, 0.34, minPitch, maxPitch),
    minPitch,
    maxPitch,
    sensitivity: clampNum(rawCam.sensitivity, 1.0, 0.1, 4),
  };
  config.colors = { ...defaultConfig.colors, ...rawColors };

  const recipe = options.recipe;
  const helpers = options.helpers ?? {};
  let scene = null;
  let camera = null;
  let events = null;
  let canvas = null;

  // Physics & camera state
  const position = new THREE.Vector3(0, 0, 0);
  let velocityY = 0;
  let isGrounded = true;
  let facingYaw = 0;

  let camYaw = 0;
  let camPitch = config.camera.defaultPitch;
  let camDistance = config.camera.defaultDistance;
  let camTargetDistance = config.camera.defaultDistance;

  // Combat & movement state
  let stamina = config.maxStamina;
  let sprintToggle = false;
  let sprintStaminaDepleted = false;
  let isSprinting = false;
  let isBlocking = false;
  let blockBlend = 0;
  let blockHoldTime = 0;
  let parryPulseTimer = 0;
  let blockImpactTimer = 0;
  let guardBreakTimer = 0;
  let swingAnimTimer = 0;
  let attackCooldownTimer = 0;
  let jumpBufferTimer = 0;
  let coyoteTimer = 0;
  let landingSquash = 0;
  let walkCycle = 0;
  let elapsedTime = 0;

  // Combo & hit/death state (sinkron dengan animasi Karakter_Valoria.js)
  let comboIndex = 0;
  let comboResetTimer = 0;
  let hitAnimTimer = 0;
  let isDead = false;
  let deathTime = 0;
  let animStateTarget = { wristR: [0, 0, 0], wristL: [0, 0, 0], curlR: 0.32, curlL: 0.32 };

  // Blink state
  const blinkRng = createRng(909);
  let blinkWait = 2.6 + blinkRng() * 1.8;
  let blinkElapsed = 0;
  let blinkProgress = -1;

  // Input state
  const keys = new Set();
  const input = { moveX: 0, moveZ: 0, sprint: false, block: false };
  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let dragMoved = 0;

  let touchUi = null;
  const touchState = {
    joyId: null,
    joyStartX: 0,
    joyStartY: 0,
    joyX: 0,
    joyY: 0,
    camId: null,
    camLastX: 0,
    camLastY: 0,
  };

  let rig = null;
  let weaponBridge = null;
  const disposables = [];

  function track(res) {
    if (res) disposables.push(res);
    return res;
  }

  function makeTex(canvasEl, isColor = true, clampEdge = false) {
    const tex = new THREE.CanvasTexture(canvasEl);
    tex.wrapS = clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    tex.wrapT = clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    if (isColor) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return track(tex);
  }

  function makeMat(color, roughness = 0.78, metalness = 0.05, opts = {}) {
    return track(
      new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        flatShading: opts.flatShading !== false,
        side: opts.side ?? THREE.FrontSide,
        emissive: opts.emissive ?? 0x000000,
        emissiveIntensity: opts.emissiveIntensity ?? 0,
        transparent: Boolean(opts.transparent),
        opacity: opts.opacity ?? 1,
        map: opts.map ?? null,
        bumpMap: opts.bumpMap ?? null,
        bumpScale: opts.bumpScale ?? 0,
      })
    );
  }

  function makeMesh(geo, mat, castShadow = true, receiveShadow = true) {
    track(geo);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    return m;
  }

  function addSharedMesh(parent, geo, mat, castShadow = true, receiveShadow = true) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    parent.add(m);
    return m;
  }

  function buildPlayerRig() {
    const root = new THREE.Group();
    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    const c = config.colors;
    const skinRgb = parseRgb(c.skin);
    const torsoCanvases = buildTorsoSkinTextures(skinRgb, -0.105, 0.55);
    const limbFaceCanvases = buildLimbAndFaceCanvases(skinRgb, 0.048, 0.352);
    const eyeCanvas = buildEyeCanvas();
    const shortsPelvisCanvas = buildShortsCanvases('pelvis');
    const shortsLegCanvas = buildShortsCanvases('leg');

    const matTorsoSkin = makeMat(0xffffff, 0.68, 0.03, {
      map: makeTex(torsoCanvases.colC, true, false),
      bumpMap: makeTex(torsoCanvases.bmpC, false, false),
      bumpScale: 0.0048,
    });
    const matLimbSkin = makeMat(0xffffff, 0.7, 0.03, {
      map: makeTex(limbFaceCanvases.limbCanvas, true, false),
    });
    const matFaceSkin = makeMat(0xffffff, 0.68, 0.03, {
      map: makeTex(limbFaceCanvases.faceCanvas, true, false),
    });
    const matEye = makeMat(0xffffff, 0.14, 0.04, {
      flatShading: false,
      map: makeTex(eyeCanvas, true, true),
    });
    const matEyelid = makeMat(shiftColor(c.skin, -0.1, 0.9), 0.74, 0.02);
    const matBrow = makeMat(c.hair ?? '#351b11', 0.86, 0.0);
    const matInnerEar = makeMat(shiftColor(c.skin, -0.22, 0.85), 0.78, 0.01);
    const matShortsPelvis = makeMat(0xffffff, 0.9, 0.02, {
      map: makeTex(shortsPelvisCanvas.colC, true, false),
      bumpMap: makeTex(shortsPelvisCanvas.bmpC, false, false),
      bumpScale: 0.0028,
    });
    const matShortsLeg = makeMat(0xffffff, 0.9, 0.02, {
      map: makeTex(shortsLegCanvas.colC, true, false),
      bumpMap: makeTex(shortsLegCanvas.bmpC, false, false),
      bumpScale: 0.0028,
    });
    const matShortsEdge = makeMat('#453a31', 0.95, 0.0);
    const matBoots = makeMat(c.boots, 0.76, 0.06);
    const matLeatherLight = makeMat(shiftColor(c.boots, 0.12, 1.05), 0.74, 0.04);
    const matCape = makeMat(c.cape, 0.88, 0.0, { side: THREE.DoubleSide });
    const matGold = makeMat(c.shieldGold, 0.3, 0.72);
    const matShieldWood = makeMat(c.shieldWood, 0.86, 0.04);
    const matShieldWoodDark = makeMat(shiftColor(c.shieldWood, -0.09, 1.0), 0.9, 0.04);
    const matSteel = makeMat(c.blade, 0.28, 0.78);
    const matSteelArmor = makeMat(shiftColor(c.blade, -0.12, 0.9), 0.38, 0.68);
    const matSteelDark = makeMat(shiftColor(c.blade, -0.32, 0.8), 0.48, 0.56);

    // 1. TORSO (CH-MP01 muscular loft + shorts/waistband)
    const upper = new THREE.Group();
    upper.position.set(0, 0.89, 0);
    bodyPivot.add(upper);

    const torsoProfile = [
      { y: -0.105, rx: 0.168, rzF: 0.104, rzB: 0.112 },
      { y: -0.075, rx: 0.194, rzF: 0.116, rzB: 0.124 },
      { y: -0.02, rx: 0.196, rzF: 0.118, rzB: 0.124 },
      { y: 0.022, rx: 0.188, rzF: 0.118, rzB: 0.12 },
      { y: 0.048, rx: 0.184, rzF: 0.118, rzB: 0.118 },
      { y: 0.072, rx: 0.182, rzF: 0.118, rzB: 0.118 },
      { y: 0.125, rx: 0.182, rzF: 0.12, rzB: 0.118 },
      { y: 0.185, rx: 0.188, rzF: 0.124, rzB: 0.12 },
      { y: 0.245, rx: 0.198, rzF: 0.128, rzB: 0.126 },
      { y: 0.305, rx: 0.214, rzF: 0.134, rzB: 0.138 },
      { y: 0.365, rx: 0.232, rzF: 0.146, rzB: 0.15 },
      { y: 0.425, rx: 0.242, rzF: 0.152, rzB: 0.154 },
      { y: 0.475, rx: 0.22, rzF: 0.132, rzB: 0.142 },
      { y: 0.515, rx: 0.178, rzF: 0.106, rzB: 0.114 },
      { y: 0.55, rx: 0.102, rzF: 0.088, rzB: 0.092 },
    ];

    const sampleTorso = (pf, cTheta, sTheta, pad = 0) => {
      const ac = Math.abs(cTheta);
      const x = (pf.rx + pad) * cTheta;
      let z = ((sTheta >= 0 ? pf.rzF : pf.rzB) + pad) * sTheta;
      if (sTheta > 0.18 && pf.y >= 0.29 && pf.y <= 0.46) {
        const py = Math.sin(((pf.y - 0.29) / 0.17) * Math.PI);
        const chestPad = Math.max(0, Math.sin(Math.min(1, ac / 0.85) * Math.PI));
        const sternumDip = Math.exp(-Math.pow(ac / 0.14, 2)) * 0.015;
        z += (chestPad * 0.024 - sternumDip) * py * sTheta;
      }
      if (sTheta > 0.42 && pf.y >= 0.08 && pf.y <= 0.3) {
        const abWave = Math.pow(Math.abs(Math.sin(((pf.y - 0.085) / 0.072) * Math.PI)), 0.72);
        if (ac < 0.5) {
          const lineaDip = Math.exp(-Math.pow(ac / 0.09, 2)) * 0.01;
          const rectPeak = Math.sin((Math.min(ac, 0.5) / 0.5) * Math.PI) * 0.013 * abWave;
          z += (rectPeak - lineaDip) * sTheta;
        }
      }
      if (sTheta < -0.18) {
        const spineDip = Math.exp(-Math.pow(ac / 0.16, 2)) * 0.018;
        const backPad =
          pf.y >= 0.26 && pf.y <= 0.47
            ? Math.sin(((pf.y - 0.26) / 0.21) * Math.PI) *
              Math.max(0, Math.sin(Math.min(1, ac / 0.88) * Math.PI)) *
              0.02
            : 0;
        z -= (backPad - spineDip) * Math.abs(sTheta);
      }
      return [x, pf.y, z];
    };

    upper.add(
      makeMesh(
        buildLoftGeo(
          torsoProfile.map((pf) => ({ y: pf.y, sample: (_t, cT, sT) => sampleTorso(pf, cT, sT, 0) })),
          22
        ),
        matTorsoSkin
      )
    );
    upper.add(
      makeMesh(
        buildLoftGeo(
          torsoProfile.slice(0, 5).map((pf, i, arr) => ({
            y: pf.y,
            v: i / Math.max(1, arr.length - 1),
            sample: (_t, cT, sT) => sampleTorso(pf, cT, sT, 0.004),
          })),
          22,
          true,
          false
        ),
        matShortsPelvis
      )
    );
    upper.add(
      makeMesh(
        buildThickBandGeo(
          [
            (_t, cT, sT) => sampleTorso(torsoProfile[3], cT, sT, 0.0062),
            (_t, cT, sT) => sampleTorso(torsoProfile[4], cT, sT, 0.0062),
          ],
          [
            (_t, cT, sT) => sampleTorso(torsoProfile[3], cT, sT, -0.0005),
            (_t, cT, sT) => sampleTorso(torsoProfile[4], cT, sT, -0.0005),
          ],
          22
        ),
        matShortsEdge
      )
    );

    // 2. HEAD + CURVED EYES + AUTO-BLINK EYELIDS + EARS + BROWS
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.55, 0.01);
    upper.add(headGroup);

    headGroup.add(
      makeMesh(
        buildLoftGeo(
          [
            { y: -0.048, sample: (_t, cT, sT) => [0.094 * cT, -0.048, 0.088 * sT - 0.008] },
            { y: 0.016, sample: (_t, cT, sT) => [0.075 * cT, 0.016, 0.075 * sT - 0.006] },
            { y: 0.088, sample: (_t, cT, sT) => [0.068 * cT, 0.088, 0.07 * sT - 0.002] },
          ],
          12
        ),
        matLimbSkin
      )
    );

    const headProfile = [
      { y: 0.048, rx: 0.052, rzF: 0.058, rzB: 0.024, zOff: 0.048, sq: 0.16 },
      { y: 0.074, rx: 0.088, rzF: 0.09, rzB: 0.064, zOff: 0.028, sq: 0.14 },
      { y: 0.11, rx: 0.104, rzF: 0.106, rzB: 0.092, zOff: 0.012, sq: 0.1 },
      { y: 0.152, rx: 0.112, rzF: 0.114, rzB: 0.108, zOff: 0.002, sq: 0.06 },
      { y: 0.194, rx: 0.115, rzF: 0.117, rzB: 0.12, zOff: -0.003, sq: 0.04 },
      { y: 0.232, rx: 0.118, rzF: 0.121, rzB: 0.13, zOff: -0.008, sq: 0.02 },
      { y: 0.27, rx: 0.118, rzF: 0.118, rzB: 0.134, zOff: -0.012, sq: 0.0 },
      { y: 0.302, rx: 0.109, rzF: 0.106, rzB: 0.122, zOff: -0.014, sq: 0.0 },
      { y: 0.326, rx: 0.088, rzF: 0.085, rzB: 0.098, zOff: -0.014, sq: 0.0 },
      { y: 0.342, rx: 0.056, rzF: 0.054, rzB: 0.062, zOff: -0.014, sq: 0.0 },
      { y: 0.352, rx: 0.022, rzF: 0.022, rzB: 0.026, zOff: -0.014, sq: 0.0 },
    ];
    headGroup.add(
      makeMesh(
        buildLoftGeo(
          headProfile.map((hf) => ({
            y: hf.y,
            center: [0, hf.y, hf.zOff],
            sample(th, cT, sT) {
              const sqBoost = 1.0 + hf.sq * Math.pow(Math.abs(Math.sin(th * 2)), 2);
              let z = hf.zOff + (sT >= 0 ? hf.rzF : hf.rzB) * sT * sqBoost;
              if (hf.y >= 0.176 && hf.y <= 0.21 && sT > 0.68) {
                z -= 0.007 * Math.sin(((hf.y - 0.176) / 0.034) * Math.PI) * Math.min(1, (sT - 0.68) / 0.32);
              }
              return [hf.rx * cT * sqBoost, hf.y, z];
            },
          })),
          18
        ),
        matFaceSkin
      )
    );

    headGroup.add(
      makeMesh(
        buildTubeAlongPath(
          [
            [0, 0.208, 0.112],
            [0, 0.184, 0.123],
            [0, 0.16, 0.133],
            [0, 0.146, 0.129],
            [0, 0.142, 0.114],
          ],
          [0.011, 0.012, 0.017, 0.02, 0.014],
          [0.009, 0.011, 0.015, 0.014, 0.01],
          8
        ),
        matFaceSkin,
        false,
        false
      )
    );

    const earGeo = track(buildEarGeo());
    const innerEarGeo = track(new THREE.SphereGeometry(0.011, 8, 6));
    innerEarGeo.scale(0.42, 1.3, 0.85);
    for (const s of [-1, 1]) {
      const ear = addSharedMesh(headGroup, earGeo, matLimbSkin);
      ear.position.set(s * 0.114, 0.174, -0.01);
      ear.rotation.set(0.05, s * 0.26, -s * 0.08);
      const ie = addSharedMesh(headGroup, innerEarGeo, matInnerEar, false, false);
      ie.position.set(s * 0.118, 0.172, -0.006);
    }

    const curvedEyeGeo = track(buildCurvedEyeGeo(0.039, 0.025, 0.0055, 0.002));
    const lidGeo = track(buildCurvedEyelidGeo(0.041, 0.0265, 0.0055, 0.002));
    const eyelidMeshes = [];
    for (const s of [-1, 1]) {
      const eye = addSharedMesh(headGroup, curvedEyeGeo, matEye, false, false);
      eye.position.set(s * 0.04, 0.194, 0.109);
      eye.rotation.set(0.03, s * 0.22, 0);
      const lid = addSharedMesh(headGroup, lidGeo, matEyelid, false, false);
      lid.position.set(s * 0.04, 0.194 + 0.01325 * Math.cos(0.03), 0.1106 + 0.01325 * Math.sin(0.03));
      lid.rotation.set(0.03, s * 0.22, 0);
      lid.scale.y = 0.08;
      eyelidMeshes.push(lid);

      const browGeo = buildTubeAlongPath(
        [
          [s * 0.016, 0.213, 0.116],
          [s * 0.036, 0.22, 0.118],
          [s * 0.056, 0.221, 0.111],
          [s * 0.07, 0.216, 0.099],
        ],
        [0.007, 0.0076, 0.0064, 0.004],
        [0.0055, 0.0058, 0.005, 0.0034],
        6
      );
      headGroup.add(makeMesh(browGeo, matBrow, false, false));
    }

    // 3. CAPE (2-segment swallowtail)
    const capePivot = new THREE.Group();
    capePivot.position.set(0, 0.505, -0.118);
    upper.add(capePivot);

    const capeUpperShape = new THREE.Shape();
    capeUpperShape.moveTo(-0.185, 0);
    capeUpperShape.lineTo(0.185, 0);
    capeUpperShape.lineTo(0.245, -0.4);
    capeUpperShape.lineTo(-0.245, -0.4);
    capeUpperShape.closePath();
    const capeUpperGeo = new THREE.ExtrudeGeometry(capeUpperShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 1,
    });
    capeUpperGeo.translate(0, 0, -0.043);
    capePivot.add(makeMesh(capeUpperGeo, matCape));

    const capeLowerPivot = new THREE.Group();
    capeLowerPivot.position.set(0, -0.405, -0.032);
    capePivot.add(capeLowerPivot);
    const capeLowerShape = new THREE.Shape();
    capeLowerShape.moveTo(-0.245, 0);
    capeLowerShape.lineTo(0.245, 0);
    capeLowerShape.lineTo(0.315, -0.42);
    capeLowerShape.lineTo(0.145, -0.48);
    capeLowerShape.lineTo(0, -0.39);
    capeLowerShape.lineTo(-0.145, -0.48);
    capeLowerShape.lineTo(-0.315, -0.42);
    capeLowerShape.closePath();
    const capeLowerGeo = new THREE.ExtrudeGeometry(capeLowerShape, {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 1,
    });
    capeLowerGeo.translate(0, 0, -0.01);
    capeLowerPivot.add(makeMesh(capeLowerGeo, matCape));

    // 4. LEGS + SHORTS + 5-TOED FEET (CH-MP01)
    function buildLeg(sideSign) {
      const hip = new THREE.Group();
      hip.position.set(sideSign * 0.108, 0.89, 0);

      const thighProfile = [
        { y: -0.415, rx: 0.064, rzF: 0.068, rzB: 0.064, zOff: 0.005, inShift: 0.0 },
        { y: -0.325, rx: 0.074, rzF: 0.078, rzB: 0.074, zOff: 0.005, inShift: 0.0 },
        { y: -0.23, rx: 0.083, rzF: 0.088, rzB: 0.084, zOff: 0.003, inShift: 0.0 },
        { y: -0.155, rx: 0.086, rzF: 0.09, rzB: 0.088, zOff: 0.0, inShift: 0.0 },
        { y: -0.075, rx: 0.084, rzF: 0.088, rzB: 0.086, zOff: 0.0, inShift: 0.004 },
        { y: -0.032, rx: 0.071, rzF: 0.076, rzB: 0.076, zOff: 0.0, inShift: 0.011 },
        { y: 0.012, rx: 0.05, rzF: 0.056, rzB: 0.056, zOff: 0.0, inShift: 0.018 },
      ];
      const sampleThigh = (pf, cT, sT, pad = 0) => [
        pf.inShift * -sideSign + (pf.rx + pad) * cT,
        pf.y,
        ((sT >= 0 ? pf.rzF : pf.rzB) + pad) * sT + pf.zOff,
      ];

      hip.add(
        makeMesh(
          buildLoftGeo(
            thighProfile.map((pf) => ({
              y: pf.y,
              center: [pf.inShift * -sideSign, pf.y, pf.zOff],
              sample: (_t, cT, sT) => sampleThigh(pf, cT, sT, 0),
            })),
            14
          ),
          matLimbSkin
        )
      );
      hip.add(
        makeMesh(
          buildLoftGeo(
            thighProfile.slice(3, 6).map((pf, i, arr) => ({
              y: pf.y,
              v: i / Math.max(1, arr.length - 1),
              sample: (_t, cT, sT) => sampleThigh(pf, cT, sT, 0.004),
            })),
            14,
            false,
            false
          ),
          matShortsLeg
        )
      );
      const hemTop = { y: -0.147, rx: 0.086, rzF: 0.09, rzB: 0.088, zOff: 0.0, inShift: 0.0 };
      hip.add(
        makeMesh(
          buildThickBandGeo(
            [
              (_t, cT, sT) => sampleThigh(thighProfile[3], cT, sT, 0.006),
              (_t, cT, sT) => sampleThigh(hemTop, cT, sT, 0.006),
            ],
            [
              (_t, cT, sT) => sampleThigh(thighProfile[3], cT, sT, -0.0005),
              (_t, cT, sT) => sampleThigh(hemTop, cT, sT, -0.0005),
            ],
            14
          ),
          matShortsEdge
        )
      );

      const knee = new THREE.Group();
      knee.position.set(0, -0.41, 0);
      knee.add(
        makeMesh(
          buildLoftGeo(
            [
              { y: -0.428, sample: (_t, cT, sT) => [0.044 * cT, -0.428, 0.048 * sT] },
              { y: -0.34, sample: (_t, cT, sT) => [0.052 * cT, -0.34, 0.056 * sT] },
              { y: -0.228, sample: (_t, cT, sT) => [0.066 * cT, -0.228, 0.072 * sT - 0.01] },
              {
                y: -0.145,
                sample: (_t, cT, sT) => [
                  0.076 * cT,
                  -0.145,
                  0.074 * sT + (sT < 0 ? -0.022 * Math.pow(Math.abs(sT), 1.3) : 0.006 * sT) - 0.008,
                ],
              },
              { y: -0.065, sample: (_t, cT, sT) => [0.071 * cT, -0.065, 0.071 * sT] },
              { y: 0.008, sample: (_t, cT, sT) => [0.066 * cT, 0.008, 0.068 * sT] },
              { y: 0.042, sample: (_t, cT, sT) => [0.044 * cT, 0.042, 0.044 * sT] },
            ],
            14
          ),
          matLimbSkin
        )
      );

      const footSliceDefs = [
        { z: -0.062, hw: 0.028, yTop: -0.436 },
        { z: -0.036, hw: 0.038, yTop: -0.418 },
        { z: 0.0, hw: 0.04, yTop: -0.414 },
        { z: 0.034, hw: 0.039, yTop: -0.424 },
        { z: 0.072, hw: 0.045, yTop: -0.44 },
        { z: 0.104, hw: 0.047, yTop: -0.453 },
      ];
      knee.add(
        makeMesh(
          buildZLoftGeo(
            footSliceDefs.map((fd) => {
              const yBot = -0.479;
              const yMid = (yBot + fd.yTop) * 0.5;
              const hh = (fd.yTop - yBot) * 0.5;
              return {
                z: fd.z,
                center: [0, yMid, fd.z],
                sample(_th, cT, sT) {
                  let py = yMid + sT * hh;
                  if (sT < -0.25 || py < yBot) py = yBot;
                  return [cT * fd.hw, py, fd.z];
                },
              };
            }),
            12
          ),
          matLimbSkin
        )
      );

      const innerSign = -sideSign;
      const toes = [
        { x: 0.032 * innerSign, len: 0.044, rX: 0.0115, rY: 0.012, bend: -0.001 * innerSign },
        { x: 0.0115 * innerSign, len: 0.042, rX: 0.0088, rY: 0.0102, bend: -0.0008 * innerSign },
        { x: -0.0065 * innerSign, len: 0.037, rX: 0.0082, rY: 0.0094, bend: 0.0002 * innerSign },
        { x: -0.0225 * innerSign, len: 0.031, rX: 0.0076, rY: 0.0086, bend: 0.0008 * innerSign },
        { x: -0.0365 * innerSign, len: 0.024, rX: 0.0068, rY: 0.0076, bend: 0.0012 * innerSign },
      ];
      for (const td of toes) {
        const toe = makeMesh(buildToeLoftGeo(td.len, td.rX, td.rY, td.bend), matLimbSkin);
        toe.position.set(td.x, 0, 0.104);
        knee.add(toe);
      }

      hip.add(knee);
      bodyPivot.add(hip);
      return { hip, knee };
    }

    // 5. ARMS + SCULPTED HANDS + ARTICULATED FINGERS & THUMB (CH-MP01)
    const handRigs = {};
    function buildArm(sideSign, key) {
      const shoulder = new THREE.Group();
      shoulder.position.set(sideSign * 0.265, 0.435, 0);

      shoulder.add(
        makeMesh(
          buildLoftGeo(
            [
              { y: -0.278, sample: (_t, cT, sT) => [0.056 * cT, -0.278, 0.056 * sT] },
              { y: -0.21, sample: (_t, cT, sT) => [0.064 * cT, -0.21, 0.066 * sT + 0.004] },
              {
                y: -0.132,
                sample: (_t, cT, sT) => [
                  0.072 * cT,
                  -0.132,
                  0.072 * sT + (sT > 0 ? 0.015 * Math.pow(sT, 1.4) : -0.009 * Math.pow(Math.abs(sT), 1.4)),
                ],
              },
              { y: -0.055, sample: (_t, cT, sT) => [0.079 * cT - sideSign * 0.004, -0.055, 0.077 * sT] },
              { y: 0.018, sample: (_t, cT, sT) => [0.084 * cT - sideSign * 0.01, 0.018, 0.081 * sT] },
              { y: 0.068, sample: (_t, cT, sT) => [0.062 * cT - sideSign * 0.016, 0.068, 0.06 * sT] },
              { y: 0.088, sample: (_t, cT, sT) => [0.028 * cT - sideSign * 0.018, 0.088, 0.026 * sT] },
            ],
            14
          ),
          matLimbSkin
        )
      );

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.26, 0);
      elbow.add(
        makeMesh(
          buildLoftGeo(
            [
              { y: -0.228, sample: (_t, cT, sT) => [0.031 * cT, -0.228, 0.039 * sT] },
              { y: -0.175, sample: (_t, cT, sT) => [0.041 * cT, -0.175, 0.044 * sT] },
              { y: -0.095, sample: (_t, cT, sT) => [0.056 * cT, -0.095, 0.055 * sT] },
              { y: -0.022, sample: (_t, cT, sT) => [0.056 * cT, -0.022, 0.053 * sT] },
              { y: 0.028, sample: (_t, cT, sT) => [0.047 * cT, 0.028, 0.046 * sT] },
              { y: 0.048, sample: (_t, cT, sT) => [0.034 * cT, 0.048, 0.034 * sT] },
            ],
            14
          ),
          matLimbSkin
        )
      );

      const wrist = new THREE.Group();
      wrist.position.set(0, -0.228, 0);
      elbow.add(wrist);

      const innerX = -sideSign;
      wrist.add(
        makeMesh(
          buildLoftGeo(
            [
              { y: -0.064, center: [0, -0.064, 0.001], sample: (_t, cT, sT) => [cT * 0.017, -0.064, sT * 0.0395 + 0.001] },
              { y: -0.05, center: [0, -0.05, 0.002], sample: (_t, cT, sT) => [cT * 0.02, -0.05, sT * 0.0425 + 0.002] },
              { y: -0.028, center: [0, -0.028, 0.002], sample: (_t, cT, sT) => [cT * 0.024, -0.028, sT * 0.0425 + 0.002] },
              { y: -0.006, center: [0, -0.006, 0.001], sample: (_t, cT, sT) => [cT * 0.028, -0.006, sT * 0.0405 + 0.001] },
              { y: 0.014, center: [0, 0.014, 0], sample: (_t, cT, sT) => [cT * 0.0315, 0.014, sT * 0.0385] },
            ],
            14
          ),
          matLimbSkin
        )
      );

      const fingers = [];
      const fingerSpecs = [
        { z: 0.0285, y: -0.06, r: 0.0088, l1: 0.026, l2: 0.019, l3: 0.014 },
        { z: 0.0095, y: -0.062, r: 0.0092, l1: 0.029, l2: 0.021, l3: 0.015 },
        { z: -0.0095, y: -0.059, r: 0.0086, l1: 0.026, l2: 0.019, l3: 0.014 },
        { z: -0.0265, y: -0.053, r: 0.0074, l1: 0.021, l2: 0.015, l3: 0.011 },
      ];
      for (const fs of fingerSpecs) {
        const fp = new THREE.Group();
        fp.position.set(sideSign * 0.001, fs.y, fs.z);
        const p0 = [0, 0.004, 0];
        const p1 = [p0[0] + innerX * Math.sin(0.14) * fs.l1, p0[1] - Math.cos(0.14) * fs.l1, 0];
        const p2 = [p1[0] + innerX * Math.sin(0.42) * fs.l2, p1[1] - Math.cos(0.42) * fs.l2, 0];
        const p3 = [p2[0] + innerX * Math.sin(0.72) * fs.l3, p2[1] - Math.cos(0.72) * fs.l3, 0];
        fp.add(
          makeMesh(
            buildTubeAlongPath(
              [p0, p1, p2, p3],
              [fs.r * 1.04, fs.r * 0.95, fs.r * 0.84, fs.r * 0.64],
              [fs.r, fs.r * 0.91, fs.r * 0.8, fs.r * 0.6],
              8
            ),
            matLimbSkin
          )
        );
        wrist.add(fp);
        fingers.push(fp);
      }

      const thumb = new THREE.Group();
      thumb.position.set(innerX * 0.01, -0.014, 0.024);
      thumb.add(
        makeMesh(
          buildTubeAlongPath(
            [
              [0, 0, 0],
              [innerX * 0.008, -0.017, 0.014],
              [innerX * 0.014, -0.035, 0.021],
              [innerX * 0.015, -0.052, 0.02],
              [innerX * 0.013, -0.066, 0.015],
            ],
            [0.0155, 0.0132, 0.0112, 0.0096, 0.0072],
            [0.0145, 0.0124, 0.0105, 0.009, 0.0068],
            8
          ),
          matLimbSkin
        )
      );
      wrist.add(thumb);
      handRigs[key] = { wrist, fingers, thumb };

      shoulder.add(elbow);
      upper.add(shoulder);
      return { shoulder, elbow, wrist };
    }

    const leftLeg = buildLeg(1);
    const rightLeg = buildLeg(-1);
    const leftArm = buildArm(1, 'L');
    const rightArm = buildArm(-1, 'R');

    // 6. HEATER SHIELD (left forearm)
    const shieldGroup = new THREE.Group();
    shieldGroup.position.set(0.09, -0.18, 0.025);
    const shieldPlate = new THREE.Group();
    const rimGeo = new THREE.ExtrudeGeometry(createHeaterShieldShape(0.24, 0.28, -0.34), {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 1,
      curveSegments: 6,
    });
    rimGeo.translate(0, 0, -0.016);
    rimGeo.rotateY(Math.PI * 0.5);
    const woodGeo = new THREE.ExtrudeGeometry(createHeaterShieldShape(0.202, 0.238, -0.292), {
      depth: 0.04,
      bevelEnabled: false,
      curveSegments: 6,
    });
    woodGeo.translate(0, 0, -0.02);
    woodGeo.rotateY(Math.PI * 0.5);
    shieldPlate.add(makeMesh(rimGeo, matGold), makeMesh(woodGeo, matShieldWood));
    const plankL = makeMesh(new THREE.BoxGeometry(0.044, 0.44, 0.018), matShieldWoodDark);
    plankL.position.set(0.002, 0.01, 0.075);
    const plankR = makeMesh(new THREE.BoxGeometry(0.044, 0.44, 0.018), matShieldWoodDark);
    plankR.position.set(0.002, 0.01, -0.075);
    const bossCore = makeMesh(new THREE.CylinderGeometry(0.044, 0.056, 0.046, 6), matGold);
    bossCore.rotation.z = -Math.PI * 0.5;
    bossCore.position.set(0.046, 0.02, 0);
    shieldPlate.add(plankL, plankR, bossCore);
    shieldGroup.add(shieldPlate);
    leftArm.elbow.add(shieldGroup);

    // 7. DIAMOND BLADE SWORD (right wrist)
    const weaponMount = new THREE.Group();
    weaponMount.position.set(0, -0.04, 0.02);
    weaponMount.rotation.x = Math.PI * 0.42;
    const hilt = makeMesh(new THREE.CylinderGeometry(0.026, 0.024, 0.21, 7), matBoots);
    hilt.position.y = 0.015;
    const pommel = makeMesh(new THREE.OctahedronGeometry(0.044, 0), matGold);
    pommel.position.y = -0.105;
    const guard = makeMesh(new THREE.BoxGeometry(0.28, 0.045, 0.052), matGold);
    guard.position.y = 0.135;
    const blade = makeMesh(buildDiamondBladeGeometry(0.94, 0.048, 0.018), matSteel);
    blade.position.y = 0.165;
    weaponMount.add(hilt, pommel, guard, blade);
    rightArm.wrist.add(weaponMount);

    // 8. CONTACT SHADOW
    const shadowGeo = track(new THREE.CircleGeometry(0.58, 20));
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      })
    );
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.position.y = 0.03;
    root.add(contactShadow);

    return {
      root,
      bodyPivot,
      upper,
      headGroup,
      capePivot,
      capeLowerPivot,
      leftLeg: leftLeg.hip,
      rightLeg: rightLeg.hip,
      leftKnee: leftLeg.knee,
      rightKnee: rightLeg.knee,
      leftArm: leftArm.shoulder,
      rightArm: rightArm.shoulder,
      leftElbow: leftArm.elbow,
      rightElbow: rightArm.elbow,
      wristL: leftArm.wrist,
      wristR: rightArm.wrist,
      handRigs,
      eyelidMeshes,
      shieldGroup,
      shieldPlate,
      weaponMount,
      contactShadow,
    };
  }

  function triggerJump() {
    if (isDead) return;
    jumpBufferTimer = 0.14;
  }

  function executeJump() {
    velocityY = config.jumpVelocity;
    isGrounded = false;
    coyoteTimer = 0;
    jumpBufferTimer = 0;
  }

  function triggerAttack() {
    if (isDead || attackCooldownTimer > 0 || isBlocking || guardBreakTimer > 0) return;
    comboIndex = comboResetTimer > 0 ? (comboIndex + 1) % 3 : 0;
    comboResetTimer = config.swingDuration * 2.4;
    swingAnimTimer = config.swingDuration;
    attackCooldownTimer = config.attackCooldown;
    if (weaponBridge) {
      weaponBridge.setAnimState('ATTACK');
      weaponBridge.triggerSwing(comboIndex);
    }
    events?.emit('player:attack', {
      position: position.clone(),
      facingYaw,
      combo: comboIndex,
    });
  }

  function triggerHit() {
    if (isDead) return;
    hitAnimTimer = 0.45;
    swingAnimTimer = 0;
  }

  function triggerDeath() {
    isDead = true;
    deathTime = 0;
    swingAnimTimer = 0;
    isBlocking = false;
  }

  function revive() {
    isDead = false;
    deathTime = 0;
    rig?.bodyPivot.position.set(0, 0, 0);
    rig?.bodyPivot.rotation.set(0, 0, 0);
  }

  function syncKeyboardInput() {
    let mx = 0;
    let mz = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) mz -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) mz += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;

    if (Math.hypot(touchState.joyX, touchState.joyY) > 0.05) {
      input.moveX = touchState.joyX;
      input.moveZ = touchState.joyY;
    } else {
      input.moveX = mx;
      input.moveZ = mz;
    }
    input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  }

  function onKeyDown(e) {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) return;
    if (e.code === 'Space') {
      e.preventDefault();
      triggerJump();
    }
    if (e.code === 'KeyF') triggerAttack();
    if (e.code === 'KeyQ') input.block = true;
    keys.add(e.code);
  }

  function onKeyUp(e) {
    keys.delete(e.code);
    if (e.code === 'KeyQ') input.block = false;
  }

  function onMouseDown(e) {
    if (e.target !== canvas) return;
    if (e.button === 2) {
      input.block = true;
      return;
    }
    if (e.button !== 0) return;
    isDragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    dragMoved = 0;
  }

  function onMouseMove(e) {
    if (!isDragging) return;
    const sens = 0.0052 * config.camera.sensitivity;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    dragMoved += Math.abs(dx) + Math.abs(dy);
    camYaw -= dx * sens;
    camPitch = clamp(camPitch + dy * sens, config.camera.minPitch, config.camera.maxPitch);
  }

  function onMouseUp(e) {
    if (e.button === 2) {
      input.block = false;
      return;
    }
    if (!isDragging) return;
    isDragging = false;
    if (dragMoved < 6) triggerAttack();
  }

  function onWheel(e) {
    if (e.target !== canvas) return;
    camTargetDistance = clamp(
      camTargetDistance + e.deltaY * 0.008,
      config.camera.minDistance,
      config.camera.maxDistance
    );
  }

  function onContextMenu(e) {
    if (e.target === canvas) e.preventDefault();
  }

  function buildTouchControls() {
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (!isTouch) return;

    const uiLayer = document.getElementById('ui-layer') || document.body;
    touchUi = document.createElement('div');
    touchUi.style.cssText = 'position:fixed; inset:0; pointer-events:none; z-index:20;';
    touchUi.innerHTML = `
      <div id="v-joy-zone" style="position:fixed; left:18px; bottom:74px; width:104px; height:104px; border-radius:50%; background:rgba(15,23,42,0.45); border:2px solid rgba(148,163,184,0.4); pointer-events:auto; touch-action:none;">
        <div id="v-joy-knob" style="position:absolute; left:30px; top:30px; width:40px; height:40px; border-radius:50%; background:rgba(241,245,249,0.75);"></div>
      </div>
      <div style="position:fixed; right:18px; bottom:74px; display:grid; grid-template-columns:repeat(2, 54px); gap:10px; pointer-events:auto;">
        <button id="v-btn-atk" style="width:54px; height:54px; border-radius:50%; border:none; background:rgba(239,68,68,0.82); color:#fff; font-weight:700; font-size:11px; touch-action:none;">ATK</button>
        <button id="v-btn-jmp" style="width:54px; height:54px; border-radius:50%; border:none; background:rgba(59,130,246,0.82); color:#fff; font-weight:700; font-size:11px; touch-action:none;">JMP</button>
        <button id="v-btn-blk" style="width:54px; height:54px; border-radius:50%; border:none; background:rgba(234,179,8,0.82); color:#111; font-weight:700; font-size:11px; touch-action:none;">BLK</button>
        <button id="v-btn-run" style="width:54px; height:54px; border-radius:50%; border:none; background:rgba(34,197,94,0.82); color:#fff; font-weight:700; font-size:11px; touch-action:none;">RUN</button>
      </div>
    `;
    uiLayer.appendChild(touchUi);

    const joyZone = touchUi.querySelector('#v-joy-zone');
    const joyKnob = touchUi.querySelector('#v-joy-knob');

    joyZone.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        const t = e.changedTouches[0];
        touchState.joyId = t.identifier;
        const rect = joyZone.getBoundingClientRect();
        touchState.joyStartX = rect.left + rect.width * 0.5;
        touchState.joyStartY = rect.top + rect.height * 0.5;
      },
      { passive: false }
    );

    joyZone.addEventListener(
      'touchmove',
      (e) => {
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (t.identifier !== touchState.joyId) continue;
          const maxR = 32;
          let dx = t.clientX - touchState.joyStartX;
          let dy = t.clientY - touchState.joyStartY;
          const len = Math.hypot(dx, dy);
          if (len > maxR) {
            dx = (dx / len) * maxR;
            dy = (dy / len) * maxR;
          }
          joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
          touchState.joyX = dx / maxR;
          touchState.joyY = dy / maxR;
        }
      },
      { passive: false }
    );

    const endJoy = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== touchState.joyId) continue;
        touchState.joyId = null;
        touchState.joyX = 0;
        touchState.joyY = 0;
        joyKnob.style.transform = 'translate(0px, 0px)';
      }
    };
    joyZone.addEventListener('touchend', endJoy);
    joyZone.addEventListener('touchcancel', endJoy);

    touchUi.querySelector('#v-btn-atk').addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        triggerAttack();
      },
      { passive: false }
    );
    touchUi.querySelector('#v-btn-jmp').addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        triggerJump();
      },
      { passive: false }
    );
    const blkBtn = touchUi.querySelector('#v-btn-blk');
    blkBtn.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        input.block = true;
      },
      { passive: false }
    );
    blkBtn.addEventListener('touchend', () => {
      input.block = false;
    });
    blkBtn.addEventListener('touchcancel', () => {
      input.block = false;
    });
    touchUi.querySelector('#v-btn-run').addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        sprintToggle = !sprintToggle;
      },
      { passive: false }
    );

    canvas.addEventListener(
      'touchstart',
      (e) => {
        if (touchState.camId !== null) return;
        const t = e.changedTouches[0];
        touchState.camId = t.identifier;
        touchState.camLastX = t.clientX;
        touchState.camLastY = t.clientY;
      },
      { passive: true }
    );

    canvas.addEventListener(
      'touchmove',
      (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier !== touchState.camId) continue;
          const dx = t.clientX - touchState.camLastX;
          const dy = t.clientY - touchState.camLastY;
          touchState.camLastX = t.clientX;
          touchState.camLastY = t.clientY;
          camYaw -= dx * 0.0068 * config.camera.sensitivity;
          camPitch = clamp(camPitch + dy * 0.0055 * config.camera.sensitivity, config.camera.minPitch, config.camera.maxPitch);
        }
      },
      { passive: true }
    );

    const endCam = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === touchState.camId) touchState.camId = null;
      }
    };
    canvas.addEventListener('touchend', endCam);
    canvas.addEventListener('touchcancel', endCam);
  }

  function updateBlink(dt) {
    if (!rig?.eyelidMeshes?.length) return;
    let targetScale = 0.08;
    if (blinkProgress >= 0) {
      blinkProgress += dt / 0.16;
      if (blinkProgress >= 1.0) {
        blinkProgress = -1;
        blinkElapsed = 0;
        blinkWait = 3.2 + blinkRng() * 2.1;
      } else {
        targetScale = 0.08 + 0.96 * Math.sin(blinkProgress * Math.PI);
      }
    } else {
      blinkElapsed += dt;
      if (blinkElapsed >= blinkWait) blinkProgress = 0;
    }
    for (const lid of rig.eyelidMeshes) lid.scale.y = targetScale;
  }

  function applyHandRigSmoothing(dt) {
    const { handRigs } = rig;
    const tR = animStateTarget.wristR;
    const tL = animStateTarget.wristL;

    if (handRigs.R) {
      const w = handRigs.R.wrist;
      w.rotation.x = lerpDamp(w.rotation.x, tR[0], dt, 16);
      w.rotation.y = lerpDamp(w.rotation.y, tR[1], dt, 16);
      w.rotation.z = lerpDamp(w.rotation.z, tR[2], dt, 16);
      handRigs.R.fingers.forEach((fp, i) => {
        fp.rotation.z = lerpDamp(fp.rotation.z, animStateTarget.curlR * (0.85 + i * 0.08), dt, 18);
      });
      handRigs.R.thumb.rotation.x = lerpDamp(handRigs.R.thumb.rotation.x, animStateTarget.curlR * 0.14, dt, 18);
      handRigs.R.thumb.rotation.z = lerpDamp(handRigs.R.thumb.rotation.z, animStateTarget.curlR * 0.24, dt, 18);
    }

    if (handRigs.L) {
      const w = handRigs.L.wrist;
      w.rotation.x = lerpDamp(w.rotation.x, tL[0], dt, 16);
      w.rotation.y = lerpDamp(w.rotation.y, tL[1], dt, 16);
      w.rotation.z = lerpDamp(w.rotation.z, tL[2], dt, 16);
      handRigs.L.fingers.forEach((fp, i) => {
        fp.rotation.z = lerpDamp(fp.rotation.z, -animStateTarget.curlL * (0.85 + i * 0.08), dt, 18);
      });
      handRigs.L.thumb.rotation.x = lerpDamp(handRigs.L.thumb.rotation.x, animStateTarget.curlL * 0.14, dt, 18);
      handRigs.L.thumb.rotation.z = lerpDamp(handRigs.L.thumb.rotation.z, -animStateTarget.curlL * 0.24, dt, 18);
    }
  }

  function animateRig(dt, moving) {
    const r = rig;
    const b = Math.sin(elapsedTime * 2.1);
    const s = Math.sin(elapsedTime * 1.05);

    if (isDead) {
      deathTime = Math.min(1.95, deathTime + dt);
      const relax = Math.min(1, deathTime / 1.4);
      r.bodyPivot.rotation.x = lerpDamp(r.bodyPivot.rotation.x, -1.52, dt, 5);
      r.bodyPivot.position.y = lerpDamp(r.bodyPivot.position.y, -0.72, dt, 5);
      r.upper.rotation.set(0.14 * relax, 0, -0.25 * relax);
      r.headGroup.rotation.set(0.92 * relax, 0, 0);
      r.leftLeg.rotation.x = lerpDamp(r.leftLeg.rotation.x, -0.16 * relax, dt, 5);
      r.rightLeg.rotation.x = lerpDamp(r.rightLeg.rotation.x, -0.26 * relax, dt, 5);
      r.capePivot.rotation.x = 0.08;
      animStateTarget = { wristR: [0.15 * relax, 0, -0.08], wristL: [0.18 * relax, 0, 0.08], curlR: 0.12, curlL: 0.12 };
      applyHandRigSmoothing(dt);
      return;
    }

    if (hitAnimTimer > 0) {
      const t = 0.45 - hitAnimTimer;
      const rec = Math.min(1, t / 0.07) * Math.exp(-4.2 * t) * 1.35;
      const wob = Math.sin(t * 16) * rec;
      r.bodyPivot.position.set(0, -0.065 * rec, -0.14 * rec);
      r.upper.rotation.set(-0.42 * rec, wob * 0.12, wob * 0.14);
      r.headGroup.rotation.set(-0.4 * rec + wob * 0.15, 0, -wob * 0.1);
      r.rightArm.rotation.set(-0.45 * rec, 0, -0.16 - 0.45 * rec);
      r.leftArm.rotation.set(-0.35 * rec, 0, 0.18 + 0.45 * rec);
      r.rightElbow.rotation.set(-0.38 - 0.3 * rec, 0, 0);
      r.leftElbow.rotation.set(-0.3 - 0.3 * rec, 0, 0);
      animStateTarget = { wristR: [-0.2 * rec, 0, wob * 0.25], wristL: [-0.2 * rec, 0, -wob * 0.25], curlR: 0.85, curlL: 0.85 };
      applyHandRigSmoothing(dt);
      return;
    }

    let upperTargetYaw = 0;

    if (!isGrounded) {
      const air = clamp(velocityY * 0.08, -0.5, 0.6);
      r.leftLeg.rotation.x = lerpDamp(r.leftLeg.rotation.x, 0.16 - air * 0.35, dt, 10);
      r.rightLeg.rotation.x = lerpDamp(r.rightLeg.rotation.x, -0.46 + air * 0.2, dt, 10);
      r.leftKnee.rotation.x = lerpDamp(r.leftKnee.rotation.x, 0.5, dt, 12);
      r.rightKnee.rotation.x = lerpDamp(r.rightKnee.rotation.x, 0.72, dt, 12);
      r.leftArm.rotation.set(-0.9, 0, 0.38);
      r.rightArm.rotation.set(-1.1, 0, -0.38);
      r.leftElbow.rotation.x = -0.42;
      r.rightElbow.rotation.x = -0.42;
      r.bodyPivot.position.y = 0;
      r.bodyPivot.rotation.x = -0.1;
      r.capePivot.rotation.x = 0.65;
      r.capeLowerPivot.rotation.x = 0.25 + Math.sin(elapsedTime * 10) * 0.12;
      animStateTarget = { wristR: [-0.24, 0, -0.08], wristL: [-0.24, 0, 0.08], curlR: 0.75, curlL: 0.75 };
    } else if (moving) {
      const freq = isSprinting ? 10.4 : 6.4;
      const amp = isSprinting ? 0.78 : 0.46;
      walkCycle += dt * freq;
      const sw = Math.sin(walkCycle);

      r.bodyPivot.position.y = isSprinting
        ? -0.012 - 0.056 * Math.cos(2 * walkCycle - 0.5)
        : -0.052 * sw * sw + 0.006 * Math.cos(2 * walkCycle);
      r.bodyPivot.rotation.x = isSprinting ? 0.26 : 0.08;
      upperTargetYaw = sw * (isSprinting ? 0.16 : 0.11);
      r.headGroup.rotation.set(isSprinting ? -0.2 : -0.06, -sw * (isSprinting ? 0.12 : 0.075), 0);

      r.rightLeg.rotation.x = -sw * amp;
      r.leftLeg.rotation.x = sw * amp;
      r.rightKnee.rotation.x = 0.06 + (isSprinting ? 0.96 : 0.56) * Math.pow(0.5 + 0.5 * Math.sin(walkCycle - 1.2), 2);
      r.leftKnee.rotation.x = 0.06 + (isSprinting ? 0.96 : 0.56) * Math.pow(0.5 - 0.5 * Math.sin(walkCycle - 1.2), 2);

      r.rightArm.rotation.set(sw * (isSprinting ? 0.68 : 0.34) - 0.08, -0.06, isSprinting ? -0.18 : -0.14);
      r.leftArm.rotation.set(-sw * (isSprinting ? 0.7 : 0.36) - 0.06, 0.08, isSprinting ? 0.18 : 0.14);
      r.rightElbow.rotation.x = (isSprinting ? -0.88 : -0.34) - Math.max(0, -sw) * 0.2;
      r.leftElbow.rotation.x = (isSprinting ? -0.84 : -0.32) - Math.max(0, sw) * 0.2;

      r.capePivot.rotation.x = (isSprinting ? 0.58 : 0.24) + sw * sw * 0.12;
      r.capeLowerPivot.rotation.x = 0.12 + Math.sin(walkCycle * 2 - 0.7) * 0.14;
      animStateTarget = {
        wristR: [-0.12 * Math.cos(walkCycle), 0, -0.05],
        wristL: [0.12 * Math.cos(walkCycle), 0, 0.05],
        curlR: isSprinting ? 0.72 : 0.46,
        curlL: isSprinting ? 0.72 : 0.46,
      };
    } else {
      r.leftLeg.rotation.x = lerpDamp(r.leftLeg.rotation.x, -0.03, dt, 10);
      r.rightLeg.rotation.x = lerpDamp(r.rightLeg.rotation.x, 0.03, dt, 10);
      r.leftKnee.rotation.x = lerpDamp(r.leftKnee.rotation.x, 0, dt, 10);
      r.rightKnee.rotation.x = lerpDamp(r.rightKnee.rotation.x, 0, dt, 10);
      r.bodyPivot.position.y = b * 0.012;
      r.bodyPivot.rotation.x = lerpDamp(r.bodyPivot.rotation.x, 0.02 + b * 0.014, dt, 10);
      r.headGroup.rotation.set(-0.02 - b * 0.012, -s * 0.048, 0);
      r.rightArm.rotation.set(-0.14 + b * 0.024, -0.08, -0.16);
      r.leftArm.rotation.set(-0.1 - b * 0.02, 0.1, 0.18);
      r.rightElbow.rotation.x = -0.38 + b * 0.018;
      r.leftElbow.rotation.x = -0.3 - b * 0.015;
      r.capePivot.rotation.x = 0.09 + Math.sin(elapsedTime * 2.2) * 0.045;
      r.capeLowerPivot.rotation.x = 0.05 + Math.sin(elapsedTime * 2.2 - 0.8) * 0.065;
      animStateTarget = {
        wristR: [0.06 + b * 0.04, -0.05, -0.04],
        wristL: [0.05 - b * 0.04, 0.05, 0.04],
        curlR: 0.34 + 0.06 * Math.sin(elapsedTime * 1.6),
        curlL: 0.3 + 0.06 * Math.cos(elapsedTime * 1.6),
      };
    }

    if (landingSquash > 0.01) {
      const sq = landingSquash * 0.14;
      r.bodyPivot.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6);
    } else {
      r.bodyPivot.scale.set(1, 1, 1);
    }

    // Block / parry stance (Valoria style)
    const bb = blockBlend;
    if (bb > 0.01) {
      const impactKick = blockImpactTimer > 0 ? Math.sin(blockImpactTimer * 35) * 0.12 : 0;
      r.leftArm.rotation.x = lerpDamp(r.leftArm.rotation.x, -0.92 - impactKick, bb * 0.35 + 0.05, 1);
      r.leftArm.rotation.y = lerpDamp(r.leftArm.rotation.y, -1.16, bb * 0.35 + 0.05, 1);
      r.leftElbow.rotation.x = lerpDamp(r.leftElbow.rotation.x, -0.24, bb * 0.35 + 0.05, 1);
      r.shieldGroup.rotation.y = 0.85 * bb;
      upperTargetYaw = upperTargetYaw * (1 - bb) + 0.24 * bb;
      animStateTarget.curlL = 0.96;
    } else {
      r.leftArm.rotation.y *= 0.82;
      r.shieldGroup.rotation.y *= 0.82;
    }

    // 3-step combo attack swing (Valoria style)
    if (swingAnimTimer > 0) {
      const u = 1 - swingAnimTimer / config.swingDuration;
      const comboArcs = [
        { wind: -2.5, strike: -0.85, twist: 0.34, snap: 0.22 },
        { wind: -1.22, strike: -1.52, twist: 0.46, snap: 0.16 },
        { wind: -3.0, strike: -0.55, twist: 0.62, snap: 0.34 },
      ];
      const arc = comboArcs[comboIndex] || comboArcs[0];
      const tWind = smoothstep01(0.0, 0.32, u);
      const tStrike = smoothstep01(0.32, 0.56, u);
      const tRecover = smoothstep01(0.56, 1.0, u);
      const ax =
        u < 0.32
          ? THREE.MathUtils.lerp(-0.14, arc.wind, tWind)
          : u < 0.56
          ? THREE.MathUtils.lerp(arc.wind, arc.strike, tStrike)
          : THREE.MathUtils.lerp(arc.strike, -0.14, tRecover);
      r.rightArm.rotation.set(ax, -0.12, -0.25);
      r.rightElbow.rotation.x = u < 0.56 ? -1.1 : -0.35;
      upperTargetYaw = (u < 0.56 ? -1 : 1) * arc.twist * Math.sin(u * Math.PI);
      animStateTarget.wristR = [arc.snap * Math.sin(u * Math.PI), 0, -0.06];
      animStateTarget.curlR = 0.92;
    }

    if (guardBreakTimer > 0) r.bodyPivot.rotation.x -= 0.14;
    r.upper.rotation.y = lerpDamp(r.upper.rotation.y, upperTargetYaw, dt, 14);

    updateBlink(dt);
    applyHandRigSmoothing(dt);

    const airH = Math.max(0, position.y);
    r.contactShadow.position.y = -airH + 0.03;
    r.contactShadow.scale.setScalar(clamp(1.0 - airH * 0.14, 0.35, 1.0));
  }

  function updateCamera(dt) {
    camDistance += (camTargetDistance - camDistance) * clamp(dt * 9, 0, 1);
    const cp = Math.cos(camPitch);
    const sp = Math.sin(camPitch);
    camera.position.set(
      position.x + Math.sin(camYaw) * cp * camDistance,
      Math.max(1.2, position.y + 1.55 + sp * camDistance),
      position.z + Math.cos(camYaw) * cp * camDistance
    );
    camera.lookAt(position.x, position.y + 1.35, position.z);
  }

  return {
    name: 'player',
    getRig() {
      return rig;
    },
    getWeaponSocket() {
      return rig?.weaponMount ?? null;
    },
    getPosition() {
      return position.clone();
    },
    setWeaponBridge(bridge) {
      weaponBridge = bridge;
    },
    triggerHit,
    triggerDeath,
    revive,

    init(game) {
      scene = game.scene;
      camera = game.camera;
      events = game.events;
      canvas = game.renderer.domElement;

      rig = buildPlayerRig();
      scene.add(rig.root);
      if (recipe) recipe.apply(rig.root, THREE, config, helpers);
      game.systems.validateAssetRoot(rig.root);

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
      canvas.addEventListener('mousedown', onMouseDown);
      canvas.addEventListener('wheel', onWheel, { passive: true });
      canvas.addEventListener('contextmenu', onContextMenu);

      buildTouchControls();
      updateCamera(0.016);
    },

    update(dt) {
      elapsedTime += dt;
      syncKeyboardInput();

      attackCooldownTimer = Math.max(0, attackCooldownTimer - dt);
      swingAnimTimer = Math.max(0, swingAnimTimer - dt);
      comboResetTimer = Math.max(0, comboResetTimer - dt);
      hitAnimTimer = Math.max(0, hitAnimTimer - dt);
      landingSquash = Math.max(0, landingSquash - dt * 5.2);
      guardBreakTimer = Math.max(0, guardBreakTimer - dt);
      parryPulseTimer = Math.max(0, parryPulseTimer - dt);
      blockImpactTimer = Math.max(0, blockImpactTimer - dt);

      const canBlock = !isDead && guardBreakTimer <= 0 && swingAnimTimer <= 0 && stamina >= 4;
      if (input.block && canBlock) {
        if (!isBlocking) blockHoldTime = 0;
        isBlocking = true;
        blockHoldTime += dt;
        if (sprintToggle) sprintToggle = false;
      } else {
        isBlocking = false;
        blockHoldTime = 0;
      }
      blockBlend += ((isBlocking ? 1 : 0) - blockBlend) * clamp(dt * 16, 0, 1);

      let moveX = isDead ? 0 : input.moveX;
      let moveZ = isDead ? 0 : input.moveZ;
      const inputMag = Math.hypot(moveX, moveZ);
      if (inputMag > 1) {
        moveX /= inputMag;
        moveZ /= inputMag;
      }
      const moving = inputMag > 0.04;

      if (stamina <= 0.5) {
        sprintStaminaDepleted = true;
        if (sprintToggle) sprintToggle = false;
      } else if (stamina >= 20) {
        sprintStaminaDepleted = false;
      }

      const wantsSprint = Boolean(input.sprint || sprintToggle) && !isBlocking && guardBreakTimer <= 0 && !isDead;
      isSprinting = moving && wantsSprint && !sprintStaminaDepleted && stamina > 0.5;
      if (isSprinting) {
        stamina = Math.max(0, stamina - config.sprintStaminaPerSec * dt);
      } else if (guardBreakTimer <= 0) {
        const regen = isBlocking
          ? config.staminaRegenPerSec * config.blockStaminaRegenMult
          : config.staminaRegenPerSec;
        stamina = Math.min(config.maxStamina, stamina + regen * dt);
      }

      let speed = config.moveSpeed * (isSprinting ? config.sprintMultiplier : 1);
      if (isBlocking) speed *= config.blockMoveMultiplier;

      const fwdX = -Math.sin(camYaw);
      const fwdZ = -Math.cos(camYaw);
      const rightX = Math.cos(camYaw);
      const rightZ = -Math.sin(camYaw);
      const worldDX = fwdX * -moveZ + rightX * moveX;
      const worldDZ = fwdZ * -moveZ + rightZ * moveX;

      if (moving) {
        position.x = clamp(position.x + worldDX * speed * dt, -config.playBoundary, config.playBoundary);
        position.z = clamp(position.z + worldDZ * speed * dt, -config.playBoundary, config.playBoundary);
        const targetYaw = Math.atan2(worldDX, worldDZ);
        let diff = targetYaw - facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        facingYaw += diff * clamp(dt * 12.5, 0, 1);
      }

      if (jumpBufferTimer > 0) jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);
      if (isGrounded) coyoteTimer = config.coyoteTime;
      else coyoteTimer = Math.max(0, coyoteTimer - dt);
      if (jumpBufferTimer > 0 && (isGrounded || coyoteTimer > 0)) executeJump();

      if (!isGrounded || position.y > 0.01) {
        velocityY -= config.gravity * dt;
        position.y += velocityY * dt;
        if (position.y <= 0) {
          position.y = 0;
          if (velocityY < -4.2) landingSquash = 1.0;
          velocityY = 0;
          isGrounded = true;
        }
      } else {
        position.y = 0;
        velocityY = 0;
        isGrounded = true;
      }

      animateRig(dt, moving);
      rig.root.position.copy(position);
      rig.root.rotation.y = facingYaw;
      updateCamera(dt);
      rig.root.updateMatrixWorld(true);

      if (weaponBridge) {
        const bridgeAnim = swingAnimTimer > 0
          ? 'ATTACK'
          : isDead
            ? 'IDLE'
            : isSprinting
              ? 'RUN'
              : moving
                ? 'WALK'
                : 'IDLE';
        weaponBridge.setAnimState(bridgeAnim);
        weaponBridge.update(dt);
      }
    },

    dispose() {
      if (weaponBridge) weaponBridge = null;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      if (canvas) {
        canvas.removeEventListener('mousedown', onMouseDown);
        canvas.removeEventListener('wheel', onWheel);
        canvas.removeEventListener('contextmenu', onContextMenu);
      }
      if (touchUi?.parentNode) touchUi.parentNode.removeChild(touchUi);
      if (rig && scene) scene.remove(rig.root);
      for (const d of disposables) d.dispose();
      disposables.length = 0;
      if (helpers.disposeResources) helpers.disposeResources();
      rig = null;
      scene = null;
      camera = null;
      events = null;
      canvas = null;
    },
  };
}