/* Menghidupkan map: animasi, pintu, vegetasi padat, dan berenang. */
(() => {
  const R = 0.45;
  let loopId = 0, map = null;

  /** Helper pembuat model, setara dengan yang dipakai HTML export Map Studio. */
  function bangunAlat(resep) {
    const csg = new Function('return (' + resep.csg + ')')()();
    const nameParts = new Function('return (' + resep.nameParts + ')')();
    const driver = new Function('nameParts', 'return (' + resep.driver + ')')(nameParts);
    const cache = new Map();
    const getMat = (hex, o = {}) => {
      const key = hex + JSON.stringify(o);
      if (cache.has(key)) return cache.get(key);
      const m = new THREE.MeshStandardMaterial({
        color: new THREE.Color(hex), roughness: o.rough ?? 0.85, metalness: o.metal ?? 0.05,
        flatShading: !!o.flat, transparent: (o.op ?? 1) < 1, opacity: o.op ?? 1, side: o.double ? THREE.DoubleSide : THREE.FrontSide
      });
      if (o.emissive) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.emInt ?? 0.6; }
      cache.set(key, m);
      return m;
    };
    const addPart = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true) => {
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); mesh.castShadow = cast; mesh.receiveShadow = true;
      p.add(mesh);
      return mesh;
    };
    const createGableRoof = (w, h, d, m) => {
      const s = new THREE.Shape();
      s.moveTo(-w / 2, 0); s.lineTo(0, h); s.lineTo(w / 2, 0); s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
      g.translate(0, 0, -d / 2);
      const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true;
      return mesh;
    };
    /* Sebagian builder memanggil helper ini sebagai nama global studio. */
    const nama = ['THREE', 'getMat', 'addPart', 'createGableRoof', 'ValoriaCSG'];
    const nilai = [THREE, getMat, addPart, createGableRoof, csg];
    return { csg, nameParts, driver, getMat, addPart, createGableRoof, nama, nilai };
  }

  function batchFountainFlowers(group) {
    if (typeof THREE.InstancedMesh !== 'function') return false;

    const palette = new Map([['f28eb2', 190], ['b993e8', 190], ['fff8f2', 180]]);
    const isSphere = (mesh, radius, width, height) => {
      const p = mesh.geometry && mesh.geometry.parameters;
      return mesh.isMesh && mesh.geometry.type === 'SphereGeometry' &&
        p.radius === radius && p.widthSegments === width && p.heightSegments === height;
    };
    const isMaterial = (mesh, color, roughness) => {
      const m = mesh.material;
      return m && m.isMeshStandardMaterial && m.color.getHexString() === color &&
        m.roughness === roughness && !m.transparent && m.opacity === 1;
    };
    const isPetal = (mesh) => isSphere(mesh, 0.042, 8, 6) &&
      [...palette.keys()].some((color) => isMaterial(mesh, color, 0.55) || (color === 'fff8f2' && isMaterial(mesh, color, 0.5)));
    const isCenter = (mesh) => isSphere(mesh, 0.024, 8, 6) && isMaterial(mesh, 'ffd966', 0.45);
    const isLeaf = (mesh) => isSphere(mesh, 0.065, 7, 5) && isMaterial(mesh, '377334', 0.72);
    const safeMesh = (mesh) => {
      if (!mesh.visible || mesh.layers.mask !== group.layers.mask || mesh.renderOrder !== 0 ||
        Object.keys(mesh.userData || {}).length || mesh.isSkinnedMesh || mesh.isInstancedMesh ||
        mesh.morphTargetInfluences || Array.isArray(mesh.material)) return false;
      for (let parent = mesh.parent; parent && parent !== group; parent = parent.parent) {
        if (!parent.visible) return false;
      }
      return true;
    };

    const planters = group.children.filter((node) => node.isGroup && node.children.some((child) => child.isGroup));
    if (planters.length !== 8) return false;

    const petalsByColor = new Map(), centers = [], leaves = [], selected = new Set();
    let centerMaterial = null, leafMaterial = null;
    for (const planter of planters) {
      const flowers = planter.children.filter((child) => child.isGroup);
      const planterLeaves = planter.children.filter(isLeaf);
      if (flowers.length !== 7 || planterLeaves.length !== 8) return false;
      for (const leaf of planterLeaves) {
        if (!safeMesh(leaf) || (leafMaterial && leaf.material !== leafMaterial)) return false;
        leafMaterial = leaf.material;
        leaves.push(leaf);
        selected.add(leaf);
      }
      for (const flower of flowers) {
        if (flower.children.length !== 11) return false;
        const flowerPetals = flower.children.filter(isPetal);
        const flowerCenters = flower.children.filter(isCenter);
        if (flowerPetals.length !== 10 || flowerCenters.length !== 1) return false;
        const material = flowerPetals[0].material;
        const color = material.color.getHexString();
        if (!palette.has(color) || flowerPetals.some((mesh) =>
          !safeMesh(mesh) || mesh.material !== material || !isPetal(mesh))) return false;
        if (!petalsByColor.has(color)) petalsByColor.set(color, { material, meshes: [] });
        const batch = petalsByColor.get(color);
        if (batch.material !== material) return false;
        batch.meshes.push(...flowerPetals);
        flowerPetals.forEach((mesh) => selected.add(mesh));
        const center = flowerCenters[0];
        if (!safeMesh(center) || (centerMaterial && center.material !== centerMaterial)) return false;
        centerMaterial = center.material;
        centers.push(center);
        selected.add(center);
      }
    }

    if (leaves.length !== 64 || centers.length !== 56 ||
      [...palette].some(([color, count]) => !petalsByColor.has(color) || petalsByColor.get(color).meshes.length !== count)) return false;

    let signatureCount = 0, hasUnselectedTarget = false;
    group.traverse((node) => {
      if (node.isMesh && (isPetal(node) || isCenter(node) || isLeaf(node))) {
        signatureCount++;
        if (!selected.has(node)) hasUnselectedTarget = true;
      }
    });
    if (hasUnselectedTarget || signatureCount !== selected.size) return false;

    group.updateMatrixWorld(true);
    const determinant = group.matrixWorld.determinant();
    if (!Number.isFinite(determinant) || Math.abs(determinant) < 1e-12) return false;
    const inverseGroup = group.matrixWorld.clone().invert();
    const matrixFor = (source) => new THREE.Matrix4().multiplyMatrices(inverseGroup, source.matrixWorld);
    const entries = [
      ...[...palette.keys()].map((color) => ({ meshes: petalsByColor.get(color).meshes, material: petalsByColor.get(color).material })),
      { meshes: centers, material: centerMaterial },
      { meshes: leaves, material: leafMaterial }
    ].map((batch) => ({
      ...batch,
      matrices: batch.meshes.map((source) => matrixFor(source))
    }));
    if (entries.some((batch) => batch.matrices.some((matrix) => !matrix.elements.every(Number.isFinite)))) return false;

    const batches = entries.map((batch) => {
      const instanced = new THREE.InstancedMesh(batch.meshes[0].geometry, batch.material, batch.meshes.length);
      batch.matrices.forEach((matrix, index) => instanced.setMatrixAt(index, matrix));
      instanced.instanceMatrix.needsUpdate = true;
      instanced.castShadow = batch.meshes[0].castShadow;
      instanced.receiveShadow = batch.meshes[0].receiveShadow;
      instanced.layers.mask = group.layers.mask;
      instanced.frustumCulled = false;
      return instanced;
    });
    batches.forEach((batch) => group.add(batch));
    selected.forEach((mesh) => mesh.parent.remove(mesh));
    return true;
  }

  function buatObjek(alat, data, ent, cfg) {
    const pabrik = data.kode
      ? new Function('THREE', 'ctx', 'c1', 'c2', alat.nameParts(data.kode))
      : new Function(...alat.nama, 'return (' + data.pabrik + ')')(...alat.nilai);
    const buat = () => {
      const daftar = [];
      const c1 = ent.tint || '#c9beaa';
      /* Alat tangga, sama dengan ctx Studio. Tabrakannya sudah ada di data bake. */
      const skalaY = ent.scale && ent.scale[1] > 0 ? ent.scale[1] : 1, naikMaks = 0.35;
      const stairLevels = (startY, endY, minimum = 1) => {
        const count = Math.max(minimum, Math.ceil((Math.abs(endY - startY) * skalaY - 1e-9) / naikMaks));
        return Array.from({ length: count }, (_, i) => {
          const bottomY = startY + (endY - startY) * i / count;
          const topY = startY + (endY - startY) * (i + 1) / count;
          return { index: i, count, bottomY, topY, rise: Math.abs(topY - bottomY) };
        });
      };
      const refineSegmentCount = (start, end, minimum, heightAt, startY, endY) => {
        let count = Math.max(2, Math.ceil(minimum));
        if (count % 2) count++;
        while (count <= 2048) {
          let previous = startY, maxRise = 0;
          for (let i = 0; i < count; i++) {
            const y = heightAt(start + (i + 0.5) * (end - start) / count);
            maxRise = Math.max(maxRise, Math.abs(y - previous));
            previous = y;
          }
          maxRise = Math.max(maxRise, Math.abs(endY - previous));
          if (maxRise * skalaY <= naikMaks + 1e-9) return count;
          count += 2;
        }
        throw new RangeError('Skala terlalu besar untuk subdivisi tangga yang aman.');
      };
      const ctx = {
        scaleY: skalaY, stairLevels, refineSegmentCount,
        addStairBox: (parent, mat, x, y, z, w, h, d) => { alat.addPart(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z); },
        addCollider: () => { }, getMat: alat.getMat, addPart: alat.addPart, createGableRoof: alat.createGableRoof,
        cutOpening: alat.csg.cutOpening, subtract: alat.csg.subtract, union: alat.csg.union, makeCutter: alat.csg.makeCutterMesh,
        onAnim: (f) => daftar.push(f), tint: c1, c1, meta: ent.meta || {}
      };
      const raw = pabrik(THREE, ctx, c1, '#5a5650');
      const group = raw && raw.group ? raw.group : raw;
      const animate = (raw && raw.animate) || (daftar.length ? (dt, t, st) => daftar.forEach((f) => f(dt, t, st)) : null);
      return { group, animate };
    };
    const hasil = buat();
    let fn = hasil.animate;
    if (fn && cfg && Object.keys(cfg).length) { const d = alat.driver(buat, hasil.group, cfg); if (d.parts.length) fn = d; }
    hasil.group.position.set(...ent.pos); hasil.group.rotation.set(...ent.rot); hasil.group.scale.set(...ent.scale);
    hasil.group.traverse((n) => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
    if (ent.assetId === 'fountain' && !batchFountainFlowers(hasil.group)) {
      console.warn('Batch bunga fountain dilewati: struktur atau jumlah mesh tidak sesuai.');
    }
    return { group: hasil.group, fn };
  }

  const prompt = document.createElement('div');
  prompt.style.cssText = 'position:fixed;left:50%;bottom:140px;transform:translateX(-50%);z-index:50;display:none;background:#000b;color:#fde68a;padding:6px 14px;border-radius:8px;font:13px system-ui';
  document.body.appendChild(prompt);
  let target = null;

  window.addEventListener('keydown', (e) => {
    const g = window.valoriaGame;
    if (e.code !== 'KeyE' || e.repeat || !target || !g || g.state !== 'playing') return;
    if (target.jenis === 'enchant') { if (window.valoriaEnchant) window.valoriaEnchant.buka(target); }
    else target.open = !target.open;
    e.stopImmediatePropagation();
  }, true);

  window.VALORIA_HIDUPKAN = function (d) {
    const B = d.baked || {};
    if (!B.resep) { console.warn('Map belum membawa resep animasi: Kirim ke Game ulang dari Studio.'); return; }
    const g = window.valoriaGame, W = g.world, pl = g.player;
    if (map) map.objek.forEach((o) => W.scene.remove(o));
    map = { objek: [] };
    const alat = bangunAlat(B.resep), status = window.VALORIA_PINTU || {};
    /* [E] hanya untuk objek yang benar-benar bisa dibuka (memakai status "open" atau punya pintu).
       Paksa lewat komentar di kode model: // @interaksi: ya   atau   // @interaksi: tidak */
    function bisaDibuka(kode, adaPintu) {
      const s = String(kode || ''), tanda = /@interaksi\s*:\s*(ya|tidak)/i.exec(s);
      if (tanda) return tanda[1].toLowerCase() === 'ya';
      return adaPintu || /\.open\b|[{,(]\s*open\s*[,}=):]/.test(s);
    }
    const hidup = [], titik = [];
    B.resep.animasi.forEach((data) => {
      const ent = d.entities.find((e) => e.id === data.id);
      if (!ent) return;
      try {
        const o = buatObjek(alat, data, ent, (d.assetAnimCfg || {})[ent.assetId]);
        W.scene.add(o.group); map.objek.push(o.group);
        if (!o.fn) return;
        const st = status[ent.id] || { open: false };
        st.open = !!(ent.animState && ent.animState.open);
        hidup.push({ fn: o.fn, st, group: o.group });
        const pintu = (B.collider || []).filter((c) => c.id === ent.id && c.when === 'closed');
        if (/@interaksi\s*:\s*enchant/i.test(data.kode || data.pabrik)) {
          Object.assign(st, { jenis: 'enchant', pos: ent.pos.slice() });
          titik.push({ st, x: ent.pos[0], y: ent.pos[1] + 1, z: ent.pos[2], jarak: 3.2 }); return;
        }
        if (!bisaDibuka(data.kode || data.pabrik, pintu.length > 0)) return; // tetap beranimasi, tanpa [E]
        if (pintu.length) pintu.forEach((c) => titik.push({ st, x: c.x, y: (c.minY + c.maxY) / 2, z: c.z, jarak: 2.6 }));
        else titik.push({ st, x: ent.pos[0], y: ent.pos[1] + 1, z: ent.pos[2], jarak: 2.5 + Math.max(ent.scale[0], ent.scale[2]) });
      } catch (err) { console.warn('Objek animasi gagal (' + ent.assetId + '):', err.message); }
    });

    /* Vegetasi padat: pemain didorong keluar, dan batang besar menghalangi monster. */
    const kotak = new Map(), SEL = 8;
    (B.pohon || []).forEach((p) => {
      const k = Math.floor(p.x / SEL) + ',' + Math.floor(p.z / SEL);
      if (!kotak.has(k)) kotak.set(k, []);
      kotak.get(k).push(p);
      if (p.r >= 0.35) W.obstacles.push({ x: p.x, z: p.z, r: p.r });
    });
    const dinding = pl.__valoriaOrigResolve || (pl.__valoriaOrigResolve = pl._resolveObstacles.bind(pl));
    pl._resolveObstacles = (x, z) => {
      const hasil = dinding(x, z), cx = Math.floor(hasil.x / SEL), cz = Math.floor(hasil.z / SEL);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        (kotak.get((cx + a) + ',' + (cz + b)) || []).forEach((p) => {
          const min = p.r + R, dx = hasil.x - p.x, dz = hasil.z - p.z, j = Math.hypot(dx, dz);
          if (j < min && j > 0.001) { hasil.x = p.x + dx / j * min; hasil.z = p.z + dz / j * min; }
        });
      }
      return hasil;
    };

    /* Air dan berenang. */
    const air = B.air || { sel: {}, seg: 1 }, dunia = d.world;
    const dasar = dunia.waterEnabled ? dunia.waterLevel : -1e9;
    const permukaan = (x, z) => {
      const gx = (x / dunia.width + 0.5) * air.seg, gz = (z / dunia.depth + 0.5) * air.seg;
      const x0 = Math.floor(gx), z0 = Math.floor(gz), fx = gx - x0, fz = gz - z0;
      let jumlah = 0, bobot = 0;
      for (let dz = 0; dz <= 1; dz++) {
        for (let dx = 0; dx <= 1; dx++) {
          const ix = x0 + dx, iz = z0 + dz;
          if (ix < 0 || iz < 0 || ix >= air.seg || iz >= air.seg) continue;
          const c = air.sel[iz * air.seg + ix];
          if (!Number.isFinite(c)) continue;
          const wx = dx === 0 ? 1 - fx : fx, wz = dz === 0 ? 1 - fz : fz;
          const w = wx * wz;
          jumlah += c * w;
          bobot += w;
        }
      }
      return bobot > 0 ? Math.max(dasar, jumlah / bobot) : -1e9;
    };
    if (dunia.waterEnabled) {
      const laut = new THREE.Mesh(new THREE.PlaneGeometry(dunia.width + 20, dunia.depth + 20),
        new THREE.MeshStandardMaterial({ color: new THREE.Color(dunia.waterColor || '#2b7cb3'), transparent: true, opacity: 0.78 }));
      laut.rotation.x = -Math.PI / 2; laut.position.y = dunia.waterLevel;
      W.scene.add(laut); map.objek.push(laut);
    }
    const renang = new Function('return (' + B.resep.renang + ')')();
    const percik = new Function('return (' + B.resep.percik + ')')();
    const fx = {};
    /* Berenang: dilepas = tenggelam, Space = naik lalu mengambang, WASD mengikuti arah pandangan. */
    const JEDA_APUNG = 2.3; // detik bertahan di permukaan setelah tombol dilepas
    const selam = (p, vy, level, ground, naik, gerak, arah, loncat, dt, sisa) => {
      const safeDt = Math.min(0.05, Math.max(0, dt || 0));
      const dalam = level - p.y, keAtas = Math.max(-2.6, Math.min(2.8, (dalam - 1.3) * 3));
      /* Cadangan apung hanya terisi di permukaan; di dalam air langsung tenggelam. */
      if (dalam > 1.55) sisa = 0;
      else if (naik || gerak) sisa = JEDA_APUNG;
      else sisa = Math.max(0, sisa - safeDt);
      let target = sisa > 0 ? keAtas : -0.45;
      if (naik) target = keAtas;
      else if (gerak) target = dalam < 1.3 ? keAtas : arah;
      if (gerak && !naik && dalam <= 1.3 && arah < 0) target = arah;
      vy += (target - vy) * (1 - Math.exp(-5 * safeDt));
      if (loncat && dalam < 1.5) vy = 6;
      let y = p.y + vy * safeDt, onGround = false;
      if (y <= ground) { y = ground; vy = 0; onGround = true; }
      return { y, velY: vy, onGround, sisa };
    };
    let spasiLalu = false, lompatTouch = false, sisaApung = 0;
    const asliTriggerJump = pl.__valoriaOrigTriggerJump || (pl.__valoriaOrigTriggerJump = (typeof pl.triggerJump === 'function' ? pl.triggerJump.bind(pl) : null));
    if (asliTriggerJump) {
      pl.triggerJump = function () {
        if (pl.inWater) { lompatTouch = true; return; }
        return asliTriggerJump.apply(this, arguments);
      };
    }
    const asliUpdate = pl.__valoriaOrigUpdate || (pl.__valoriaOrigUpdate = pl.update);
    pl.update = function (dt, input) {
      const safeDt = Math.min(0.05, Math.max(0, dt || 0));
      const x0 = pl.position.x, y0 = pl.position.y, z0 = pl.position.z, v0 = pl.velocityY;
      const level0 = permukaan(x0, z0);
      const dalam0 = level0 - y0;
      const inWater0 = pl.inWater ? dalam0 > 0.85 : dalam0 > 1.05;

      /* Saat di air, tahan _animateRig & _updateRigTransform serta blok Space darat sambil tetap meneruskan seluruh argumen (termasuk elapsed). */
      let updateArgs = arguments;
      if (inWater0 && input && input.keys && input.keys.has('Space')) {
        const waterKeys = new Set(input.keys);
        waterKeys.delete('Space');
        const waterInput = Object.assign({}, input, { keys: waterKeys });
        updateArgs = Array.prototype.slice.call(arguments);
        updateArgs[1] = waterInput;
      }
      let pendingAnim = null;
      const prevAnim = pl._animateRig, prevRig = pl._updateRigTransform;
      if (inWater0) {
        pl._animateRig = function () { pendingAnim = Array.prototype.slice.call(arguments); };
        pl._updateRigTransform = function () { };
      }
      try {
        asliUpdate.apply(this, updateArgs);
      } finally {
        if (inWater0) {
          pl._animateRig = prevAnim;
          pl._updateRigTransform = prevRig;
        }
      }

      const level = permukaan(pl.position.x, pl.position.z);
      const dalam = level - y0;
      pl.inWater = inWater0 ? dalam > 0.85 : dalam > 1.05;
      if (pl.inWater) {
        pl.position.x = x0 + (pl.position.x - x0) * 0.55;
        pl.position.z = z0 + (pl.position.z - z0) * 0.55;
        const lompatKey = !!(input && input.keys && input.keys.has('Space'));
        const lompat = lompatKey || lompatTouch;
        const maju = input ? -(Number(input.moveZ) || 0) : 0;
        const gerakAir = !!input && Math.hypot(Number(input.moveX) || 0, maju) > 0.04;
        /* Kamera agak menunduk dianggap lurus, supaya tidak tercelup tanpa sengaja. */
        const lihat = pl.camPitch - 0.36, miring = Math.sign(lihat) * Math.max(0, Math.abs(lihat) - 0.2);
        const arah = -Math.sin(miring) * maju * (pl.isSprinting ? 5.5 : 3.8);
        /* Space ditekan baru sambil bergerak di permukaan = loncat keluar air. */
        const loncat = lompat && !spasiLalu && gerakAir;
        const v = selam({ x: pl.position.x, y: y0, z: pl.position.z }, v0, level, window.VALORIA_MAP.height(pl.position.x, pl.position.z), lompat, gerakAir, arah, loncat, safeDt, sisaApung);
        sisaApung = v.sisa;
        pl.underwater = pl.underwater ? (level - v.y > 1.45) : (level - v.y > 1.7);
        pl.sinking = !gerakAir && !lompat && sisaApung <= 0 && !v.onGround && (level - v.y > 1.38);
        spasiLalu = lompatKey;
        lompatTouch = false;
        pl.position.y = v.y;
        pl.velocityY = v.velY;
        pl.isGrounded = v.onGround;
        pl._updateRigTransform();
        if (typeof pl._updateCamera === 'function') pl._updateCamera(safeDt);
        if (pendingAnim) pl._animateRig.apply(pl, pendingAnim);
      } else {
        pl.underwater = false;
        pl.sinking = false;
        sisaApung = 0;
        spasiLalu = false;
        lompatTouch = false;
        if (pl.camPitch < 0.14) {
          pl.camPitch = Math.min(0.14, pl.camPitch + Math.max(0.008, (0.14 - pl.camPitch) * (1 - Math.exp(-8 * safeDt))));
        }
        if (inWater0) {
          pl._updateRigTransform();
          if (typeof pl._updateCamera === 'function') pl._updateCamera(safeDt);
          if (pendingAnim) pl._animateRig.apply(pl, pendingAnim);
        }
      }
      const gerak = Math.hypot(pl.position.x - x0, pl.position.z - z0) > 0.005;
      percik(fx, W.scene, pl.position, level, pl.velocityY, gerak, safeDt);
    };

    cancelAnimationFrame(loopId);
    let lalu = performance.now(), waktu = 0;
    const putar = (now) => {
      loopId = requestAnimationFrame(putar);
      const dt = Math.min(0.05, Math.max(0, (now - lalu) / 1000));
      lalu = now;
      if (g.state !== 'playing') { prompt.style.display = 'none'; return; }
      waktu += dt;
      const p = pl.position, hadapX = Math.sin(pl.facingYaw || 0), hadapZ = Math.cos(pl.facingYaw || 0);
      hidup.forEach((h) => {
        if (Math.hypot(h.group.position.x - p.x, h.group.position.z - p.z) > 90) return;
        try { h.fn(dt, waktu, h.st); } catch (err) { if (!h.gagal) { h.gagal = true; console.warn('Animasi gagal:', err.message); } }
      });
      target = null;
      let terbaik = -Infinity;
      titik.forEach((t) => {
        const dx = t.x - p.x, dz = t.z - p.z, j = Math.hypot(dx, dz);
        if (j > t.jarak || Math.abs(t.y - (p.y + 1)) > 2.5) return;
        const arah = j < 0.3 ? 1 : (dx * hadapX + dz * hadapZ) / j;
        const nilai = arah * 2 - j / t.jarak;
        if (arah > 0.3 && nilai > terbaik) { terbaik = nilai; target = t.st; }
      });
      prompt.style.display = target ? 'block' : 'none';
      if (target) prompt.textContent = target && target.jenis === 'enchant' ? '[E] Enchant' : '[E] ' + (target.open ? 'Tutup' : 'Buka');
    };
    loopId = requestAnimationFrame(putar);
  };
})();
