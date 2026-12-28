function angin(d) {
    const B = d.baked || {}, g = window.valoriaGame;
    cancelAnimationFrame(loopAngin);
    if (!B.angin) return;
    const vegU = { uTime: { value: 0 }, uPlayer: { value: new THREE.Vector3(1e6, 0, 1e6) }, uTouch: { value: new THREE.Vector2(0.6, 1.7) } };
    const set = d.world.vegSettings || {};
    vegU.uTouch.value.set(set.touchR || 0.6, set.touchH || 1.7);
    const buat = new Function('THREE', 'vegU', 'return (' + B.angin + ')')(THREE, vegU);
    window.VALORIA_HIASAN.forEach((o) => o.traverse((m) => {
      const lama = m.material, s = lama && lama.userData && lama.userData.sway;
      if (s) m.material = buat(lama.color, s, lama.map);
    }));
    const mulai = performance.now();
    const putar = (now) => {
      loopAngin = requestAnimationFrame(putar);
      vegU.uTime.value = (now - mulai) / 1000;
      vegU.uPlayer.value.copy(g.player.position);
    };
    loopAngin = requestAnimationFrame(putar);
  }

  function simpan(d) {
    return new Promise((ok, gagal) => {
      const buka = indexedDB.open('valoria_kirim', 1);
      buka.onupgradeneeded = () => buka.result.createObjectStore('map');
      buka.onerror = () => gagal(buka.error);
      buka.onsuccess = () => {
        const db = buka.result, tx = db.transaction('map', 'readwrite'), st = tx.objectStore('map');
        const req = d === undefined ? st.get('aktif') : d === null ? st.delete('aktif') : st.put(d, 'aktif');
        tx.oncomplete = () => { db.close(); ok(req.result); };
        tx.onerror = () => gagal(tx.error);
      };
    });
  }

  const KUNCI_DAFTAR_MAP = 'daftar';
  const awalanMapTersimpan = 'tersimpan:';
  const bukaDatabaseMap = () => new Promise((resolve, reject) => {
    const buka = indexedDB.open('valoria_kirim', 1);
    buka.onupgradeneeded = () => {
      if (!buka.result.objectStoreNames.contains('map')) buka.result.createObjectStore('map');
    };
    buka.onerror = () => reject(buka.error);
    buka.onsuccess = () => resolve(buka.result);
  });
  const bacaDatabaseMap = (kunci) => bukaDatabaseMap().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction('map', 'readonly'), req = tx.objectStore('map').get(kunci);
    let hasil;
    req.onsuccess = () => { hasil = req.result; };
    tx.oncomplete = () => { db.close(); resolve(hasil); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  }));
  const bacaDaftarMap = async () => {
    const daftar = await bacaDatabaseMap(KUNCI_DAFTAR_MAP);
    return Array.isArray(daftar) ? daftar : [];
  };
  const tulisDaftarMap = (daftar) => bukaDatabaseMap().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction('map', 'readwrite');
    tx.objectStore('map').put(daftar, KUNCI_DAFTAR_MAP);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  }));
  function idMap(d) {
    const signature = JSON.stringify({
      format: d.format, world: d.world,
      terrain: [d.terrain && d.terrain.seg, d.terrain && d.terrain.heights, d.terrain && d.terrain.colors, d.terrain && d.terrain.holes],
      entities: (Array.isArray(d.entities) ? d.entities : []).map((e) => [e.id, e.assetId, e.pos, e.rot, e.scale, e.hidden, e.meta]),
      water: d.waterTris, collider: d.baked && d.baked.collider,
      animasi: d.baked && d.baked.resep && d.baked.resep.animasi
    });
    let hash = 2166136261;
    for (let i = 0; i < signature.length; i++) hash = Math.imul(hash ^ signature.charCodeAt(i), 16777619);
    return 'map-' + (hash >>> 0).toString(16);
  }
  function validasiMapLengkap(d) {
    if (!d || d.format !== 'valoria_map_studio_v3' || !d.world || !d.terrain || !Array.isArray(d.entities)) {
      throw new Error('Format map tidak valid. Impor file JSON proyek Valoria Map Studio.');
    }
    const n = d.terrain.seg;
    if (!Number.isInteger(n) || n < 1 || !Array.isArray(d.terrain.heights) || d.terrain.heights.length !== (n + 1) ** 2 ||
        !Number.isFinite(d.world.width) || d.world.width <= 0 || !Number.isFinite(d.world.depth) || d.world.depth <= 0) {
      throw new Error('Map tidak lengkap: data world atau terrain tidak valid.');
    }
    const b = d.baked;
    if (!b || !Array.isArray(b.collider) || typeof b.fisika !== 'string' || !b.resep ||
        typeof b.angin !== 'string' || typeof b.resep.csg !== 'string' ||
        typeof b.resep.nameParts !== 'string' || typeof b.resep.driver !== 'string' ||
        typeof b.resep.renang !== 'string' || typeof b.resep.percik !== 'string' ||
        !Array.isArray(b.resep.animasi) || !Array.isArray(b.pohon) || !b.objek ||
        !b.air || !Number.isInteger(b.air.seg) || b.air.seg < 1 || !b.air.sel ||
        typeof b.tanah !== 'string' || !b.tanah.startsWith('data:image/')) {
      throw new Error('File JSON belum memiliki data baked. Ekspor proyek biasa dari Studio tidak dapat diimpor sebagai map siap game. Gunakan “Kirim ke Game” untuk mengirim langsung, atau impor file yang sudah menyertakan baked.');
    }
    return d;
  }
  async function simpanMapKeDaftar(d, nama) {
    const id = idMap(d), db = await bukaDatabaseMap();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('map', 'readwrite'), st = tx.objectStore('map');
      const req = st.get(KUNCI_DAFTAR_MAP);
      req.onsuccess = () => {
        const daftar = Array.isArray(req.result) ? req.result : [];
        const ada = daftar.find((m) => m.id === id);
        if (ada) ada.name = nama || d.world.name || ada.name;
        else daftar.push({ id, name: nama || d.world.name || 'Map Valoria' });
        st.put(d, awalanMapTersimpan + id);
        st.put(daftar, KUNCI_DAFTAR_MAP);
      };
      tx.oncomplete = () => { db.close(); resolve(id); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }
  async function hapusMapDariDaftar(id) {
    const db = await bukaDatabaseMap();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('map', 'readwrite'), st = tx.objectStore('map');
      const req = st.get(KUNCI_DAFTAR_MAP);
      req.onsuccess = () => {
        const daftar = (Array.isArray(req.result) ? req.result : []).filter((m) => m.id !== id);
        st.delete(awalanMapTersimpan + id);
        st.put(daftar, KUNCI_DAFTAR_MAP);
      };
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }
  const setelanMap = () => ({
    list: document.getElementById('settings-map-library'),
    importButton: document.getElementById('settings-map-import'),
    file: document.getElementById('settings-map-file'),
    defaultButton: document.getElementById('settings-map-default')
  });
  async function gambarDaftarMap() {
    const ui = setelanMap();
    if (!ui.list) return;
    ui.list.textContent = 'Memuat daftar map...';
    try {
      const daftar = await bacaDaftarMap(), aktif = await simpan(), aktifId = aktif ? idMap(aktif) : null;
      ui.list.textContent = '';
      if (!daftar.length) {
        ui.list.textContent = 'Belum ada map tersimpan. Map aktif dari Studio akan ditambahkan setelah diterima game.';
        return;
      }
      for (let i = 0; i < daftar.length; i++) {
        const item = daftar[i], row = document.createElement('div');
        row.className = 'map-library-item' + (item.id === aktifId ? ' active' : '');
        const name = document.createElement('span');
        name.className = 'map-library-name';
        name.textContent = item.name + (item.id === aktifId ? ' (aktif)' : '');
        const actions = document.createElement('div');
        actions.className = 'map-library-actions';
        const tombol = (label, aksi, disabled) => {
          const b = document.createElement('button');
          b.type = 'button'; b.textContent = label; b.disabled = !!disabled;
          b.addEventListener('click', aksi);
          actions.appendChild(b);
        };
        tombol('Pakai', async () => {
          try {
            const d = await bacaDatabaseMap(awalanMapTersimpan + item.id);
            validasiMapLengkap(d);
            await simpan(d);
            location.reload();
          } catch (e) { alert('Gagal memakai map: ' + e.message); }
        }, item.id === aktifId);
        tombol('↑', async () => {
          try {
            const urutan = await bacaDaftarMap();
            [urutan[i - 1], urutan[i]] = [urutan[i], urutan[i - 1]];
            await tulisDaftarMap(urutan);
            await gambarDaftarMap();
          } catch (e) { alert('Gagal mengubah urutan map: ' + e.message); }
        }, i === 0);
        tombol('↓', async () => {
          try {
            const urutan = await bacaDaftarMap();
            [urutan[i], urutan[i + 1]] = [urutan[i + 1], urutan[i]];
            await tulisDaftarMap(urutan);
            await gambarDaftarMap();
          } catch (e) { alert('Gagal mengubah urutan map: ' + e.message); }
        }, i === daftar.length - 1);
        tombol('Hapus', async () => {
          if (!confirm('Hapus map "' + item.name + '" dari daftar tersimpan?')) return;
          try {
            await hapusMapDariDaftar(item.id);
            if (item.id === aktifId) {
              await simpan(null);
              location.reload();
              return;
            }
            await gambarDaftarMap();
          } catch (e) { alert('Gagal menghapus map: ' + e.message); }
        });
        row.append(name, actions);
        ui.list.appendChild(row);
      }
    } catch (e) {
      console.error('[Valoria Map] Gagal menampilkan daftar map:', e);
      ui.list.textContent = 'Daftar map gagal dimuat: ' + e.message;
    }
  }
  async function sinkronkanMapAktif() {
    try {
      const aktif = await simpan();
      if (aktif) await simpanMapKeDaftar(aktif);
      await gambarDaftarMap();
    } catch (e) {
      console.error('[Valoria Map] Gagal menyimpan map aktif ke daftar:', e);
    }
  }
  function pasangPengelolaMap() {
    const ui = setelanMap();
    if (!ui.list || !ui.importButton || !ui.file || !ui.defaultButton) return;
    ui.importButton.addEventListener('click', () => ui.file.click());
    ui.file.addEventListener('change', async () => {
      const file = ui.file.files && ui.file.files[0];
      if (!file) return;
      try {
        const d = validasiMapLengkap(JSON.parse(await file.text()));
        await simpanMapKeDaftar(d, d.world.name || file.name.replace(/\.json$/i, ''));
        await simpan(d);
        location.reload();
      } catch (e) {
        alert('Gagal mengimpor map: ' + e.message);
      } finally { ui.file.value = ''; }
    });
    ui.defaultButton.addEventListener('click', async () => {
      if (!confirm('Kembali ke map bawaan? Map tersimpan tidak akan dihapus.')) return;
      try { await simpan(null); location.reload(); }
      catch (e) { alert('Gagal kembali ke map bawaan: ' + e.message); }
    });
    gambarDaftarMap();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pasangPengelolaMap, { once: true });
  else pasangPengelolaMap();
  window.addEventListener('focus', sinkronkanMapAktif);

  // Auto-Merge Geometry per Material khusus untuk objek statis Studio di VALORIA_HIASAN.
  function gabungMeshStatisPerMaterial(root) {
    if (!root) return 0;
    root.updateMatrixWorld(true);
    const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const skipAnim = /blade|wheel|pinion|crown|rotor|fan|sail|water|drop|splash|ripple|stream|foam|sway|smoke|fire|glow|flag|hero|player|enemy|npc/i;

    const punyaAncAnim = (obj) => {
      let cur = obj;
      while (cur && cur !== root) {
        if (cur.name && skipAnim.test(cur.name)) return true;
        if (cur.userData && (cur.userData.animatedGlow || cur.userData.bobbingMarker || cur.userData.sway)) return true;
        cur = cur.parent;
      }
      return false;
    };

    const kunciMaterial = (m) => {
      if (!m) return 'none';
      const col = m.color ? m.color.getHexString() : 'ffffff';
      const emi = m.emissive ? m.emissive.getHexString() : '000000';
      const mapId = m.map ? m.map.uuid : 'nomap';
      const tr = m.transparent ? 1 : 0;
      const op = Number.isFinite(m.opacity) ? m.opacity.toFixed(2) : '1.00';
      const side = m.side !== undefined ? m.side : 0;
      const rough = Number.isFinite(m.roughness) ? m.roughness.toFixed(2) : '0.8';
      const metal = Number.isFinite(m.metalness) ? m.metalness.toFixed(2) : '0.0';
      return `${m.type}|${col}|${emi}|${mapId}|${tr}|${op}|${side}|${rough}|${metal}`;
    };

    const buckets = new Map();
    const kandidat = [];
    root.traverse((obj) => {
      if (!obj.isMesh || obj.isInstancedMesh || !obj.visible) return;
      if (Array.isArray(obj.material)) return;
      if (!obj.geometry || !obj.geometry.attributes || !obj.geometry.attributes.position) return;
      if (obj.material && obj.material.userData && obj.material.userData.sway) return;
      if (punyaAncAnim(obj)) return;
      kandidat.push(obj);
    });

    if (kandidat.length < 8) return 0;

    for (let i = 0; i < kandidat.length; i++) {
      const m = kandidat[i];
      const key = kunciMaterial(m.material);
      if (!buckets.has(key)) buckets.set(key, { mat: m.material, meshes: [] });
      buckets.get(key).meshes.push(m);
    }

    const mergedGroup = new THREE.Group();
    mergedGroup.name = 'ValoriaMergedStaticStudio';
    const tmpMat4 = new THREE.Matrix4();
    let digabung = 0;

    buckets.forEach(({ mat, meshes }) => {
      if (meshes.length < 2) return;
      const geoms = [];
      let totalVerts = 0;
      let hasUv = false;

      for (let i = 0; i < meshes.length; i++) {
        const mesh = meshes[i];
        const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
        if (!g.attributes.normal) g.computeVertexNormals();
        if (g.attributes.uv) hasUv = true;
        tmpMat4.multiplyMatrices(invRoot, mesh.matrixWorld);
        g.applyMatrix4(tmpMat4);
        geoms.push(g);
        totalVerts += g.attributes.position.count;
      }

      const positions = new Float32Array(totalVerts * 3);
      const normals = new Float32Array(totalVerts * 3);
      const uvs = hasUv ? new Float32Array(totalVerts * 2) : null;
      let off3 = 0, off2 = 0;

      for (let i = 0; i < geoms.length; i++) {
        const g = geoms[i];
        const cnt = g.attributes.position.count;
        positions.set(g.attributes.position.array, off3);
        normals.set(g.attributes.normal.array, off3);
        if (uvs && g.attributes.uv) {
          uvs.set(g.attributes.uv.array, off2);
        }
        off3 += cnt * 3;
        off2 += cnt * 2;
        g.dispose();
      }

      const mergedGeo = new THREE.BufferGeometry();
      mergedGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      mergedGeo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
      if (uvs) mergedGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      mergedGeo.computeBoundingSphere();

      const mergedMesh = new THREE.Mesh(mergedGeo, mat);
      mergedMesh.castShadow = !mat.transparent;
      mergedMesh.receiveShadow = true;
      mergedGroup.add(mergedMesh);

      for (let i = 0; i < meshes.length; i++) {
        meshes[i].visible = false;
        meshes[i].userData.mergedStatic = true;
        if (meshes[i].parent) meshes[i].parent.remove(meshes[i]);
      }
      digabung += meshes.length;
    });

    if (mergedGroup.children.length > 0) {
      root.add(mergedGroup);
      console.log(`[Valoria Auto-Merge] Berhasil menggabungkan ${digabung} mesh statis menjadi ${mergedGroup.children.length} draw call!`);
    }
    return digabung;
  }

  function hias(d) {
    const g = window.valoriaGame, W = g.world, B = d.baked;
    if (window.VALORIA_HIASAN) window.VALORIA_HIASAN.forEach((o) => W.scene.remove(o));
    window.VALORIA_HIASAN = [];
    if (!B) return Promise.resolve();
    [B.objek, B.tanaman].forEach((json, idx) => {
      if (!json) return;
      const o = new THREE.ObjectLoader().parse(json, (hasil) => hasil.traverse((n) => {
        [].concat(n.material || []).forEach((m) => { if (m.map) m.map.needsUpdate = true; m.needsUpdate = true; });
      }));
      if (idx === 0) {
        try { gabungMeshStatisPerMaterial(o); }
        catch (err) { console.warn('[Valoria Auto-Merge] Gagal merge objek statis:', err); }
      }
      W.scene.add(o);
      window.VALORIA_HIASAN.push(o);
    });

    // Sembunyikan kapsul NPC placeholder jika map di IndexedDB dibake sebelum patch Studio diterapkan.
    const npcEnts = (d.entities || []).filter((e) => !e.hidden && String(e.assetId).startsWith('npc_'));
    const objekUtama = B.objek && window.VALORIA_HIASAN[0];
    if (objekUtama && npcEnts.length) {
      const tmpBox = new THREE.Box3(), tmpSz = new THREE.Vector3(), tmpCt = new THREE.Vector3();
      objekUtama.children.forEach((o) => {
        if (o.name === 'ValoriaMergedStaticStudio') return;
        try {
          tmpBox.setFromObject(o);
          if (tmpBox.isEmpty()) return;
          tmpBox.getSize(tmpSz);
          tmpBox.getCenter(tmpCt);
          if (tmpSz.x > 2.2 || tmpSz.z > 2.2 || tmpSz.y > 3.8) return;
          const kenaNpc = npcEnts.some((e) => Math.hypot(tmpCt.x - e.pos[0], tmpCt.z - e.pos[2]) < 0.75 || Math.hypot(o.position.x - e.pos[0], o.position.z - e.pos[2]) < 0.45);
          if (kenaNpc) { o.visible = false; o.userData.tampil = false; }
        } catch (err) { /* abaikan node helper/non-mesh */ }
      });
    }

    clearInterval(window.VALORIA_CULL);
    const daftar = [];
    window.VALORIA_HIASAN.forEach((o) => o.traverse((m) => {
      if (!m.isInstancedMesh || !m.userData.view) return;
      const e = m.instanceMatrix.array, x = [], z = [];
      for (let i = 0; i < m.count * 16; i += 16) { x.push(e[i + 12]); z.push(e[i + 14]); }
      if (m.userData.view <= 40) m.castShadow = false;
      daftar.push({ m, x0: Math.min(...x), x1: Math.max(...x), z0: Math.min(...z), z1: Math.max(...z) });
    }));
    const kotak = new WeakMap(), jauh = d.world.objView || 90;
    window.VALORIA_CULL = setInterval(() => {
      const p = g.player.position;
      const objek = B.objek && window.VALORIA_HIASAN[0];
      if (objek) objek.children.forEach((o) => {
        if (o.name === 'ValoriaMergedStaticStudio') { o.visible = true; return; }
        let b = kotak.get(o);
        if (!b) { if (o.userData.tampil === undefined) o.userData.tampil = o.visible; b = new THREE.Box3().setFromObject(o); kotak.set(o, b); }
        const jarak = b.isEmpty() ? 0 : Math.hypot(Math.max(b.min.x - p.x, 0, p.x - b.max.x), Math.max(b.min.z - p.z, 0, p.z - b.max.z));
        o.visible = o.userData.tampil && jarak <= jauh;
      });
      daftar.forEach(({ m, x0, x1, z0, z1 }) => {
        m.visible = Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1)) <= m.userData.view;
      });
    }, 250);

    if (!B.tanah) return Promise.resolve();
    return new Promise((resolve) => {
      new THREE.TextureLoader().load(
        B.tanah,
        (tex) => {
          if (W.renderer) tex.encoding = W.renderer.outputEncoding;
          const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.96 });
          W.chunks.forEach((c) => {
            const mesh = c.group.children[0], p = mesh.geometry.attributes.position, uv = mesh.geometry.attributes.uv;
            for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / d.world.width + 0.5, 0.5 - p.getZ(i) / d.world.depth);
            uv.needsUpdate = true;
            mesh.material = mat;
          });
          resolve();
        },
        undefined,
        () => { console.warn('[Valoria Map] Tekstur terrain gagal dimuat; memakai warna terrain.'); resolve(); }
      );
    });
  }

  // Polling via rAF agar langsung menerapkan map begitu game selesai init (bukan delay 300ms).
  const mulaiCek = () => {
    const g = window.valoriaGame;
    if (!g || !g.world || !g.world.chunks || !g.world.chunks.length) {
      requestAnimationFrame(mulaiCek);
      return;
    }
    preloadMap
      .then((d) => {
        clearTimeout(batasWaktuLoader);
        if (!d) { tampilkanMapTidakAda(); return; }
        return simpanMapKeDaftar(d).then(() => gambarDaftarMap()).then(() => pakai(d)).then(() => {
          clearTimeout(batasWaktuLoader);
          tutupLoader();
        });
      })
      .catch((e) => {
        clearTimeout(batasWaktuLoader);
        tampilkanGagalMuat(e);
      });
  };
  requestAnimationFrame(mulaiCek);
})();