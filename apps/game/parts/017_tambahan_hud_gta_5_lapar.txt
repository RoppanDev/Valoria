/* ===== Tambahan HUD MMORPG: lapar/haus + minimap + koordinat ===== */
        tickSurvival(p, dt) {
          if (p.hunger === undefined) { p.hunger = 100; p.thirst = 100; }
          if (p.hp <= 0) return;
          const run = p.isSprinting ? 2.2 : 1;
          p.hunger = Math.max(0, p.hunger - 0.22 * dt * run);
          p.thirst = Math.max(0, p.thirst - 0.30 * dt * run);
          if ((p.hunger <= 0 || p.thirst <= 0) && p.hp > 1) p.hp = Math.max(1, p.hp - 1.5 * dt);
        },

        updateGta(player, enemyMgr) {
          if (player.hunger === undefined) { player.hunger = 100; player.thirst = 100; }
          ['hunger', 'thirst'].forEach((k) => {
            const v = clamp(player[k], 0, 100), f = document.getElementById(k + '-fill');
            if (f) {
              f.style.setProperty('--progress', v);
              f.style.setProperty('--progress-angle', `${v * 3.6}deg`);
              f.classList.toggle('low', v < 20);
            }
            const t = document.getElementById(k + '-text');
            if (t) t.textContent = Math.round(v) + '%';
          });
          const px = player.position.x, pz = player.position.z;
          const coordsEl = document.getElementById('minimap-coords');
          if (coordsEl) {
            coordsEl.textContent = `X: ${Math.round(px)}, Z: ${Math.round(pz)}`;
          }
          const MD = window.VALORIA_MAP_DATA;
          let zoneName;
          if (MD) {
            const sz = (MD.entities || []).find((e) => !e.hidden && e.assetId === 'safe_zone' && Math.hypot(px - e.pos[0], pz - e.pos[2]) <= ((e.meta && e.meta.radius) || Math.max((e.scale && e.scale[0]) || 1, (e.scale && e.scale[2]) || 1) * 4 || 12));
            const base = MD.name || 'Desa Valoria';
            if (sz) zoneName = sz.name || 'Zona Aman';
            else if (player.inWater) zoneName = 'Sungai ' + base;
            else if (Math.abs(px) > MD.width * 0.42 || Math.abs(pz) > MD.depth * 0.42) zoneName = 'Perbatasan ' + base;
            else zoneName = base;
          } else {
            const d = distXZ(px, pz, 0, 0);
            const edge = Math.max(Math.abs(px), Math.abs(pz));
            zoneName = d < 16 ? 'Pelataran Kastil' : edge >= 49 && edge <= 59 ? 'Parit & Gerbang Valoria' : d < CONFIG.world.safeVillageRadius ? 'Desa Valoria' : d < 62 ? 'Padang Rumput' : 'Perbatasan Liar';
          }
          const zoneEl = document.getElementById('minimap-zone');
          if (zoneEl && zoneEl.dataset.zone !== zoneName) {
            zoneEl.dataset.zone = zoneName;
            zoneEl.textContent = zoneName;
            zoneEl.classList.add('show');
            if (zoneEl._hideTimer) clearTimeout(zoneEl._hideTimer);
            zoneEl._hideTimer = setTimeout(() => zoneEl.classList.remove('show'), 3200);
          }
          UI.drawMinimap(player, enemyMgr);
        },

        drawMinimap(player, enemyMgr) {
          const cv = document.getElementById('minimap');
          if (!cv) return;
          const ctx = cv.getContext('2d');
          const W = cv.width;
          const c = W / 2;
          const MD = window.VALORIA_MAP_DATA;
          const viewSpan = MD ? Math.min(110, Math.max(76, Math.min(MD.width, MD.depth) * 0.42)) : 96;
          const k = W / viewSpan;
          const yaw = player.camYaw || 0;
          const cs = Math.cos(yaw);
          const sn = Math.sin(yaw);
          const px = player.position.x;
          const pz = player.position.z;
          const toScreen = (x, z) => {
            const dx = x - px;
            const dz = z - pz;
            return [c + (dx * cs - dz * sn) * k, c + (dx * sn + dz * cs) * k];
          };

          ctx.clearRect(0, 0, W, W);
          ctx.fillStyle = '#1c1711';
          ctx.fillRect(0, 0, W, W);

          ctx.save();
          ctx.translate(c, c);
          ctx.rotate(yaw);
          ctx.scale(k, k);
          ctx.translate(-px, -pz);

          if (MD && MD.bakeCanvas) {
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(MD.bakeCanvas, -MD.width * 0.5, -MD.depth * 0.5, MD.width, MD.depth);
            ctx.fillStyle = 'rgba(22, 16, 10, 0.1)';
            ctx.fillRect(-MD.width * 0.5, -MD.depth * 0.5, MD.width, MD.depth);

            // Zona aman & penanda NPC / toko dari data map Studio (024)
            (MD.entities || []).forEach((e) => {
              if (!e || e.hidden || !e.pos) return;
              const ex = e.pos[0];
              const ez = e.pos[2];
              if (e.assetId === 'safe_zone') {
                const rad = (e.meta && e.meta.radius) || Math.max((e.scale && e.scale[0]) || 1, (e.scale && e.scale[2]) || 1) * 4 || 12;
                ctx.beginPath();
                ctx.arc(ex, ez, rad, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(104, 214, 134, 0.08)';
                ctx.fill();
                ctx.setLineDash([2.2, 2.0]);
                ctx.lineWidth = 1.6 / k;
                ctx.strokeStyle = 'rgba(126, 227, 155, 0.8)';
                ctx.stroke();
                ctx.setLineDash([]);
              } else if (String(e.assetId).startsWith('npc_')) {
                ctx.beginPath();
                ctx.arc(ex, ez, 4.6 / k, 0, Math.PI * 2);
                ctx.fillStyle = '#f5d88b';
                ctx.fill();
                ctx.lineWidth = 1.4 / k;
                ctx.strokeStyle = '#1b1208';
                ctx.stroke();
              }
            });
          } else {
            // Fallback peta bawaan Desa Valoria saat VALORIA_MAP_DATA belum termuat
            const B = CONFIG.world.playBoundary;
            ctx.fillStyle = '#4c6d3d';
            ctx.fillRect(-B, -B, B * 2, B * 2);
            ctx.fillStyle = '#2d6d8c';
            ctx.fillRect(-57, -57, 114, 7);
            ctx.fillRect(-57, -50, 7, 100);
            ctx.fillRect(50, -50, 7, 100);
            ctx.fillRect(-54, 50, 49, 7);
            ctx.fillRect(5, 50, 49, 7);
            ctx.strokeStyle = '#b9aa8e';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-48, -48); ctx.lineTo(48, -48); ctx.lineTo(48, 48); ctx.lineTo(4, 48);
            ctx.moveTo(-4, 48); ctx.lineTo(-48, 48); ctx.lineTo(-48, -48);
            ctx.stroke();
            ctx.fillStyle = '#a89674';
            ctx.fillRect(-4.2, 48, 8.4, 11);
            ctx.fillStyle = '#7e7469';
            ctx.fillRect(-13, -11, 26, 22);
            ctx.fillStyle = '#afa493';
            ctx.fillRect(-8, -6, 16, 12);
            ctx.strokeStyle = '#c5ae82';
            ctx.lineWidth = 4.6;
            ctx.beginPath();
            ctx.moveTo(0, 64); ctx.lineTo(0, 27);
            ctx.moveTo(-25, 25); ctx.lineTo(25, 25);
            ctx.moveTo(-23, -23); ctx.lineTo(23, -23);
            ctx.moveTo(-23, -23); ctx.lineTo(-23, 25);
            ctx.moveTo(23, -23); ctx.lineTo(23, 25);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, 27, 8.5, 0, Math.PI * 2);
            ctx.fillStyle = '#d3cbb8';
            ctx.fill();
            MAP_CONFIG.village.houses.forEach((h) => {
              ctx.fillStyle = '#85583f';
              ctx.fillRect(h.x - 3.8, h.z - 3.3, 7.6, 6.6);
            });
            CONFIG.shops.forEach((sh) => {
              ctx.fillStyle = '#f0c965';
              ctx.fillRect(sh.x - 3, sh.z - 2.6, 6, 5.2);
            });
            ctx.beginPath();
            ctx.arc(0, 0, CONFIG.world.safeVillageRadius, 0, Math.PI * 2);
            ctx.setLineDash([2.5, 2.2]);
            ctx.lineWidth = 1.6 / k;
            ctx.strokeStyle = 'rgba(126, 227, 155, 0.72)';
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Penanda kios & petak lahan pertanian (022)
          if (window.Farm) {
            const st = window.Farm.stall && window.Farm.stall();
            if (st && st.position) {
              ctx.beginPath();
              ctx.arc(st.position.x, st.position.z, 4.6 / k, 0, Math.PI * 2);
              ctx.fillStyle = '#67d17e';
              ctx.fill();
              ctx.lineWidth = 1.4 / k;
              ctx.strokeStyle = '#14100a';
              ctx.stroke();
            }
            const plots = (window.Farm.plots && window.Farm.plots()) || [];
            plots.forEach((o) => {
              if (!o || !o.d) return;
              ctx.fillStyle = o.d.crop ? (o.d.g >= 1 ? '#f5d88b' : '#5cae48') : '#754b2c';
              ctx.fillRect(o.d.x - 1.6, o.d.z - 1.6, 3.2, 3.2);
            });
          }

          ctx.restore();

          // Garis bantu radar perunggu ganda + 12 tick kompas putar
          ctx.save();
          ctx.strokeStyle = 'rgba(245, 216, 139, 0.16)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(c, c, W * 0.34, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(245, 216, 139, 0.1)';
          ctx.beginPath();
          ctx.arc(c, c, W * 0.19, 0, Math.PI * 2);
          ctx.stroke();
          for (let i = 0; i < 12; i++) {
            const ang = yaw + (i * Math.PI) / 6;
            const len = i % 3 === 0 ? 11 : 6;
            ctx.strokeStyle = i === 0 ? 'rgba(245, 216, 139, 0.85)' : 'rgba(245, 216, 139, 0.34)';
            ctx.lineWidth = i % 3 === 0 ? 2 : 1.1;
            ctx.beginPath();
            ctx.moveTo(c + Math.sin(ang) * (c - 4), c - Math.cos(ang) * (c - 4));
            ctx.lineTo(c + Math.sin(ang) * (c - 4 - len), c - Math.cos(ang) * (c - 4 - len));
            ctx.stroke();
          }
          ctx.restore();

          // Titik musuh aktif
          (enemyMgr && enemyMgr.enemies ? enemyMgr.enemies : []).forEach((e) => {
            if (!e.alive) return;
            const q = toScreen(e.x, e.z);
            const dist = Math.hypot(q[0] - c, q[1] - c);
            if (dist > c - 10) return;
            ctx.beginPath();
            ctx.arc(q[0], q[1], 5.2, 0, Math.PI * 2);
            ctx.fillStyle = '#e84d3d';
            ctx.fill();
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = '#170f09';
            ctx.stroke();
          });

          // Penanda arah pemain di pusat minimap
          ctx.save();
          ctx.translate(c, c);
          ctx.beginPath();
          ctx.moveTo(0, -11);
          ctx.lineTo(8, 9);
          ctx.lineTo(0, 4.5);
          ctx.lineTo(-8, 9);
          ctx.closePath();
          ctx.fillStyle = '#fff5d8';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#5c3c12';
          ctx.stroke();
          ctx.restore();

          // Indikator arah Utara (U) selaras dengan kompas atas
          const nx = c + sn * (c - 20);
          const ny = c - cs * (c - 20);
          ctx.beginPath();
          ctx.arc(nx, ny, 14, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(18, 13, 8, 0.94)';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#f5d88b';
          ctx.stroke();
          ctx.font = '800 14px Cinzel, Georgia, serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#fff0c4';
          ctx.fillText('U', nx, ny + 0.5);
        },

        updateDebugPanel(fps, world, player, enemyMgr) {
          const fpsEl = document.getElementById('dbg-fps');
          fpsEl.textContent = `${Math.round(fps)} FPS`;
          fpsEl.className = `debug-val ${fps >= 45 ? 'good' : 'warn'}`;
          document.getElementById('dbg-rendered').textContent = String(world.stats.rendered);
          document.getElementById('dbg-culled').textContent = String(world.stats.culled);
          document.getElementById('dbg-chunks').textContent = `${world.stats.activeChunks} / ${world.stats.totalChunks}`;
          document.getElementById('dbg-draws').textContent = String(world.stats.drawCalls);
          document.getElementById('dbg-tris').textContent = world.stats.triangles.toLocaleString('id-ID');
          document.getElementById('dbg-pos').textContent = `${player.position.x.toFixed(0)}, ${player.position.z.toFixed(0)}`;
          document.getElementById('dbg-enemies').textContent = String(enemyMgr.getAliveCount());

          const canvas = document.getElementById('chunk-minimap');
          if (!canvas) return;
          const ctx = canvas.getContext('2d');
          const n = CONFIG.world.chunksPerSide, cell = canvas.width / n;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          for (let cz = 0; cz < n; cz++) {
            for (let cx = 0; cx < n; cx++) {
              const st = world.stats.chunkStates[cz * n + cx];
              ctx.fillStyle = st === 2 ? '#46c968' : st === 1 ? '#c99636' : '#2d251f';
              ctx.fillRect(cx * cell + 1, cz * cell + 1, cell - 2, cell - 2);
            }
          }
          const px = ((player.position.x + CONFIG.world.halfSize) / CONFIG.world.size) * canvas.width;
          const pz = ((player.position.z + CONFIG.world.halfSize) / CONFIG.world.size) * canvas.height;
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px, pz, 3.2, 0, Math.PI * 2); ctx.fill();
        }
      };