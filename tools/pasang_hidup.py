#!/usr/bin/env python3
"""Pintu, animasi objek, tabrakan vegetasi, dan berenang di game, memakai fungsi Map Studio."""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def one(pattern):
    found = sorted(ROOT.glob(pattern))
    if len(found) != 1:
        sys.exit(f"BATAL: {pattern} tidak ditemukan.")
    return found[0]

export = one("apps/studio-map/parts/016_*.txt")
game = one("apps/game/parts/024_muat_map.txt")
manifest = one("apps/game/parts.json")
NEW = "024b_hidupkan_map.txt"

COLLECT = """/* Resep animasi, vegetasi padat, dan data air untuk game. */
        const hidup = state.entities.filter((e) => !e.hidden && entityAnimMap.has(e.id) && !String(e.assetId).startsWith('spawn'));
        const resep = {
          csg: createValoriaCSG.toString(), nameParts: nameParts.toString(), driver: makeAnimDriver.toString(),
          renang: swimStep.toString(), percik: waterFx.toString(),
          animasi: hidup.map((e) => {
            const ca = customCodeAssets.find((x) => x.id === e.assetId);
            const kode = e.customCode || assetCodeOverrides[e.assetId] || (ca && ca.code);
            const pabrik = BUILTIN_BUILDERS[e.assetId];
            return { id: e.id, kode: kode || null, pabrik: !kode && pabrik ? pabrik.toString() : null };
          }).filter((a) => a.kode || a.pabrik)
        };
        resep.animasi.forEach((a) => { const m = entityMeshMap.get(a.id); if (m) set(m, 'visible', false); });
        const pohon = (state.world.vegetation || []).map((i) => {
          const meta = VEG.meta && VEG.meta[i.t];
          return meta && meta.solid ? { x: i.x, z: i.z, r: +(meta.solid * i.s).toFixed(2) } : null;
        }).filter(Boolean);
        const air = { sel: waterCells, seg: TERRAIN_SEG };
        """

LIVE = r"""<script>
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
      const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: o.rough ?? 0.85, metalness: o.metal ?? 0.05,
        flatShading: !!o.flat, transparent: (o.op ?? 1) < 1, opacity: o.op ?? 1, side: o.double ? THREE.DoubleSide : THREE.FrontSide });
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

  function buatObjek(alat, data, ent, cfg) {
    const pabrik = data.kode
      ? new Function('THREE', 'ctx', 'c1', 'c2', alat.nameParts(data.kode))
      : new Function(...alat.nama, 'return (' + data.pabrik + ')')(...alat.nilai);
    const buat = () => {
      const daftar = [];
      const c1 = ent.tint || '#c9beaa';
      const ctx = { addCollider: () => {}, getMat: alat.getMat, addPart: alat.addPart, createGableRoof: alat.createGableRoof,
        cutOpening: alat.csg.cutOpening, subtract: alat.csg.subtract, union: alat.csg.union, makeCutter: alat.csg.makeCutterMesh,
        onAnim: (f) => daftar.push(f), tint: c1, c1, meta: ent.meta || {} };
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
    return { group: hasil.group, fn };
  }

  const prompt = document.createElement('div');
  prompt.style.cssText = 'position:fixed;left:50%;bottom:140px;transform:translateX(-50%);z-index:50;display:none;background:#000b;color:#fde68a;padding:6px 14px;border-radius:8px;font:13px system-ui';
  document.body.appendChild(prompt);
  let target = null;

  window.addEventListener('keydown', (e) => {
    const g = window.valoriaGame;
    if (e.code !== 'KeyE' || e.repeat || !target || !g || g.state !== 'playing') return;
    target.open = !target.open;
    e.stopImmediatePropagation();
  }, true);

  window.VALORIA_HIDUPKAN = function (d) {
    const B = d.baked || {};
    if (!B.resep) { console.warn('Map belum membawa resep animasi: Kirim ke Game ulang dari Studio.'); return; }
    const g = window.valoriaGame, W = g.world, pl = g.player;
    if (map) map.objek.forEach((o) => W.scene.remove(o));
    map = { objek: [] };
    const alat = bangunAlat(B.resep), status = window.VALORIA_PINTU || {};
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
    const dinding = pl._resolveObstacles.bind(pl);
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
      const ix = Math.floor((x / dunia.width + 0.5) * air.seg), iz = Math.floor((z / dunia.depth + 0.5) * air.seg);
      const c = ix >= 0 && iz >= 0 && ix < air.seg && iz < air.seg ? air.sel[iz * air.seg + ix] : undefined;
      return Math.max(dasar, c === undefined ? -1e9 : c);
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
    const asliUpdate = pl.update;
    pl.update = function (dt, input) {
      const x0 = pl.position.x, y0 = pl.position.y, z0 = pl.position.z, v0 = pl.velocityY;
      asliUpdate.apply(this, arguments);
      const level = permukaan(pl.position.x, pl.position.z);
      if (level - y0 > 1) {
        pl.position.x = x0 + (pl.position.x - x0) * 0.55;
        pl.position.z = z0 + (pl.position.z - z0) * 0.55;
        const lompat = !!(input && input.keys && input.keys.has('Space'));
        const v = renang({ x: pl.position.x, y: y0, z: pl.position.z }, v0, level, window.VALORIA_MAP.height(pl.position.x, pl.position.z), lompat, dt);
        pl.position.y = v.y; pl.velocityY = v.velY; pl.isGrounded = v.onGround;
        pl._updateRigTransform();
      }
      const gerak = Math.hypot(pl.position.x - x0, pl.position.z - z0) > 0.005;
      percik(fx, W.scene, pl.position, level, pl.velocityY, gerak, dt);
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
      if (target) prompt.textContent = '[E] ' + (target.open ? 'Tutup' : 'Buka');
    };
    loopId = requestAnimationFrame(putar);
  };
})();
</script>
"""

