  function buatDataPeta(d) {
    const w = d.world, B = d.baked || {}, ents = d.entities || [];
    const npcIds = new Set(ents.filter((e) => String(e.assetId).startsWith('npc_') || String(e.assetId).startsWith('spawn')).map((e) => e.id));
    const S = 512, cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const ctx = cv.getContext('2d');
    const toX = (x) => (x / w.width + 0.5) * S;
    const toZ = (z) => (z / w.depth + 0.5) * S;
    const sx = S / w.width, sz = S / w.depth;

    const gambarOverlay = () => {
      // Air / sungai dari waterTris
      const tris = d.waterTris || [];
      if (tris.length) {
        ctx.save();
        ctx.fillStyle = w.waterColor || '#2b7cb3';
        ctx.globalAlpha = 0.86;
        ctx.beginPath();
        tris.forEach((arr) => {
          for (let i = 0; i < arr.length; i += 9) {
            ctx.moveTo(toX(arr[i]), toZ(arr[i + 2]));
            ctx.lineTo(toX(arr[i + 3]), toZ(arr[i + 5]));
            ctx.lineTo(toX(arr[i + 6]), toZ(arr[i + 8]));
            ctx.closePath();
          }
        });
        ctx.fill();
        ctx.restore();
      }
      // Bangunan & jembatan dari collider baked (akurat dengan rotasi ry)
      (B.collider || []).forEach((c) => {
        if (npcIds.has(c.id)) return;
        const size = Math.max(c.hw || 0, c.hd || 0);
        if (size < 0.65) return;
        ctx.save();
        ctx.translate(toX(c.x), toZ(c.z));
        ctx.rotate(c.ry || 0);
        if (c.type === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(2, c.hw * sx), 0, Math.PI * 2);
          ctx.fillStyle = c.mode === 'walkable_deck' ? '#b79d78' : size < 1.6 ? '#2f5a2c' : '#7c5e4b';
          ctx.fill();
        } else {
          const rw = Math.max(2, c.hw * 2 * sx), rd = Math.max(2, c.hd * 2 * sz);
          ctx.fillStyle = c.mode === 'walkable_deck' ? '#c2a67d' : c.mode === 'solid_wall' ? '#8c6d56' : '#7a5943';
          ctx.fillRect(-rw * 0.5, -rd * 0.5, rw, rd);
          ctx.strokeStyle = 'rgba(0,0,0,0.35)';
          ctx.lineWidth = 1;
          ctx.strokeRect(-rw * 0.5, -rd * 0.5, rw, rd);
        }
        ctx.restore();
      });
    };

    ctx.fillStyle = '#486b3a';
    ctx.fillRect(0, 0, S, S);
    gambarOverlay();

    const data = {
      width: w.width,
      depth: w.depth,
      name: w.name || 'Desa Valoria',
      entities: ents,
      colliders: B.collider || [],
      bakeCanvas: cv,
      ready: false
    };
    window.VALORIA_MAP_DATA = data;

    if (B.tanah) {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          ctx.clearRect(0, 0, S, S);
          ctx.drawImage(img, 0, 0, S, S);
          gambarOverlay();
          data.ready = true;
          resolve(data);
        };
        img.onerror = () => {
          console.warn('[Valoria Map] Tekstur minimap gagal dimuat; memakai overlay map.');
          data.ready = true;
          resolve(data);
        };
        img.src = B.tanah;
      });
    }
    data.ready = true;
    return Promise.resolve(data);
  }

  function pasangNPC(d, baseHeightFn) {
    const g = window.valoriaGame, W = g.world, ents = d.entities || [];
    if (window.VALORIA_NPC_ENT) {
      window.VALORIA_NPC_ENT.forEach((item) => {
        if (item.mesh && item.mesh.parent) item.mesh.parent.remove(item.mesh);
      });
    }
    window.VALORIA_NPC_ENT = [];
    if (!W.shopNPCs) W.shopNPCs = [];
    W.shopNPCs.length = 0;

    const LPF = (typeof LowPolyFactory !== 'undefined' ? LowPolyFactory : window.LowPolyFactory);
    if (!LPF || !LPF.createShopNPC) { console.warn('[Valoria Map] LowPolyFactory belum tersedia di window.'); return; }
    const npcEnts = ents.filter((e) => !e.hidden && String(e.assetId).startsWith('npc_'));
    npcEnts.forEach((e, idx) => {
      const aid = String(e.assetId);
      const type = aid === 'npc_blacksmith' ? 'blacksmith' : aid === 'npc_alchemist' ? 'alchemist' : 'guard';
      const rig = LPF.createShopNPC(type);
      const ty = (baseHeightFn || window.VALORIA_MAP.height)(e.pos[0], e.pos[2]);
      const py = Number.isFinite(e.pos[1]) ? (Math.abs(e.pos[1] - ty) < 0.35 ? ty : e.pos[1]) : ty;
      const yaw = (e.rot && Number.isFinite(e.rot[1])) ? e.rot[1] : 0;
      rig.root.position.set(e.pos[0], py, e.pos[2]);
      rig.root.rotation.y = yaw;
      if (e.scale && e.scale.length === 3) {
        rig.root.scale.set(e.scale[0] || 1, e.scale[1] || 1, e.scale[2] || 1);
      }
      W.scene.add(rig.root);
      W.shopNPCs.push({ type, rig, baseYaw: yaw, phase: idx * 1.4 });
      window.VALORIA_NPC_ENT.push({ e, mesh: rig.root });
    });
  }

  async function pakai(d) {
    const t = d && d.terrain, w = d && d.world;
    if (!t || !w || !w.width || !w.depth || t.heights.length !== (t.seg + 1) ** 2) throw new Error('Format map tidak cocok');
    dataMapAktif = d;
    const n = t.seg, clip = (v) => Math.max(0, Math.min(n, v));
    const idx = (ix, iz) => clip(iz) * (n + 1) + clip(ix);
    const grid = (x, z) => [(x / w.width + 0.5) * n, (z / w.depth + 0.5) * n];
    const baseHeight = (x, z) => {
      const [gx, gz] = grid(x, z), x0 = Math.floor(gx), z0 = Math.floor(gz), fx = gx - x0, fz = gz - z0;
      const h = (a, b) => t.heights[idx(a, b)];
      return (h(x0, z0) * (1 - fx) + h(x0 + 1, z0) * fx) * (1 - fz) + (h(x0, z0 + 1) * (1 - fx) + h(x0 + 1, z0 + 1) * fx) * fz;
    };
    window.VALORIA_MAP = { height: baseHeight };
    const W = window.valoriaGame.world;
    W.chunks.forEach((c) => c.group.children.slice(1).forEach((o) => o.parent && o.parent.remove(o)));
    [W._castleLandmark, W._castleWallRoot].forEach((o) => o && o.parent && o.parent.remove(o));
    W.obstacles.length = 0;
    if (W.houses) W.houses.length = 0;
    W.chunks.forEach((c) => {
      const g = c.group.children[0].geometry, p = g.attributes.position, col = g.attributes.color;
      let min = Infinity, max = -Infinity;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), y = baseHeight(x, z);
        p.setY(i, y); min = Math.min(min, y); max = Math.max(max, y);
        const [gx, gz] = grid(x, z), k = idx(Math.round(gx), Math.round(gz)) * 3;
        if (t.colors) col.setXYZ(i, t.colors[k], t.colors[k + 1], t.colors[k + 2]);
      }
      p.needsUpdate = col.needsUpdate = true;
      g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox();
      c.box.min.y = min - 1.5; c.box.max.y = max + 9;
    });

    try { isi(d); } catch (e) { console.error('[Valoria Map] isi() error:', e); }
    const petaPromise = Promise.resolve().then(() => buatDataPeta(d)).catch((e) => console.error('[Valoria Map] buatDataPeta() error:', e));
    const tanahPromise = Promise.resolve().then(() => hias(d)).catch((e) => console.error('[Valoria Map] hias() error:', e));
    const dunia = window.valoriaGame.world;
    if (dunia.dustMotes) dunia.dustMotes.visible = false;
    if (dunia.scene.fog && d.world.fogDensity !== undefined) dunia.scene.fog = new THREE.FogExp2(dunia.scene.fog.color.getHex(), d.world.fogDensity);
    await tanahPromise;
    try { angin(d); } catch (e) { console.error('[Valoria Map] angin() error:', e); }
    try { fisika(d, baseHeight); } catch (e) { console.error('[Valoria Map] fisika() error:', e); throw e; }
    try { pasangNPC(d, baseHeight); } catch (e) { console.error('[Valoria Map] pasangNPC() error:', e); }
    try { if (window.VALORIA_HIDUPKAN) window.VALORIA_HIDUPKAN(d); } catch (e) { console.error('[Valoria Map] VALORIA_HIDUPKAN() error:', e); }

    await petaPromise;
    if (window.VALORIA_COLLIDER_OVERLAY) gambarOverlayCollider(d);
    // Render 1 frame dengan map baru sebelum layar muat ditutup.
    const gm = window.valoriaGame;
    if (gm && gm.world && gm.world.camera && window.VALORIA_TITLE_CENTER) {
      const tc = window.VALORIA_TITLE_CENTER;
      const cx = tc.x, cz = tc.z + tc.rz;
      gm.world.camera.position.set(cx, tc.h + baseHeight(cx, cz), cz);
      gm.world.camera.lookAt(tc.tx, tc.ty, tc.tz);
      gm.world.updateCullingAndRender(gm.player.position, gm.elapsedTime || 0);
    }
  }

  function isi(d) {
    const g = window.valoriaGame, em = g.enemyMgr, ents = d.entities || [];
    const defs = window.VALORIA_DEFS || (window.VALORIA_DEFS = {});
    em.enemies.forEach((e) => { defs[e.def.id] = e.def; });
    const areas = ents.filter((e) => e.meta && defs[e.meta.mob]);
    if (areas.length) {
      em.enemies.forEach((e) => { g.world.scene.remove(e.mesh); e.hpWrap.remove(); });
      em.enemies.length = 0;
      let id = 1;
      areas.forEach((a) => {
        for (let i = 0; i < a.meta.count; i++) {
          const sudut = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * a.meta.radius;
          em.enemies.push(em._createEnemy(id++, defs[a.meta.mob], a.pos[0] + Math.cos(sudut) * r, a.pos[2] + Math.sin(sudut) * r, Math.random));
        }
      });
    }
    if (window.VALORIA_AIR) window.VALORIA_AIR.forEach((m) => g.world.scene.remove(m));
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(d.world.waterColor || '#2b7cb3'), roughness: 0.25, transparent: true, opacity: 0.78, side: THREE.DoubleSide });
    window.VALORIA_AIR = (d.waterTris || []).map((arr) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      g.world.scene.add(m);
      return m;
    });
    const awal = ents.find((e) => e.assetId === 'spawn_player');
    if (awal) {
      const sy = window.VALORIA_MAP.height(awal.pos[0], awal.pos[2]);
      g.player.position.set(awal.pos[0], sy, awal.pos[2]);
      const cfg = (typeof CONFIG !== 'undefined' ? CONFIG : window.CONFIG);
      if (cfg && cfg.player && cfg.player.spawnPos) {
        cfg.player.spawnPos.x = awal.pos[0];
        cfg.player.spawnPos.z = awal.pos[2];
      }
      window.VALORIA_TITLE_CENTER = {
        x: awal.pos[0], z: awal.pos[2],
        tx: awal.pos[0], ty: sy + 2.2, tz: awal.pos[2] - 8,
        rx: 15, rz: 14, h: 7.5
      };
    } else {
      window.VALORIA_TITLE_CENTER = { x: 0, z: 0, tx: 0, ty: 2.5, tz: -6, rx: 18, rz: 18, h: 8.5 };
    }
  }

  /** Tabrakan memakai versi walkCollideV2 yang sinkron dengan Studio & anti double-wrap. */
  function fisika(d, baseHeightFn) {
    const B = d.baked || {};
    if (!B.collider || !B.fisika) { console.warn('Map belum membawa data tabrakan: Kirim ke Game ulang dari Studio.'); return; }
    const g = window.valoriaGame, W = g.world, pl = g.player;
    const R = 0.45;
    const skipIds = new Set((d.entities || []).filter((e) => /^(npc_|spawn)/.test(String(e.assetId))).map((e) => e.id));
    const status = window.VALORIA_PINTU = {};
    const beranimasi = new Set(((B.resep && B.resep.animasi) || []).map((a) => a.id));
    const cols = colliderEfektif(B.collider).filter((c) => !skipIds.has(c.id) && (c.when !== 'closed' || beranimasi.has(c.id)));
    cols.forEach((c) => { c.st = status[c.id] = status[c.id] || { open: false }; });
    let resolveWalkCollision = walkCollideV2;
    if (typeof B.fisika === 'string') {
      resolveWalkCollision = new Function('return (' + B.fisika + ')')();
      if (typeof resolveWalkCollision !== 'function') throw new Error('Fungsi collider map tidak valid.');
    }

    const tanah = baseHeightFn || window.VALORIA_MAP.height;
    const state = pl.__valoriaFisikaState || (pl.__valoriaFisikaState = { cols: [], tanah, R, updating: false });
    state.cols = cols;
    state.tanah = tanah;
    state.R = R;

    const dekat = (x, z) => state.cols.filter((c) => {
      const m = Math.max(c.hw || 0, c.hd || 0) * 1.5 + (c.rampLen || 4) + 2;
      return Math.abs(c.x - x) < m && Math.abs(c.z - z) < m;
    });
    const hitung = (x, z) => resolveWalkCollision(dekat(x, z), x, z, pl.position.y, pl.position.y + 1.85, state.R, state.tanah(x, z), 'Tanah', state.tanah);

    pl._resolveObstacles = (x, z) => { const r = hitung(x, z); return { x: r.x, z: r.z }; };
    window.VALORIA_MAP.height = (x, z) =>
      state.updating && x === pl.position.x && z === pl.position.z ? hitung(x, z).supportY : state.tanah(x, z);

    if (!pl.__valoriaFisikaWrapped) {
      pl.__valoriaFisikaWrapped = true;
      const origUpdate = pl.update;
      pl.update = function (dt) {
        const prevY = pl.position.y, wasGrounded = pl.isGrounded, prevVelY = pl.velocityY;
        state.updating = true;
        try {
          const res = origUpdate.apply(this, arguments);
          // Haluskan naik tangga/undakan supaya tidak lompat patah seperti di versi lama.
          if (wasGrounded && prevVelY <= 0 && pl.isGrounded && pl.position.y > prevY + 0.03 && pl.position.y - prevY <= 0.72) {
            pl.position.y = prevY + (pl.position.y - prevY) * Math.min(1, (dt || 0.016) * 18);
          }
          return res;
        } finally {
          state.updating = false;
        }
      };
    }

    /* Monster dan hewan: dinding diteruskan ke daftar penghalang game (tanpa NPC/deck). */
    cols.forEach((c) => {
      if (c.when === 'closed' || c.mode === 'walkable_deck' || c.maxY - tanah(c.x, c.z) < 0.6) return;
      if (c.type === 'circle') { W.obstacles.push({ x: c.x, z: c.z, r: c.hw }); return; }
      const co = Math.abs(Math.cos(c.ry)), si = Math.abs(Math.sin(c.ry));
      const ex = c.hw * co + c.hd * si, ez = c.hw * si + c.hd * co;
      W.obstacles.push({ minX: c.x - ex, maxX: c.x + ex, minZ: c.z - ez, maxZ: c.z + ez });
    });
  }

  /** Angin dan tekukan rumput, memakai shader yang sama dengan Map Studio. */
  let loopAngin = 0;
