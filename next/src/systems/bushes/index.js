import * as THREE from 'three';
import defaultConfig from './config.json' with { type: 'json' };

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function clampNum(value, fallback, min, max) {
  if (value === null || value === undefined || value === '') return fallback;
  const n = Number(value);
  return THREE.MathUtils.clamp(Number.isFinite(n) ? n : fallback, min, max);
}

function drawLeafShape(ctx, rx, ry, pointed) {
  ctx.beginPath();
  if (pointed) {
    ctx.moveTo(0, -ry);
    ctx.quadraticCurveTo(rx * 1.12, -ry * 0.15, 0, ry);
    ctx.quadraticCurveTo(-rx * 1.12, -ry * 0.15, 0, -ry);
    ctx.closePath();
  } else {
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  }
  ctx.fill();
}

/**
 * Menggunakan alphaMap (hitam = transparan, putih = solid) + vertexColors,
 * jadi pinggiran daun bebas dari black outline/fringing (setara PixelFix).
 */
function createLeafAlphaTexture(variant, textureSize, blurPx, rng) {
  const canvas = document.createElement('canvas');
  canvas.width = textureSize;
  canvas.height = textureSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak tersedia untuk membuat tekstur semak.');

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, textureSize, textureSize);

  const cx = textureSize * 0.5;
  const cy = textureSize * 0.5;
  const maxClusterR = textureSize * 0.34;
  const safeBorder = textureSize * 0.1;
  const pointed = variant.shape === 'berry';
  const leafCount = variant.leafCount ?? 44;

  const canFilter = 'filter' in ctx;
  if (canFilter && blurPx > 0) {
    ctx.filter = `blur(${blurPx}px)`;
  }

  ctx.fillStyle = '#ffffff';

  // Pass 1: isi bagian tengah agar kartu daun solid dan tidak bolong
  const innerCount = Math.floor(leafCount * 0.4);
  for (let i = 0; i < innerCount; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = Math.sqrt(rng()) * maxClusterR * 0.58;
    const x = cx + Math.cos(angle) * dist;
    const y = cy + Math.sin(angle) * dist;
    const rx = textureSize * (0.075 + rng() * 0.045);
    const ry = rx * (1.15 + rng() * 0.35);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rng() * Math.PI * 2);
    drawLeafShape(ctx, rx, ry, false);
    ctx.restore();
  }

  // Pass 2: taburan daun luar agar siluet tepi fluffy dan pecah alami
  for (let i = 0; i < leafCount; i++) {
    const angle = (i / leafCount) * Math.PI * 2 + (rng() - 0.5) * 0.5;
    const dist = (0.35 + rng() * 0.65) * maxClusterR;
    const rawRx = textureSize * (0.052 + rng() * 0.042);
    const rawRy = rawRx * (pointed ? 1.45 + rng() * 0.35 : 1.15 + rng() * 0.4);
    const maxExtent = Math.max(rawRx, rawRy);

    const x = THREE.MathUtils.clamp(
      cx + Math.cos(angle) * dist,
      safeBorder + maxExtent,
      textureSize - safeBorder - maxExtent
    );
    const y = THREE.MathUtils.clamp(
      cy + Math.sin(angle) * dist,
      safeBorder + maxExtent,
      textureSize - safeBorder - maxExtent
    );

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI * 0.5 + (rng() - 0.5) * 1.1);
    drawLeafShape(ctx, rawRx, rawRy, pointed);
    ctx.restore();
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

function createGroundShadowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak tersedia untuk membuat tekstur bayangan.');

  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.36)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.16)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Membangun 1 BufferGeometry cluster berisi banyak plane daun yang diputar
 * merata dengan distribusi Fibonacci + spherized normals + 3-stop vertexColors.
 */