s_export = export.read_text(encoding="utf-8")
s_game = game.read_text(encoding="utf-8")
cfg = json.loads(manifest.read_text())
if "VALORIA_HIDUPKAN" in s_game:
    sys.exit("Sudah terpasang.")

def swap(text, old, new, name):
    if text.count(old) != 1:
        sys.exit(f"BATAL: kode di {name} tidak sesuai dugaan ({old[:45]!r}). Tidak ada yang diubah.")
    return text.replace(old, new)

s_export = swap(s_export, "bungkus(entityRoot, false);", COLLECT + "bungkus(entityRoot, false);", export.name)
s_export = swap(s_export, "d.baked = { collider, fisika: walkCollide.toString(),",
                "d.baked = { collider, fisika: walkCollide.toString(), resep, pohon, air,", export.name)
s_game = swap(s_game, "const cols = B.collider.filter((c) => c.when !== 'closed');",
              "const status = window.VALORIA_PINTU = {};\n"
              "    const beranimasi = new Set(((B.resep && B.resep.animasi) || []).map((a) => a.id));\n"
              "    /* Penghalang pintu hanya dipakai bila pintunya bisa dibuka. */\n"
              "    const cols = B.collider.filter((c) => c.when !== 'closed' || beranimasi.has(c.id));\n"
              "    cols.forEach((c) => { c.st = status[c.id] = status[c.id] || { open: false }; });", game.name)
s_game = swap(s_game, "if (c.mode === 'walkable_deck' ||", "if (c.when === 'closed' || c.mode === 'walkable_deck' ||", game.name)
s_game = swap(s_game, "    fisika(d);\n", "    fisika(d);\n    if (window.VALORIA_HIDUPKAN) window.VALORIA_HIDUPKAN(d);\n", game.name)
parts = cfg["parts"]
if NEW not in parts:
    parts.insert(parts.index(game.name) + 1, NEW)

export.write_text(s_export, encoding="utf-8")
game.write_text(s_game, encoding="utf-8")
(game.parent / NEW).write_text(LIVE, encoding="utf-8")
manifest.write_text(json.dumps(cfg, indent=2) + "\n")
print("Pintu, animasi, vegetasi padat, dan berenang terpasang.")
