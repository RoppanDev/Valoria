(() => {
  const KEY = 'valoria_map_terrain_v1';

  // Layar muat langsung aktif sebelum map asli sempat berkedip di belakang layar judul.
  let loader = document.getElementById('valoria-map-loader');
  if (!loader) {
    loader = document.createElement('div');
    loader.id = 'valoria-map-loader';
    loader.style.cssText = 'position:fixed;inset:0;z-index:999999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#0f1012;color:#f8e6b8;font:600 14px Inter,sans-serif;letter-spacing:.08em;transition:opacity .28s ease';
    loader.innerHTML = '<div data-map-spinner style="width:42px;height:42px;border-radius:50%;border:3px solid rgba(255,255,255,.12);border-top-color:#ff4d6a;border-right-color:#e8be5a;animation:vMapSpin .8s linear infinite"></div><div data-map-message>MEMUAT DUNIA VALORIA...</div><button data-map-continue type="button" style="display:none;padding:9px 14px;border:1px solid #c9a44a;border-radius:8px;background:#1b2233;color:#ffe4a8;cursor:pointer">Tutup pesan dan lanjutkan</button><style>@keyframes vMapSpin{to{transform:rotate(360deg)}}</style>';
    (document.body || document.documentElement).appendChild(loader);
  }
  const lanjutMap = loader.querySelector('[data-map-continue]');
  const tutupLoader = () => {
    if (!loader || loader.dataset.done) return;
    loader.dataset.done = '1';
    loader.style.opacity = '0';
    loader.style.pointerEvents = 'none';
    setTimeout(() => { if (loader && loader.parentNode) loader.parentNode.removeChild(loader); }, 320);
  };
  if (lanjutMap) lanjutMap.onclick = tutupLoader;
  const tampilkanGagalMuat = (e) => {
    console.error('[Valoria Map] Gagal menerapkan map:', e);
    const spinner = loader.querySelector('[data-map-spinner]');
    const message = loader.querySelector('[data-map-message]');
    const lanjut = loader.querySelector('[data-map-continue]');
    if (spinner) spinner.style.display = 'none';
    if (message) message.textContent = 'Map kustom gagal dimuat. Periksa konsol; dunia saat ini mungkin belum lengkap.';
    if (lanjut) lanjut.style.display = 'block';
  };
  const tampilkanMapTidakAda = () => {
    console.warn('[Valoria Map] Tidak ada map kustom di IndexedDB pada origin ini.');
    const spinner = loader.querySelector('[data-map-spinner]');
    const message = loader.querySelector('[data-map-message]');
    const lanjut = loader.querySelector('[data-map-continue]');
    if (spinner) spinner.style.display = 'none';
    if (message) message.textContent = 'Map kustom tidak ditemukan di origin browser ini. Dunia bawaan belum ditampilkan.';
    if (lanjut) {
      lanjut.textContent = 'Lanjutkan dengan dunia bawaan';
      lanjut.style.display = 'block';
    }
  };

  // Mulai baca IndexedDB paralel dengan inisialisasi Three.js.
  // Map dari repo (content/maps/) dipakai bila lebih baru daripada yang pernah diambil browser ini.
  async function ambilMapRepo() {
    try {
      const res = await fetch('/content/maps/aktif.map.json', { cache: 'no-store' });
      if (!res.ok) return;
      const file = await res.json();
      const terakhir = Number(localStorage.getItem('valoria_map_repo_ts')) || 0;
      if (file.data && file.savedAt > terakhir) {
        await simpan(file.data);
        localStorage.setItem('valoria_map_repo_ts', String(file.savedAt));
      }
    } catch (e) { console.warn('[Valoria Map] Map repo tidak terbaca:', e.message); }
  }
  const preloadMap = ambilMapRepo().then(() => simpan());
  const batasWaktuLoader = setTimeout(() => tampilkanGagalMuat(new Error('Game atau map belum siap setelah 15 detik.')), 15000);
  let dataMapAktif = null;
  let groupOverlayCollider = null;
  const panelAnalisisCollider = document.createElement('div');
  panelAnalisisCollider.id = 'valoria-collider-analysis';
  panelAnalisisCollider.style.cssText = 'position:fixed;right:10px;bottom:72px;z-index:99998;display:none;max-width:280px;padding:8px 10px;border:1px solid rgba(255,255,255,.18);border-radius:8px;background:rgba(10,14,20,.88);color:#dfe9f7;font:12px monospace;white-space:pre-line;pointer-events:none';
  (document.body || document.documentElement).appendChild(panelAnalisisCollider);

  function colliderEfektif(cols) {
    const idDenganDeckSub = new Set(cols.filter((c) => c.isSub && c.mode === 'walkable_deck').map((c) => c.id));
    return cols.filter((c) => !(c.isSub !== true && c.mode === 'walkable_deck' && idDenganDeckSub.has(c.id)));
  }

  function hapusOverlayCollider() {
    if (!groupOverlayCollider) return;
    const scene = window.valoriaGame && window.valoriaGame.world && window.valoriaGame.world.scene;
    if (scene) scene.remove(groupOverlayCollider);
    groupOverlayCollider.traverse((n) => {
      if (n.geometry) n.geometry.dispose();
      if (n.material) n.material.dispose();
    });
    groupOverlayCollider = null;
  }

  function gambarOverlayCollider(d) {
    hapusOverlayCollider();
    if (!window.VALORIA_COLLIDER_OVERLAY || !d || !d.baked || !d.baked.collider) return;
    const scene = window.valoriaGame && window.valoriaGame.world && window.valoriaGame.world.scene;
    if (!scene) return;
    groupOverlayCollider = new THREE.Group();
    colliderEfektif(d.baked.collider).forEach((c) => {
      if (c.type === 'circle') {
        const h = Math.max(0.05, c.maxY - c.minY);
        const helper = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.CylinderGeometry(c.hw, c.hw, h, 16)),
          new THREE.LineBasicMaterial({ color: c.mode === 'walkable_deck' ? 0x22e58b : c.mode === 'solid_wall' ? 0xf05252 : 0xffc83b, transparent: true, opacity: 0.9, depthTest: false })
        );
        helper.position.set(c.x, c.minY + h * 0.5, c.z);
        helper.renderOrder = 1000;
        groupOverlayCollider.add(helper);
      } else {
        const h = Math.max(0.05, c.maxY - c.minY);
        const helper = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(c.hw * 2, h, c.hd * 2)),
          new THREE.LineBasicMaterial({ color: c.mode === 'walkable_deck' ? 0x22e58b : c.mode === 'solid_wall' ? 0xf05252 : 0xffc83b, transparent: true, opacity: 0.9, depthTest: false })
        );
        helper.position.set(c.x, c.minY + h * 0.5, c.z);
        helper.rotation.y = c.ry || 0;
        helper.renderOrder = 1000;
        groupOverlayCollider.add(helper);
      }
    });
    scene.add(groupOverlayCollider);
  }

  window.VALORIA_COLLIDER_OVERLAY = false;
  const pasangToggleCollider = () => {
    const toggle = document.getElementById('setting-collider-overlay');
    if (!toggle) return;
    toggle.checked = false;
    toggle.addEventListener('change', (e) => {
      window.VALORIA_COLLIDER_OVERLAY = !!e.target.checked;
      panelAnalisisCollider.style.display = window.VALORIA_COLLIDER_OVERLAY ? 'block' : 'none';
      gambarOverlayCollider(dataMapAktif);
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pasangToggleCollider, { once: true });
  else pasangToggleCollider();

  setInterval(() => {
    if (!window.VALORIA_COLLIDER_OVERLAY || !dataMapAktif) {
      panelAnalisisCollider.textContent = '';
      return;
    }
    const pl = window.valoriaGame && window.valoriaGame.player;
    if (!pl) return;
    const px = pl.position.x, py = pl.position.y, pz = pl.position.z;
    const cols = colliderEfektif((dataMapAktif.baked && dataMapAktif.baked.collider) || []);
    let dekat = null;
    cols.forEach((c) => {
      if (c.mode !== 'walkable_deck') return;
      const j = Math.hypot(c.x - px, c.z - pz);
      if (!dekat || j < dekat.jarak) dekat = { c, jarak: j };
    });
    if (!dekat) {
      panelAnalisisCollider.textContent = `Posisi: ${px.toFixed(2)}, ${py.toFixed(2)}, ${pz.toFixed(2)}\nDeck terdekat: tidak ada`;
      return;
    }
    const gap = dekat.c.maxY - py;
    let status = gap > 0.55 ? 'Ramp mesh diperlukan untuk beda tinggi ini' : gap < -1.25 ? 'Di bawah/luar deck' : 'Dekat deck';
    panelAnalisisCollider.textContent =
      `Posisi: ${px.toFixed(2)}, ${py.toFixed(2)}, ${pz.toFixed(2)}\n` +
      `Deck: ${dekat.c.name || dekat.c.id} | jarak ${dekat.jarak.toFixed(2)} m\n` +
      `Atas deck ${dekat.c.maxY.toFixed(2)} | beda ${gap.toFixed(2)} m\n` +
      status;
  }, 250);

  function walkCollideV2(cols, x, z, feetY, headY, playerRad, supportY, surfaceName, terrainAt) {
    const list = cols.filter((c) => !(c.when === 'closed' && c.st && c.st.open));
    const toLocal = (c, wx, wz) => {
      const dx = wx - c.x, dz = wz - c.z, co = Math.cos(-c.ry), si = Math.sin(-c.ry);
      return { lx: dx * co - dz * si, lz: dx * si + dz * co };
    };
    const toWorld = (c, lx, lz) => {
      const cw = Math.cos(c.ry), sw = Math.sin(c.ry);
      return { x: c.x + (lx * cw - lz * sw), z: c.z + (lx * sw + lz * cw) };
    };
    const getStep = (c) => {
      if (c.step !== undefined && c.step !== null && Number.isFinite(c.step)) return Math.max(0, c.step);
      return c.mode === 'walkable_deck' ? 0.5 : c.mode === 'solid_walkable' ? 0.45 : 0;
    };
    const deckTopAt = (c, lx, lz) => {
      if (!c.arch) return c.maxY;
      const along = c.rampAxis === 'z' ? (c.hd ? lz / c.hd : 0) : (c.hw ? lx / c.hw : 0);
      const u = Math.max(-1, Math.min(1, along));
      return c.maxY + c.arch * (1 - u * u);
    };

    const rails = [];
    for (const c of list) {
      if (c.mode === 'solid_wall') continue;
      const step = getStep(c);
      const { lx, lz } = toLocal(c, x, z);
      if (c.type === 'circle') {
        const dist = Math.hypot(lx, lz);
        if (dist <= c.hw + playerRad * 0.25 && feetY + step >= c.maxY - 0.08) {
          if (c.maxY > supportY) { supportY = c.maxY; surfaceName = c.name; }
        }
      } else {
        const isZ = c.rampAxis === 'z';
        const a = isZ ? lz : lx, b = isZ ? lx : lz;
        const ha = isZ ? c.hd : c.hw, hb = isZ ? c.hw : c.hd;
        const pad = playerRad * 0.25;
        const insideXZ = Math.abs(a) <= ha + pad && Math.abs(b) <= hb + pad;
        const rLen = (c.rampLen && c.rampLen > 0) ? c.rampLen : 2.35 * ((isZ ? c.sz : c.sx) || 1);
        const insideRamp = c.ramp === true && c.rampMesh === true && c.rampLen > 0 &&
          Math.abs(b) <= hb + 0.15 && Math.abs(a) > ha + pad && Math.abs(a) <= ha + rLen;
        const topY = deckTopAt(c, lx, lz);
        if (insideXZ && feetY + step >= topY - 0.08) {
          if (topY > supportY) { supportY = topY; surfaceName = c.name; }
          if (c.rail) rails.push({ c, isZ, hb, topY });
        } else if (insideRamp) {
          const t = 1 - (Math.abs(a) - (ha + pad)) / Math.max(0.1, rLen - pad);
          const baseY = terrainAt(x, z);
          const ry = baseY + (c.maxY - baseY) * Math.max(0, Math.min(1, t));
          if (feetY + step >= ry - 0.18 && ry > supportY) {
            supportY = ry; surfaceName = c.name + ' (Tanjakan)';
            if (c.rail) rails.push({ c, isZ, hb, topY: ry });
          }
        }
      }
    }

    const effFeetY = supportY > feetY ? Math.min(supportY, feetY + 0.55) : feetY;
    for (const c of list) {
      if (c.mode === 'walkable_deck') continue;
      const step = getStep(c);
      const hitsBody = c.mode === 'solid_wall'
        ? (effFeetY < c.maxY - 0.05 && headY > c.minY + 0.02)
        : (effFeetY < c.maxY - step && headY > c.minY);
      if (!hitsBody) continue;
      const { lx, lz } = toLocal(c, x, z);
      if (c.type === 'circle') {
        const dist = Math.hypot(lx, lz);
        if (dist < c.hw + playerRad) {
          const p = (c.hw + playerRad) / (dist || 0.001);
          const w = toWorld(c, lx * p, lz * p); x = w.x; z = w.z;
        }
      } else {
        const ox = (c.hw + playerRad) - Math.abs(lx), oz = (c.hd + playerRad) - Math.abs(lz);
        if (ox > 0 && oz > 0) {
          let nlx = lx, nlz = lz;
          if (ox < oz) nlx = Math.sign(lx || 1) * (c.hw + playerRad); else nlz = Math.sign(lz || 1) * (c.hd + playerRad);
          const w = toWorld(c, nlx, nlz); x = w.x; z = w.z;
        }
      }
    }

    for (const r of rails) {
      if (effFeetY < r.topY - 0.25 || effFeetY > r.topY + 0.9) continue;
      const { lx, lz } = toLocal(r.c, x, z);
      const lim = Math.max(0.2, r.hb - playerRad - 0.12);
      if (r.isZ) {
        if (Math.abs(lx) > lim) { const w = toWorld(r.c, Math.sign(lx) * lim, lz); x = w.x; z = w.z; }
      } else {
        if (Math.abs(lz) > lim) { const w = toWorld(r.c, lx, Math.sign(lz) * lim); x = w.x; z = w.z; }
      }
    }
    return { x, z, supportY, surfaceName };
  }