function buildBushClusterGeometry(variant, rng) {
  const basePlane = new THREE.PlaneGeometry(1, 1, 1, 1);
  const srcPos = basePlane.attributes.position;
  const srcUv = basePlane.attributes.uv;
  const srcIndex = basePlane.index;

  const positions = [];
  const uvs = [];
  const indices = [];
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

  function appendCard(cardPos, cardRotation, cardW, cardH, isCore) {
    scale.set(cardW, cardH, 1);
    matrix.compose(cardPos, cardRotation, scale);

    for (let v = 0; v < srcPos.count; v++) {
      tmpVec.fromBufferAttribute(srcPos, v).applyMatrix4(matrix);
      positions.push(tmpVec.x, tmpVec.y, tmpVec.z);
      uvs.push(srcUv.getX(v), srcUv.getY(v));
      coreFlags.push(isCore ? 1 : 0);
    }

    for (let k = 0; k < srcIndex.count; k++) {
      indices.push(srcIndex.getX(k) + vertexOffset);
    }
    vertexOffset += srcPos.count;
  }

  const shellCenterY = 0.48;
  const shellRx = variant.shape === 'wide' ? 0.56 : 0.46;
  const shellRz = variant.shape === 'wide' ? 0.56 : 0.46;
  const shellRy = variant.shape === 'wide' ? 0.36 : 0.42;

  // Inti dalam agar tidak ada celah kosong ketika dilihat dari atas/samping
  const coreCount = 4;
  for (let i = 0; i < coreCount; i++) {
    const angle = (i / coreCount) * Math.PI + (rng() - 0.5) * 0.25;
    pos.set(
      (rng() - 0.5) * 0.14,
      shellCenterY - 0.04 + (rng() - 0.5) * 0.12,
      (rng() - 0.5) * 0.14
    );
    jitterEuler.set((rng() - 0.5) * 0.5, angle, rng() * Math.PI * 2);
    cardQuat.setFromEuler(jitterEuler);
    const coreSize = variant.shape === 'wide' ? 0.78 : 0.68;
    appendCard(pos, cardQuat, coreSize, coreSize * 0.9, true);
  }

  // Lapisan luar: distribusi Fibonacci agar penuh merata dari 360° & atas
  const cardCount = variant.cardCount ?? 22;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < cardCount; i++) {
    const t = (i + 0.5) / cardCount;
    const yNorm = THREE.MathUtils.lerp(0.08, 0.98, t);
    const u = yNorm * 2 - 1;
    const ring = Math.sqrt(Math.max(0, 1 - u * u));
    const theta = goldenAngle * i + (rng() - 0.5) * 0.38;

    const groundSpread = u < 0 ? 1 + -u * 0.22 : 1;
    const radialScale = 0.78 + rng() * 0.22;

    const bx = Math.cos(theta) * ring * shellRx * groundSpread * radialScale;
    const by = shellCenterY + u * shellRy * radialScale;
    const bz = Math.sin(theta) * ring * shellRz * groundSpread * radialScale;
    pos.set(bx, by, bz);

    // Front face kartu selalu diarahkan keluar (menghindari artefact backface)
    outDir.set(bx, by - shellCenterY * 0.72, bz);
    if (outDir.lengthSq() < 1e-6) {
      outDir.set(0, 1, 0);
    } else {
      outDir.normalize();
    }

    baseQuat.setFromUnitVectors(zAxis, outDir);
    jitterEuler.set(
      (rng() - 0.5) * 0.62,
      (rng() - 0.5) * 0.62,
      rng() * Math.PI * 2
    );
    jitterQuat.setFromEuler(jitterEuler);
    cardQuat.copy(baseQuat).multiply(jitterQuat);

    const cardSize = (variant.shape === 'wide' ? 0.66 : 0.6) + rng() * 0.16;
    appendCard(pos, cardQuat, cardSize, cardSize * (0.9 + rng() * 0.2), false);
  }

  basePlane.dispose();

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  merged.setIndex(indices);

  // Pusatkan X/Z di 0, napak ke tanah (sedikit tenggelam -0.05 agar tidak melayang),
  // dan normalisasi ke ukuran unit lebar=1, tinggi=1 agar sesuai angka di config.json.
  merged.computeBoundingBox();
  const box = merged.boundingBox;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scaleXZ = 1 / Math.max(size.x, size.z, 0.001);
  const scaleY = 1 / Math.max(size.y, 0.001);
  merged.translate(-center.x, -box.min.y, -center.z);
  merged.scale(scaleXZ, scaleY, scaleXZ);
  merged.translate(0, -0.05, 0);

  // Spherized normals + baked 3-stop gradient (shadow -> base -> light)
  const posAttr = merged.attributes.position;
  const normals = new Float32Array(posAttr.count * 3);
  const colors = new Float32Array(posAttr.count * 3);

  const shadowCol = new THREE.Color(variant.shadowColor);
  const baseCol = new THREE.Color(variant.baseColor);
  const lightCol = new THREE.Color(variant.lightColor);
  const tempCol = new THREE.Color();
  const normalVec = new THREE.Vector3();

  for (let v = 0; v < posAttr.count; v++) {
    const x = posAttr.getX(v);
    const y = posAttr.getY(v);
    const z = posAttr.getZ(v);

    normalVec.set(x, y - 0.28, z);
    if (normalVec.lengthSq() < 1e-6) {
      normalVec.set(0, 1, 0);
    } else {
      normalVec.normalize();
    }
    // Sedikit miringkan normal ke atas agar puncak menangkap cahaya matahari lebih lembut
    normalVec.y += 0.28;
    normalVec.normalize();

    normals[v * 3] = normalVec.x;
    normals[v * 3 + 1] = normalVec.y;
    normals[v * 3 + 2] = normalVec.z;

    const heightT = THREE.MathUtils.clamp((y + 0.05) / 1.0, 0, 1);
    const radialT = THREE.MathUtils.clamp(
      Math.hypot(x, z, (y - 0.42) * 0.95) / 0.52,
      0,
      1
    );
    const shadeT = THREE.MathUtils.clamp(heightT * 0.72 + radialT * 0.28, 0, 1);

    if (shadeT < 0.45) {
      tempCol.copy(shadowCol).lerp(baseCol, shadeT / 0.45);
    } else {
      tempCol.copy(baseCol).lerp(lightCol, (shadeT - 0.45) / 0.55);
    }
    if (coreFlags[v] === 1) {
      tempCol.lerp(shadowCol, 0.45);
    }

    colors[v * 3] = tempCol.r;
    colors[v * 3 + 1] = tempCol.g;
    colors[v * 3 + 2] = tempCol.b;
  }

  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();

  return merged;
}

