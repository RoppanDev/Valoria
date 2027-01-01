      /* =======================================================================
         Sinkronisasi Katalog Senjata, Perisai & Armor dari Studio Karakter (Update 2)
         Mendukung senjata melee + bow/panah (proyektil 3D) dan setup perisai.
         ======================================================================= */
      const ValoriaEquipment = (() => {
        const URL = './content/equipment/catalog.equipment.json';
        const STORE_KEY = 'valoria_equipment_catalog_v1';
        let catalog = null;
        let equippedShieldId = null;
        const arrows = [];
        let arrowLoopRunning = false;

        function parseHexColor(val, fallback) {
          if (typeof val === 'number' && Number.isFinite(val)) return val;
          if (typeof val === 'string') {
            const cleaned = val.trim().replace(/^#/, '').replace(/^0x/i, '');
            const num = parseInt(cleaned, 16);
            if (Number.isFinite(num)) return num;
          }
          return fallback;
        }

        function normalizeWeapon(w, idx) {
          const id = String((w && w.id) || `weapon_${idx + 1}`).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
          const name = String((w && w.name) || id).trim();
          const weaponType = (w && w.weaponType === 'bow') || /bow|panah|busur/i.test(id) ? 'bow' : 'melee';
          return {
            id,
            slot: Math.max(1, Number(w && w.slot) || (idx + 1)),
            name,
            shortName: String((w && w.shortName) || name.split(/\s+/).pop() || name).trim(),
            weaponType,
            projectileSpeed: weaponType === 'bow' ? Math.max(8, Math.min(60, Number(w && w.projectileSpeed) || 26)) : 0,
            price: Math.max(0, Math.round(Number(w && w.price) || 0)),
            damage: Math.max(1, Math.round(Number(w && w.damage) || 10)),
            range: Math.max(1.0, Math.min(40.0, Number(w && w.range) || (weaponType === 'bow' ? 18 : 2.4))),
            cooldown: Math.max(0.12, Math.min(2.5, Number(w && w.cooldown) || (weaponType === 'bow' ? 0.62 : 0.45))),
            staminaCost: Math.max(0, Math.round(Number(w && w.staminaCost) || 8)),
            sold: !(w && w.sold === false),
            attackAnim: w && w.attackAnim,
            starter: !!(w && w.starter),
            arcColor: parseHexColor(w && w.arcColor, 0xffe4a8),
            studioWeapon: String((w && w.studioWeapon) || (weaponType === 'bow' ? 'bow_hunter' : 'wooden')).trim(),
            cleave: !!(w && w.cleave),
            cleaveArc: Number.isFinite(Number(w && w.cleaveArc)) ? Number(w.cleaveArc) : 0.35,
            parryCritBonus: Math.max(0, Number(w && w.parryCritBonus) || 0),
            golemArmorPierce: Math.max(0, Number(w && w.golemArmorPierce) || 0),
            goblinBonus: Number.isFinite(Number(w && w.goblinBonus)) && Number(w.goblinBonus) > 0 ? Number(w.goblinBonus) : 1.0,
            desc: String((w && w.desc) || '').trim()
          };
        }

        function normalizeShield(s, idx) {
          const id = String((s && s.id) || `shield_${idx + 1}`).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
          const name = String((s && s.name) || id).trim();
          return {
            id,
            name,
            studioShield: String((s && s.studioShield) || id).trim(),
            price: Math.max(0, Math.round(Number(s && s.price) || 0)),
            defense: Math.max(0, Math.round(Number(s && s.defense) || 0)),
            blockReduction: Math.max(0, Math.min(95, Math.round(Number(s && s.blockReduction) || 70))),
            maxHpBonus: Math.max(0, Math.round(Number(s && s.maxHpBonus) || 0)),
            sold: !(s && s.sold === false),
            desc: String((s && s.desc) || '').trim()
          };
        }

        function spawnArrow(game, weapon, attack) {
          const scene = game && game.world && game.world.scene;
          if (!scene || typeof THREE === 'undefined') return;
          const grp = new THREE.Group();
          const shaft = new THREE.Mesh(
            new THREE.CylinderGeometry(0.02, 0.02, 0.95, 6),
            new THREE.MeshBasicMaterial({ color: 0xc29b61 })
          );
          shaft.rotation.x = Math.PI / 2;
          const tip = new THREE.Mesh(
            new THREE.ConeGeometry(0.05, 0.16, 5),
            new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
          );
          tip.rotation.x = Math.PI / 2;
          tip.position.z = 0.54;
          const glow = new THREE.Mesh(
            new THREE.BoxGeometry(0.08, 0.08, 0.25),
            new THREE.MeshBasicMaterial({ color: weapon.arcColor || 0xfde68a, transparent: true, opacity: 0.75 })
          );
          glow.position.z = -0.35;
          grp.add(shaft, tip, glow);

          const dirX = attack.dirX || Math.sin(game.player.facingYaw);
          const dirZ = attack.dirZ || Math.cos(game.player.facingYaw);
          const startPos = new THREE.Vector3(
            game.player.position.x + dirX * 0.7,
            game.player.position.y + 1.25,
            game.player.position.z + dirZ * 0.7
          );
          grp.position.copy(startPos);
          grp.rotation.y = Math.atan2(dirX, dirZ);
          scene.add(grp);

          arrows.push({
            mesh: grp,
            dirX,
            dirZ,
            speed: weapon.projectileSpeed || 26,
            dist: 0,
            maxDist: weapon.range || 18,
            damage: attack.damage,
            isBuffed: attack.isBuffed,
            critBonus: attack.critBonus || 0,
            golemArmorPierce: attack.golemArmorPierce || 0,
            color: weapon.arcColor || 0xfde68a,
            game
          });
          if (!arrowLoopRunning) {
            arrowLoopRunning = true;
            let last = performance.now();
            const step = (now) => {
              const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
              last = now;
              for (let i = arrows.length - 1; i >= 0; i--) {
                const a = arrows[i];
                const move = a.speed * dt;
                a.mesh.position.x += a.dirX * move;
                a.mesh.position.z += a.dirZ * move;
                a.dist += move;
                let hit = false;
                const mgr = a.game && a.game.enemyMgr;
                if (mgr && Array.isArray(mgr.enemies)) {
                  for (let j = 0; j < mgr.enemies.length; j++) {
                    const e = mgr.enemies[j];
                    if (!e || !e.alive) continue;
                    const dx = e.x - a.mesh.position.x;
                    const dz = e.z - a.mesh.position.z;
                    if (dx * dx + dz * dz < 1.25) {
                      hit = true;
                      a.game.pendingAttack = {
                        origin: new THREE.Vector3(a.mesh.position.x - a.dirX * 0.4, a.mesh.position.y - 1.0, a.mesh.position.z - a.dirZ * 0.4),
                        dirX: a.dirX, dirZ: a.dirZ, range: 2.2, damage: a.damage, isBuffed: a.isBuffed,
                        cleave: false, critBonus: a.critBonus, golemArmorPierce: a.golemArmorPierce
                      };
                      a.game._applyPendingAttack();
                      break;
                    }
                  }
                }
                if (hit || a.dist >= a.maxDist) {
                  if (a.mesh.parent) a.mesh.parent.remove(a.mesh);
                  arrows.splice(i, 1);
                }
              }
              if (arrows.length > 0) requestAnimationFrame(step);
              else arrowLoopRunning = false;
            };
            requestAnimationFrame(step);
          }
        }

        function patchBowAttack() {
          const game = window.valoriaGame || window.__valoriaGame;
          if (!game || game.__bowAttackPatched || typeof game._performAttack !== 'function') return;
          const origPerform = game._performAttack.bind(game);
          game._performAttack = () => {
            const p = game.player;
            const w = p && p.equippedWeapon;
            if (w && w.weaponType === 'bow') {
              const attack = p.triggerAttack();
              if (!attack) return;
              game.pendingAttack = null;
              // panah keluar saat tali dilepas di animasi
              setTimeout(() => { if (p.hp > 0) spawnArrow(game, w, attack); }, p.swingDuration * 640);
              return;
            }
            return origPerform();
          };
          game.__bowAttackPatched = true;
        }

        function applyCatalog(next) {
          if (!next || next.valoriaEquipment !== 1) return false;
          catalog = next;
          if (window.ValoriaBow) {
            window.ValoriaBow.setBows(next.bows);
            const bpCat = window.CharImport && window.CharImport.getCatalog && window.CharImport.getCatalog();
            if (bpCat) Object.keys(bpCat.weapons).forEach((id) => { if (window.ValoriaBow.get(id)) bpCat.weapons[id].label = window.ValoriaBow.get(id).name; });
          }
          try { localStorage.setItem(STORE_KEY, JSON.stringify(next)); } catch (e) {}

          if (Array.isArray(next.weapons) && next.weapons.length > 0 && Array.isArray(CONFIG.weapons)) {
            const normalized = next.weapons.map(normalizeWeapon);
            CONFIG.weapons.splice(0, CONFIG.weapons.length, ...normalized);
            const map = {};
            normalized.forEach((w) => {
              if (w.studioWeapon) map[w.id] = w.studioWeapon;
            });
            window.__valoriaWeaponMap = map;

            const game = window.valoriaGame || window.__valoriaGame;
            const p = game && game.player;
            if (p) {
              p.weaponLevels = p.weaponLevels || {};
              normalized.forEach((w) => {
                if (typeof p.weaponLevels[w.id] !== 'number') p.weaponLevels[w.id] = 0;
                if (w.starter) p.ownedWeapons.add(w.id);
              });
              if (p.senjataTertunda && p.ownedWeapons.has(p.senjataTertunda) && CONFIG.weapons.some((w) => w.id === p.senjataTertunda)) {
                p.equipWeapon(p.senjataTertunda, true);
                p.senjataTertunda = null;
              }
              if (!CONFIG.weapons.some((w) => w.id === p.equippedWeaponId)) {
                const fallback = normalized.find((w) => p.ownedWeapons.has(w.id)) || normalized[0];
                if (fallback) {
                  p.ownedWeapons.add(fallback.id);
                  p.equipWeapon(fallback.id, true);
                }
              }
              if (typeof UI !== 'undefined') {
                if (UI.updateHUD) UI.updateHUD(p, game.enemyMgr);
                if (UI.renderWeaponBar && game._selectWeaponSlot) UI.renderWeaponBar(p, (n) => game._selectWeaponSlot(n));
              }
            }
          }
          if (Array.isArray(next.shields)) {
            catalog.shields = next.shields.map(normalizeShield);
          }
          patchBowAttack();
          return true;
        }

        function patchCharImportDefense() {
          if (!window.CharImport || window.CharImport.__eqPatched) return;
          const origGetDef = window.CharImport.getDefense;
          if (typeof origGetDef !== 'function') return;
          window.CharImport.getDefense = (p) => {
            const stats = catalog && catalog.armorStats;
            let total = 0;
            const lo = window.CharImport.getLoadout ? window.CharImport.getLoadout(p) : null;
            const cat = window.CharImport.getCatalog ? window.CharImport.getCatalog() : null;
            if (!lo) {
              total = origGetDef(p);
            } else {
              const slots = ['head', 'torso', 'shoulders', 'arms', 'legs', 'boots', 'cape'];
              slots.forEach((slot) => {
                const id = lo[slot];
                if (!id || id === 'none' || id === 'bare' || id === 'shorts' || id === 'bare_wraps' || id === 'wraps') return;
                const override = stats && stats[`${slot}:${id}`];
                if (override && Number.isFinite(Number(override.defense))) {
                  total += Math.max(0, Number(override.defense));
                  return;
                }
                const item = cat && cat[slot] && cat[slot][id];
                if (item && Number.isFinite(item.defense)) total += Math.max(0, item.defense);
              });
            }
            // Tambah DEF dari perisai yang sedang dipakai (bila ada di catalog.shields)
            if (catalog && Array.isArray(catalog.shields) && lo && lo.shield && lo.shield !== 'none') {
              const sh = getShield(p.equippedShieldId) || catalog.shields.find((x) => x.studioShield === lo.shield);
              if (sh) total += Math.max(0, Number(sh.defense) || 0);
            }
            return Math.round(total);
          };
          window.CharImport.__eqPatched = true;
        }

        function equipShield(id) {
          const sh = getShield(id);
          const game = window.valoriaGame || window.__valoriaGame;
          const p = game && game.player;
          if (!sh || !p) return false;
          equippedShieldId = p.equippedShieldId = sh.id;
          // Bonus HP hanya dari perisai yang sedang dipakai
          p.maxHp += sh.maxHpBonus - (p.shieldHp || 0);
          p.shieldHp = sh.maxHpBonus;
          p.hp = Math.min(p.hp, p.maxHp);
          if (window.CharImport && window.CharImport.setPart) window.CharImport.setPart(p, 'shield', sh.studioShield || sh.id);
          if (typeof UI !== 'undefined' && UI.updateHUD) UI.updateHUD(p, game.enemyMgr);
          return true;
        }

        function getShield(id) {
          return (catalog && Array.isArray(catalog.shields) && catalog.shields.find((x) => x.id === id)) || null;
        }

        function renderShields(list, player, refresh) {
          const game = window.valoriaGame || window.__valoriaGame;
          const owned = player.ownedShields || (player.ownedShields = []);
          ((catalog && catalog.shields) || []).forEach((s) => {
            const has = owned.includes(s.id), used = player.equippedShieldId === s.id;
            if (s.sold === false && !has) return;
            const item = document.createElement('div'); item.className = 'shop-item';
            const text = used ? 'Dipakai' : has ? 'Pakai' : `${s.price} Gold`;
            const off = used || (!has && player.gold < s.price);
            item.innerHTML = `<div class="shop-item-info"><span class="shop-item-name">🛡 ${s.name} <small style="color:var(--accent-gold); font-weight:600;">(+${s.defense} DEF)</small></span><span class="shop-item-desc">${s.desc} · Tangkis ${s.blockReduction}% · +${s.maxHpBonus} HP</span></div><button class="shop-btn${used ? ' equipped' : has ? ' secondary' : ''}" ${off ? 'disabled' : ''}>${text}</button>`;
            item.querySelector('button').addEventListener('click', () => {
              if (!owned.includes(s.id)) {
                if (player.gold < s.price) return;
                player.gold -= s.price; owned.push(s.id);
                if (typeof SoundEngine !== 'undefined') SoundEngine.buy();
              }
              equipShield(s.id);
              if (game) game._saveProgress();
              refresh();
            });
            list.appendChild(item);
          });
        }

        async function load() {
          try {
            const cached = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
            if (cached && cached.valoriaEquipment === 1) applyCatalog(cached);
          } catch (e) {}
          try {
            const res = await fetch(URL, { cache: 'no-store' });
            if (res.ok) {
              const data = await res.json();
              applyCatalog(data);
            }
          } catch (e) {
            console.info('Katalog equipment proyek belum terbaca, memakai data lokal/bawaan.');
          }
          patchCharImportDefense();
          patchBowAttack();
        }

        function init() {
          setTimeout(load, 80);
          setTimeout(patchCharImportDefense, 400);
          setTimeout(patchBowAttack, 500);
        }

        return {
          init,
          load,
          applyCatalog,
          equipShield,
          getShield,
          renderShields,
          getCatalog: () => catalog,
          getShields: () => (catalog && Array.isArray(catalog.shields) ? catalog.shields : [])
        };
      })();
      window.ValoriaEquipment = ValoriaEquipment;
      window.addEventListener('DOMContentLoaded', () => setTimeout(ValoriaEquipment.init, 0));
