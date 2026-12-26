import pathlib, re, sys

loader = pathlib.Path("apps/game/parts/024_muat_map.txt")
studio = next(pathlib.Path("apps/studio-map/parts").glob("016_*.txt"))
s, t = loader.read_text(), studio.read_text()

SIMPAN = r'''  function simpan(d) {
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
'''

HIAS = r'''  function hias(d) {
    const g = window.valoriaGame, W = g.world, B = d.baked;
    if (window.VALORIA_HIASAN) window.VALORIA_HIASAN.forEach((o) => W.scene.remove(o));
    window.VALORIA_HIASAN = [];
    if (!B) return;
    [B.objek, B.tanaman].forEach((json) => {
      if (!json) return;
      const o = new THREE.ObjectLoader().parse(json, (hasil) => hasil.traverse((n) => {
        [].concat(n.material || []).forEach((m) => { if (m.map) m.map.needsUpdate = true; m.needsUpdate = true; });
      }));
      W.scene.add(o);
      window.VALORIA_HIASAN.push(o);
    });
    new THREE.TextureLoader().load(B.tanah, (tex) => {
      if (W.renderer) tex.encoding = W.renderer.outputEncoding;
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.96 });
      W.chunks.forEach((c) => {
        const mesh = c.group.children[0], p = mesh.geometry.attributes.position, uv = mesh.geometry.attributes.uv;
        for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / d.world.width + 0.5, 0.5 - p.getZ(i) / d.world.depth);
        uv.needsUpdate = true;
        mesh.material = mat;
      });
    });
  }

'''

KIRIM = r'''    function kirimKeGame() {
      rebuildRiverMeshes();
      const d = serializeProject(), bekas = [];
      const set = (o, k, v) => { bekas.push([o, k, o[k]]); o[k] = v; };
      const bungkus = (root, tampilkan) => {
        root.traverse((o) => {
          set(o, 'userData', {});
          if (tampilkan) set(o, 'visible', true);
          const g = o.geometry;
          if (g && g.parameters) { set(g, 'parameters', undefined); set(g, 'type', 'BufferGeometry'); }
        });
      };
      try {
        state.entities.forEach((e) => { const m = entityMeshMap.get(e.id); if (m && String(e.assetId).startsWith('spawn')) set(m, 'visible', false); });
        bungkus(entityRoot, false);
        const adaVeg = typeof VEG !== 'undefined' && VEG.group;
        if (adaVeg) { bungkus(VEG.group, true); if (VEG.grid) set(VEG.grid, 'visible', false); }
        const kanvas = makeCanvas(albedoRes), ctx = kanvas.getContext('2d');
        ctx.drawImage(baseTerrainCanvas, 0, 0); ctx.drawImage(roadLayerCanvas, 0, 0);
        d.baked = { objek: entityRoot.toJSON(), tanaman: adaVeg ? VEG.group.toJSON() : null, tanah: kanvas.toDataURL('image/jpeg', 0.9) };
      } catch (e) {
        console.error(e); showToast('Gagal kirim: ' + e.message, 'err'); return;
      } finally {
        for (let i = bekas.length - 1; i >= 0; i--) bekas[i][0][bekas[i][1]] = bekas[i][2];
      }
      simpan(d).then(() => showToast('Terkirim. Refresh game.', 'ok')).catch((e) => showToast('Gagal simpan: ' + e.message, 'err'));
    }
    setTimeout(() => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = 'Kirim ke Game';
      b.style.cssText = 'position:fixed;bottom:36px;right:16px;z-index:99999;padding:10px 16px;background:#059669;color:#fff;border:0;border-radius:8px;cursor:pointer';
      b.onclick = kirimKeGame;
      document.body.appendChild(b);
    }, 1000);

'''

def ganti(teks, lama, baru):
    hasil, n = re.subn(lama, lambda m: baru, teks)
    if n != 1: sys.exit("BATAL: tidak ketemu: " + lama)
    return hasil

if "function hias(d)" in s: sys.exit("BATAL: sudah terpasang")
bar = "  const bar = document.createElement('div');"
s = ganti(s, re.escape(bar), SIMPAN + HIAS + bar)
s = ganti(s, r"isi\(d\);\n", "isi(d);\n    hias(d);\n")
s = ganti(s, r"try \{ localStorage\.setItem\(KEY.*", "await simpan(d);")
s = ganti(s, r"try \{ const s = localStorage\.getItem\(KEY\).*", "simpan().then((d) => d && pakai(d)).catch((e) => console.warn(e));")
s = ganti(s, r"asli\.onclick = .*", "asli.onclick = async () => { await simpan(null); location.reload(); };")
tanda = "    function generateStandalonePlayableHTML() {"
t = ganti(t, re.escape(tanda), SIMPAN + KIRIM + tanda)
loader.write_text(s)
studio.write_text(t)
print("TERPASANG")