/**
 * Membuat buah beri 3D kecil di permukaan luar semak varian "berry".
 */
function buildBerryGeometry(variant, rng) {
  const baseBerry = new THREE.IcosahedronGeometry(0.042, 0);
  const srcPos = baseBerry.attributes.position;
  const srcNorm = baseBerry.attributes.normal;
  const srcIndex = baseBerry.index;

  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];
  let vertexOffset = 0;

  const berryCol = new THREE.Color(variant.berryColor || '#e98ba3');
  const berryHiCol = new THREE.Color(variant.berryHighlightColor || '#ffe0a6');
  const tempCol = new THREE.Color();

  const berryCount = variant.berryCount ?? 16;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const centerY = 0.45;

  for (let i = 0; i < berryCount; i++) {
    const t = (i + 0.5) / berryCount;
    const u = THREE.MathUtils.lerp(-0.22, 0.84, t);
    const ring = Math.sqrt(Math.max(0, 1 - u * u));
    const theta = goldenAngle * i * 2.1 + (rng() - 0.5) * 0.55;
    const dist = 0.41 + rng() * 0.065;

    const bx = Math.cos(theta) * ring * dist;
    const by = centerY + u * dist * 0.92;
    const bz = Math.sin(theta) * ring * dist;
    const bScale = 0.8 + rng() * 0.45;

    for (let v = 0; v < srcPos.count; v++) {
      const lx = srcPos.getX(v);
      const ly = srcPos.getY(v);
      const lz = srcPos.getZ(v);

      positions.push(bx + lx * bScale, by + ly * bScale, bz + lz * bScale);
      normals.push(srcNorm.getX(v), srcNorm.getY(v), srcNorm.getZ(v));

      const hi = THREE.MathUtils.clamp((ly + 0.042) / 0.084, 0, 1);
      tempCol.copy(berryCol).lerp(berryHiCol, hi * 0.28);
      colors.push(tempCol.r, tempCol.g, tempCol.b);
    }

    if (srcIndex) {
      for (let k = 0; k < srcIndex.count; k++) {
        indices.push(srcIndex.getX(k) + vertexOffset);
      }
    } else {
      for (let k = 0; k < srcPos.count; k++) {
        indices.push(vertexOffset + k);
      }
    }
    vertexOffset += srcPos.count;
  }

  baseBerry.dispose();

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  merged.setIndex(indices);
  merged.computeBoundingSphere();

  return merged;
}

