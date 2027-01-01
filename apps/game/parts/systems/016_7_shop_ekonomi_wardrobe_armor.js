      /* =======================================================================
         7. Shop & Ekonomi, Wardrobe Armor Modular & UI Manager
         ======================================================================= */
      const UI = {
        getWeaponIconSvg(id) {
          if (id === 'wooden_sword') return `<svg class="slot-icon" viewBox="0 0 36 36"><path d="M27 7l2 2-12 12-2-2L27 7z" fill="#c9a36f" stroke="#523620" stroke-width="1.5"/><path d="M12 18l6 6-2 2-6-6 2-2z" fill="#694628"/><path d="M11 23l2 2-5 5-2-2 5-5z" fill="#8c623d"/></svg>`;
          if (id === 'iron_dagger') return `<svg class="slot-icon" viewBox="0 0 36 36"><path d="M26 10l-9 11-3-3 12-8z" fill="#e6f2ff" stroke="#506275" stroke-width="1.4"/><path d="M11 19l6 6-2 2-6-6 2-2z" fill="#d4a442"/><path d="M11 23l2 2-4 4-2-2 4-4z" fill="#3a2f2a"/></svg>`;
          if (id === 'knight_sword') return `<svg class="slot-icon" viewBox="0 0 36 36"><path d="M29 5l2 2-14 14-2-2L29 5z" fill="#ebf3fa" stroke="#5a6e82" stroke-width="1.4"/><path d="M11 17l8 8-2 2-8-8 2-2z" fill="#e8bd52" stroke="#7d5918" stroke-width="1.2"/><path d="M10 24l2 2-5 5-2-2 5-5z" fill="#2c4a80"/></svg>`;
          return `<svg class="slot-icon" viewBox="0 0 36 36"><path d="M8 28L26 10" stroke="#784f2c" stroke-width="3.2" stroke-linecap="round"/><path d="M18 9c4-1 8 1 9 5-4 1-6 3-7 7-3-3-3-8-2-12z" fill="#cfd8e0" stroke="#454f59" stroke-width="1.3"/><path d="M27 18c1 4-1 8-5 9-1-4-3-6-7-7 3-3 8-3 12-2z" fill="#e6eef5" stroke="#454f59" stroke-width="1.3"/></svg>`;
        },

        showToast(msg, type = 'info') {
          const box = document.getElementById('toast-container');
          if (!box) return;
          while (box.children.length >= 3) box.firstElementChild.remove();
          const el = document.createElement('div');
          el.className = `toast ${type}`;
          el.textContent = msg;
          box.appendChild(el);
          setTimeout(() => el.remove(), 2450);
        },

        pushLoot(name, qty = 1, opts = {}) {
          const feed = document.getElementById('loot-feed');
          if (!feed) {
            const sign = qty > 0 ? `+${qty}` : `${qty}`;
            this.showToast(`${name} ${sign}`, qty < 0 ? 'info' : 'success');
            return;
          }
          const maxItems = window.innerWidth <= 900 ? 4 : 5;
          while (feed.children.length >= maxItems) {
            const oldest = feed.firstElementChild;
            if (!oldest) break;
            oldest.remove();
          }
          const kind = opts.kind || (qty < 0 ? 'use' : 'gold');
          const el = document.createElement('div');
          el.className = `loot-item loot-${kind}`;

          const ico = document.createElement('span');
          ico.className = 'loot-ico';
          ico.textContent = opts.icon || (kind === 'gold' ? '🪙' : kind === 'crop' ? '🌾' : kind === 'buy' ? '🛍' : kind === 'forge' ? '🔨' : '✦');

          const meta = document.createElement('div');
          meta.className = 'loot-meta';
          const title = document.createElement('span');
          title.className = 'loot-name';
          title.textContent = String(name || 'Item');
          meta.appendChild(title);
          if (opts.note) {
            const note = document.createElement('span');
            note.className = 'loot-note';
            note.textContent = String(opts.note);
            meta.appendChild(note);
          }

          const badge = document.createElement('span');
          badge.className = 'loot-qty';
          const num = Number(qty);
          if (opts.qtyText) badge.textContent = String(opts.qtyText);
          else if (kind === 'gold' || kind === 'spend') badge.textContent = `${num > 0 ? '+' : ''}${num} G`;
          else badge.textContent = `${num > 0 ? '+' : ''}${num}`;

          el.append(ico, meta, badge);
          feed.appendChild(el);
          setTimeout(() => el.classList.add('is-leaving'), 3200);
          setTimeout(() => el.remove(), 3600);
        },

        spawnFloatingText(text, worldPos, camera, cls = 'dmg') {
          const overlay = document.getElementById('world-overlay');
          const v = worldPos.clone().project(camera);
          if (v.z > 1 || v.z < -1) return;
          const el = document.createElement('div');
          el.className = `floating-text ${cls}`; el.textContent = text;
          el.style.left = `${(v.x * 0.5 + 0.5) * window.innerWidth}px`;
          el.style.top = `${(-v.y * 0.5 + 0.5) * window.innerHeight}px`;
          overlay.appendChild(el);
          setTimeout(() => el.remove(), 960);
        },

        hotbar(player) {
          if (!this._hot) {
            try { this._hot = JSON.parse(localStorage.getItem('valoria_hotbar_v1')); } catch (e) {}
            if (!Array.isArray(this._hot)) {
              this._hot = [null, null, null, null];
              CONFIG.weapons.forEach((w) => { if (player.ownedWeapons.has(w.id)) this._hot[w.slot - 1] = w.id; });
            }
          }
          for (let i = 0; i < 4; i++) if (!this._hot[i] || !player.ownedWeapons.has(this._hot[i])) this._hot[i] = null;
          return this._hot;
        },

        renderWeaponBar(player, onSelectSlot) {
          const bar = document.getElementById('weapon-bar'), g = window.valoriaGame || window.__valoriaGame;
          if (!g) setTimeout(() => this.renderWeaponBar(player, onSelectSlot), 500);
          bar.innerHTML = '';
          this.hotbar(player).forEach((id, i) => {
            const slot = document.createElement('button');
            slot.type = 'button';
            slot.className = `weapon-slot${id && player.equippedWeaponId === id ? ' active' : ''}${id ? '' : ' locked'}`;
            const w = CONFIG.weapons.find((x) => x.id === id);
            slot.title = `${w ? w.shortName : 'Kosong'} · Tombol ${i + 1}`;
            slot.setAttribute('aria-label', slot.title);
            const url = w && g && g._ikonSenjata ? g._ikonSenjata(id) : '';
            slot.innerHTML = url ? `<img src="${url}" alt="" style="width:85%;height:85%;pointer-events:none">` : (w ? this.getWeaponIconSvg(id) : '');
            slot.addEventListener('click', () => onSelectSlot(i + 1));
            bar.appendChild(slot);
          });
        },

        renderShop(player, onBuyOrEquipWeapon, onBuyResource, activeShop) {
          document.getElementById('shop-gold').textContent = String(player.gold);
          const titleEl = document.getElementById('shop-modal-title');
          const subEl = document.getElementById('shop-modal-sub');
          const badgeEl = document.getElementById('shop-npc-badge');
          const textEl = document.getElementById('shop-npc-text');
          if (activeShop && titleEl && subEl && badgeEl && textEl) {
            titleEl.textContent = activeShop.name;
            subEl.textContent = `${activeShop.npcName} (${activeShop.npcRole}) · Area Aman Desa Valoria`;
            badgeEl.textContent = activeShop.npcName;
            textEl.textContent = activeShop.greeting;
          }

          const wList = document.getElementById('shop-weapons-list');
          wList.innerHTML = '';
          const isBram = !activeShop || activeShop.id === 'blacksmith';
          wList.parentElement.style.display = isBram ? '' : 'none';
          const rList = document.getElementById('shop-resources-list');
          rList.parentElement.style.display = '';
          CONFIG.weapons.forEach((w) => {
            if (!isBram) return;
            const owned = player.ownedWeapons.has(w.id);
            if (w.sold === false && !owned) return;
            const equipped = player.equippedWeaponId === w.id;
            const item = document.createElement('div'); item.className = 'shop-item';
            let btnClass = 'shop-btn', btnText = `${w.price} Gold`, disabled = !owned && player.gold < w.price;
            if (equipped) { btnClass = 'shop-btn equipped'; btnText = 'Dipakai'; disabled = true; }
            else if (owned) { btnClass = 'shop-btn secondary'; btnText = 'Pakai'; disabled = false; }
            item.innerHTML = `<div class="shop-item-info"><span class="shop-item-name">${w.name} <small style="color:var(--accent-gold); font-weight:600;">(${w.damage} DMG)</small></span><span class="shop-item-desc">${w.desc} · Jangkauan ${w.range}m · CD ${w.cooldown}d</span></div><button class="${btnClass}" ${disabled ? 'disabled' : ''}>${btnText}</button>`;
            item.querySelector('button').addEventListener('click', () => onBuyOrEquipWeapon(w));
            wList.appendChild(item);
          });
          if (isBram) {
            const weapon = CONFIG.weapons.find((w) => w.id === player.equippedWeaponId);
            const level = player.weaponLevels?.[weapon.id] || 0;
            const forgeCost = 40 * (level + 1);
            const forge = document.createElement('div'); forge.className = 'shop-item';
            forge.innerHTML = `<div class="shop-item-info"><span class="shop-item-name">Tempa ${weapon.name} · +${level}/5</span><span class="shop-item-desc">Tambah +4 DMG permanen setiap tingkat. Biaya tempa: ${forgeCost} Gold.</span></div><button class="shop-btn" ${level >= 5 || player.gold < forgeCost ? 'disabled' : ''}>${level >= 5 ? 'Maks +5' : `Tempa +${level + 1}`}</button>`;
            forge.querySelector('button').addEventListener('click', () => { if (level >= 5 || player.gold < forgeCost) return; player.gold -= forgeCost; player.weaponLevels[weapon.id] = level + 1; SoundEngine.buy(); UI.pushLoot(`${weapon.name} +${level + 1}`, 1, { kind: 'forge', icon: '🔨', note: `Tempa · -${forgeCost} G` }); if (window.__valoriaGame) window.__valoriaGame._saveProgress(); UI.renderShop(player, onBuyOrEquipWeapon, onBuyResource, activeShop); UI.updateHUD(player, window.__valoriaGame?.enemyMgr); });
            wList.appendChild(forge);
          }

          if (isBram && window.ValoriaEquipment) window.ValoriaEquipment.renderShields(wList, player, () => this.renderShop(player, onBuyOrEquipWeapon, onBuyResource, activeShop));

          rList.innerHTML = '';
          CONFIG.resources.filter((r) => isBram ? r.id === 'leather_shield' : r.id !== 'leather_shield').forEach((r) => {
            const item = document.createElement('div'); item.className = 'shop-item';
            let extra = '', btnText = `${r.price} Gold`, disabled = player.gold < r.price;
            if (r.id === 'leather_shield') {
              extra = ` (${player.shieldPurchases}/${r.maxPurchases})`;
              if (player.shieldPurchases >= r.maxPurchases) { btnText = 'Maks (3/3)'; disabled = true; }
            }
            item.innerHTML = `<div class="shop-item-info"><span class="shop-item-name">${r.name}${extra}</span><span class="shop-item-desc">${r.desc}</span></div><button class="shop-btn" ${disabled ? 'disabled' : ''}>${btnText}</button>`;
            item.querySelector('button').addEventListener('click', () => onBuyResource(r));
            rList.appendChild(item);
          });
        },

        updateHUD(player, enemyMgr) {
          UI.updateGta(player, enemyMgr);
          document.getElementById('hud-gold').textContent = String(player.gold);
          const hpPct = clamp((player.hp / player.maxHp) * 100, 0, 100);
          document.getElementById('hp-text').textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
          const hpFillEl = document.getElementById('hp-fill');
          hpFillEl.style.setProperty('--progress', hpPct);
          hpFillEl.style.setProperty('--progress-angle', `${hpPct * 3.6}deg`);
          const stPct = clamp((player.stamina / player.maxStamina) * 100, 0, 100);
          document.getElementById('stamina-text').textContent = `${Math.round(stPct)}%`;
          const staminaFillEl = document.getElementById('stamina-fill');
          staminaFillEl.style.setProperty('--progress', stPct);
          staminaFillEl.style.setProperty('--progress-angle', `${stPct * 3.6}deg`);
          staminaFillEl.classList.toggle('sprinting', Boolean(player.isSprinting));
          staminaFillEl.classList.toggle('blocking', Boolean(player.isBlocking));
          staminaFillEl.classList.toggle('guard-broken', player.guardBreakTimer > 0);
          const touchSprintBtn = document.getElementById('btn-touch-sprint');
          if (touchSprintBtn) { touchSprintBtn.classList.toggle('active', Boolean(player.sprintToggle)); touchSprintBtn.setAttribute('aria-pressed', player.sprintToggle ? 'true' : 'false'); }
          const touchBlockBtn = document.getElementById('btn-touch-block');
          if (touchBlockBtn) { touchBlockBtn.classList.toggle('active', Boolean(player.isBlocking)); touchBlockBtn.setAttribute('aria-pressed', player.isBlocking ? 'true' : 'false'); }

          document.querySelectorAll('.pip').forEach((pip, idx) => { pip.classList.toggle('filled', idx < player.shieldPurchases); });
          const buffBox = document.getElementById('buff-container');
          buffBox.innerHTML = player.whetstoneTimer > 0 ? `<span class="buff-pill">+20% DMG · ${Math.ceil(player.whetstoneTimer)}d</span>` : '';

          const dVillage = distXZ(player.position.x, player.position.z, 0, 0);
          const strip = document.getElementById('compass-strip');
          if (strip) {
            strip.innerHTML = '';
            const items = [
              { label: 'U', angle: Math.PI, cls: 'cardinal' },
              { label: 'T', angle: Math.PI * 0.5, cls: 'cardinal' },
              { label: 'S', angle: 0, cls: 'cardinal' },
              { label: 'B', angle: -Math.PI * 0.5, cls: 'cardinal' }
            ];
            if (dVillage > 16) items.push({ label: '⌂', angle: Math.atan2(-player.position.x, -player.position.z), cls: 'marker-village' });
            const nearest = enemyMgr.getNearestAlive(player.position.x, player.position.z);
            if (nearest && distXZ(player.position.x, player.position.z, nearest.x, nearest.z) < 42) {
              items.push({ label: '✦', angle: Math.atan2(nearest.x - player.position.x, nearest.z - player.position.z), cls: 'marker-enemy' });
            }
            const viewYaw = player.camYaw + Math.PI;
            items.forEach((it) => {
              let diff = it.angle - viewYaw;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              if (Math.abs(diff) > 1.25) return;
              const pct = 50 - (diff / 1.25) * 48;
              const span = document.createElement('span');
              span.className = `compass-tick ${it.cls}`; span.style.left = `${pct}%`; span.textContent = it.label; strip.appendChild(span);
            });
          }
        },