export function createBushesSystem(options = {}) {
  const sourceConfig = options.config ?? defaultConfig;
  if (!Array.isArray(sourceConfig.variants) || sourceConfig.variants.length === 0) {
    throw new Error('Config semak harus memiliki setidaknya satu varian.');
  }

  const config = structuredClone(sourceConfig);
  const rawWidth = sourceConfig.width ?? {};
  const rawHeight = sourceConfig.height ?? {};

  config.count = Math.floor(clampNum(config.count, 96, 1, 2000));
  config.textureSize = Math.floor(clampNum(config.textureSize, 256, 64, 1024));
  config.alphaTest = clampNum(config.alphaTest, 0.42, 0.01, 0.99);
  config.leafBlur = clampNum(config.leafBlur, 2.2, 0, 12);
  config.areaRadius = clampNum(config.areaRadius, 54, 1, 70);
  config.avoidCenterRadius = clampNum(config.avoidCenterRadius, 0, 0, config.areaRadius);
  config.defaultDensity = clampNum(config.defaultDensity, 0.75, 0, 1);
  config.showGroundShadow = config.showGroundShadow !== false;
  config.castShadow = config.castShadow === true;
  config.receiveShadow = config.receiveShadow === true;

  const widthMin = clampNum(rawWidth.min, 1.3, 0.1, 6);
  const widthMax = clampNum(rawWidth.max, 2.1, widthMin, 6);
  const heightMin = clampNum(rawHeight.min, 1.1, 0.1, 6);
  const heightMax = clampNum(rawHeight.max, 1.8, heightMin, 6);
  config.width = { min: widthMin, max: widthMax };
  config.height = { min: heightMin, max: heightMax };

  config.variants = config.variants.map((variant) => ({
    ...variant,
    cardCount: Math.floor(clampNum(variant.cardCount, 22, 4, 80)),
    leafCount: Math.floor(clampNum(variant.leafCount, 44, 8, 160)),
    berryCount: Math.floor(clampNum(variant.berryCount, 12, 0, 80)),
    widthScale: clampNum(variant.widthScale, 1, 0.25, 3),
    heightScale: clampNum(variant.heightScale, 1, 0.25, 3),
  }));

  if (
    config.variants.some((variant) => typeof variant.id !== 'string' || !variant.id.trim()) ||
    new Set(config.variants.map((variant) => variant.id)).size !== config.variants.length
  ) {
    throw new Error('Setiap varian semak harus memiliki ID unik yang tidak kosong.');
  }

  const recipe = options.recipe;
  const helpers = options.helpers ?? {};
  let scene = null;
  let camera = null;
  let events = null;
  let bushRoot = null;
  let density = config.defaultDensity;
  let selectedVariant = 'all';
  let buckets = [];
  let shadowGeometry = null;
  let shadowTexture = null;
  let unsubDensity = null;
  let unsubVariant = null;
  let unsubRequestSettings = null;

  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();
  const variantsById = new Map(config.variants.map((variant) => [variant.id, variant]));

  function updateMeshSettings() {
    buckets.forEach(({ id, mesh, berryMesh, shadowMesh, instances }) => {
      const visibleCount = Math.floor(instances.length * density);
      const isVisible = selectedVariant === 'all' || selectedVariant === id;

      mesh.count = visibleCount;
      mesh.visible = isVisible;

      if (berryMesh) {
        berryMesh.count = visibleCount;
        berryMesh.visible = isVisible;
      }

      if (shadowMesh) {
        shadowMesh.count = visibleCount;
        shadowMesh.visible = isVisible;
      }
    });
  }

  async function createInstances() {
    const placementRng = seededRandom(57021);
    const grouped = config.variants.map((variant) => ({
      id: variant.id,
      variant,
      records: [],
    }));

    const minRadius = config.avoidCenterRadius;
    const maxRadius = config.areaRadius;

    for (let i = 0; i < config.count; i++) {
      const angle = placementRng() * Math.PI * 2;
      const radius = Math.sqrt(
        minRadius * minRadius + placementRng() * (maxRadius * maxRadius - minRadius * minRadius)
      );
      const group = grouped[Math.floor(placementRng() * grouped.length)];
      const widthScale = group.variant.widthScale ?? 1;
      const heightScale = group.variant.heightScale ?? 1;

      group.records.push({
        x: Math.cos(angle) * radius,
        z: Math.sin(angle) * radius,
        rotY: placementRng() * Math.PI * 2,
        width: THREE.MathUtils.lerp(config.width.min, config.width.max, placementRng()) * widthScale,
        height: THREE.MathUtils.lerp(config.height.min, config.height.max, placementRng()) * heightScale,
        tint: 0.92 + placementRng() * 0.16,
      });
    }

    if (config.showGroundShadow) {
      shadowGeometry = new THREE.CircleGeometry(0.58, 18);
      shadowGeometry.rotateX(-Math.PI / 2);
      shadowTexture = createGroundShadowTexture();
    }

    for (let variantIndex = 0; variantIndex < grouped.length; variantIndex++) {
      const { id, variant, records } = grouped[variantIndex];
      if (records.length === 0) continue;

      const shapeRng = seededRandom(1337 + variantIndex * 997);
      const alphaMap = createLeafAlphaTexture(variant, config.textureSize, config.leafBlur, shapeRng);
      const geometry = buildBushClusterGeometry(variant, shapeRng);

      const material = new THREE.MeshLambertMaterial({
        color: 0xffffff,
        vertexColors: true,
        alphaMap,
        alphaTest: config.alphaTest,
        side: THREE.DoubleSide,
      });

      const mesh = new THREE.InstancedMesh(geometry, material, records.length);
      mesh.castShadow = config.castShadow;
      mesh.receiveShadow = config.receiveShadow;
      mesh.frustumCulled = true;

      // Agar bayangan (saat castShadow: true) mengikuti siluet daun, bukan kotak persegi
      const depthMaterial = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        alphaMap,
        alphaTest: config.alphaTest,
      });
      mesh.customDepthMaterial = depthMaterial;

      let berryMesh = null;
      if (variant.shape === 'berry' && (variant.berryCount ?? 0) > 0) {
        const berryGeo = buildBerryGeometry(variant, shapeRng);
        const berryMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          vertexColors: true,
          roughness: 0.45,
          metalness: 0.0,
        });
        berryMesh = new THREE.InstancedMesh(berryGeo, berryMat, records.length);
        berryMesh.castShadow = false;
        berryMesh.receiveShadow = config.receiveShadow;
        berryMesh.frustumCulled = true;
      }

      let shadowMesh = null;
      if (config.showGroundShadow) {
        const shadowMat = new THREE.MeshBasicMaterial({
          map: shadowTexture,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        shadowMesh = new THREE.InstancedMesh(shadowGeometry, shadowMat, records.length);
        shadowMesh.castShadow = false;
        shadowMesh.receiveShadow = false;
        shadowMesh.frustumCulled = true;
      }

      records.forEach((record, index) => {
        dummy.position.set(record.x, 0, record.z);
        dummy.rotation.set(0, record.rotY, 0);
        dummy.scale.set(record.width, record.height, record.width);
        dummy.updateMatrix();

        mesh.setMatrixAt(index, dummy.matrix);
        tintColor.setRGB(record.tint, record.tint, record.tint);
        mesh.setColorAt(index, tintColor);

        if (berryMesh) {
          berryMesh.setMatrixAt(index, dummy.matrix);
        }

        if (shadowMesh) {
          dummy.position.set(record.x, 0.015, record.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(record.width, 1, record.width);
          dummy.updateMatrix();
          shadowMesh.setMatrixAt(index, dummy.matrix);
        }
      });

      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      bushRoot.add(mesh);

      if (berryMesh) {
        berryMesh.instanceMatrix.needsUpdate = true;
        berryMesh.computeBoundingSphere();
        bushRoot.add(berryMesh);
      }

      if (shadowMesh) {
        shadowMesh.instanceMatrix.needsUpdate = true;
        shadowMesh.computeBoundingSphere();
        bushRoot.add(shadowMesh);
      }

      buckets.push({
        id,
        mesh,
        berryMesh,
        shadowMesh,
        geometry,
        material,
        alphaMap,
        depthMaterial,
        instances: records,
      });

      if (variantIndex < grouped.length - 1) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    }

    updateMeshSettings();
  }

  return {
    name: 'bushes',

    async init(game) {
      scene = game.scene;
      camera = game.camera;
      events = game.events;
      bushRoot = new THREE.Group();

      await createInstances();
      scene.add(bushRoot);
      if (recipe) recipe.apply(bushRoot, THREE, config, helpers);
      game.systems.validateAssetRoot(bushRoot);

      unsubDensity = events.on('bushes:density', (value) => {
        const nextDensity = Number(value);
        if (!Number.isFinite(nextDensity)) throw new Error('Kepadatan semak harus berupa angka.');
        density = THREE.MathUtils.clamp(nextDensity, 0, 1);
        updateMeshSettings();
      });

      unsubVariant = events.on('bushes:variant', (id) => {
        if (id !== 'all' && !variantsById.has(id)) throw new Error(`Jenis semak "${id}" tidak dikenal.`);
        selectedVariant = id;
        updateMeshSettings();
      });

      unsubRequestSettings = events.on('bushes:requestSettings', () => {
        events.emit('bushes:settings', {
          density,
          variant: selectedVariant,
          variants: config.variants.map(({ id, label }) => ({ id, label })),
        });
      });

      events.emit('bushes:settings', {
        density,
        variant: selectedVariant,
        variants: config.variants.map(({ id, label }) => ({ id, label })),
      });
    },

    // Semak sudah full 3D cluster, jadi tidak perlu rotasi billboard tiap frame
    update() {},

    dispose() {
      if (unsubDensity) unsubDensity();
      if (unsubVariant) unsubVariant();
      if (unsubRequestSettings) unsubRequestSettings();

      if (bushRoot && scene) scene.remove(bushRoot);
      buckets.forEach(({ mesh, berryMesh, shadowMesh, geometry, material, alphaMap, depthMaterial }) => {
        mesh.dispose();
        geometry.dispose();
        material.dispose();
        alphaMap.dispose();
        depthMaterial.dispose();

        if (berryMesh) {
          berryMesh.dispose();
          berryMesh.geometry.dispose();
          berryMesh.material.dispose();
        }

        if (shadowMesh) {
          shadowMesh.dispose();
          shadowMesh.material.dispose();
        }
      });
      buckets = [];

      if (shadowGeometry) shadowGeometry.dispose();
      if (shadowTexture) shadowTexture.dispose();
      shadowGeometry = null;
      shadowTexture = null;
      if (helpers.disposeResources) helpers.disposeResources();

      bushRoot = null;
      scene = null;
      camera = null;
      events = null;
    },
  };
}