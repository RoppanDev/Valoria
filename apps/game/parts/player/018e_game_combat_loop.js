        _selectWeaponSlot(nomor) {
          const id = UI.hotbar(this.player)[nomor - 1], w = CONFIG.weapons.find((x) => x.id === id);
          if (!w) return;
          this._pakaiSenjata(w.id);
          UI.renderWeaponBar(this.player, (n) => this._selectWeaponSlot(n));
        }

        _pakaiSenjata(weaponId) {
          const weapon = CONFIG.weapons.find((w) => w.id === weaponId);
          if (!weapon) return;
          if (!this.player.ownedWeapons.has(weapon.id)) { SoundEngine.error(); UI.showToast(`${weapon.name} belum dimiliki (${weapon.price} Gold)`, 'error'); return; }
          if (this.player.equippedWeaponId !== weapon.id) {
            this.player.equipWeapon(weapon.id);
            UI.renderWeaponBar(this.player, (s) => this._selectWeaponSlot(s));
            UI.showToast(`Senjata diganti: ${weapon.name}`);
          }
        }

        _handleShopWeapon(weapon) {
          if (this.player.ownedWeapons.has(weapon.id)) {
            this.player.equipWeapon(weapon.id);
            UI.showToast(`Memakai ${weapon.name}`, 'success');
          } else {
            if (this.player.gold < weapon.price) { SoundEngine.error(); UI.showToast('Gold tidak cukup!', 'error'); return; }
            this.player.gold -= weapon.price;
            this.player.ownedWeapons.add(weapon.id);
            this.player.equipWeapon(weapon.id, true);
            const hot = UI.hotbar(this.player), kosong = hot.findIndex((x, i) => i < 4 && !x);
            if (kosong >= 0) { hot[kosong] = weapon.id; try { localStorage.setItem('valoria_hotbar_v1', JSON.stringify(hot)); } catch (e) {} }
            SoundEngine.buy();
            UI.pushLoot(weapon.name, 1, { kind: 'buy', icon: '⚔', note: `Dibeli · -${weapon.price} G` });
          }
          this._saveProgress();
          UI.renderShop(this.player, (w) => this._handleShopWeapon(w), (r) => this._handleShopResource(r), this.activeShop);
          UI.renderWeaponBar(this.player, (s) => this._selectWeaponSlot(s));
          UI.updateHUD(this.player, this.enemyMgr);
        }

        _handleShopResource(res) {
          if (!res) return;
          if (res.id === 'leather_shield' && this.player.shieldPurchases >= res.maxPurchases) return;
          if (this.player.gold < res.price) { SoundEngine.error(); UI.showToast('Gold tidak cukup!', 'error'); return; }
          if (['red_potion', 'bread', 'water', 'whetstone'].includes(res.id)) {
            this.player.gold -= res.price;
            this.player.inv[res.id] = (this.player.inv[res.id] || 0) + 1;
            SoundEngine.buy(); UI.pushLoot(res.name, 1, { kind: 'buy', icon: ({ red_potion: '🧪', bread: '🍞', water: '💧', whetstone: '✨' }[res.id] || '📦'), note: `Dibeli · -${res.price} G` });
          } else if (res.id === 'leather_shield') {
            this.player.gold -= res.price; this.player.shieldPurchases++; this.player.maxHp += res.maxHpBonus;
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + res.maxHpBonus);
            SoundEngine.buy(); UI.pushLoot('Perisai Kulit', 1, { kind: 'buy', icon: '🛡', note: `+${res.maxHpBonus} Max HP · -${res.price} G` });
          } else return;
          this._saveProgress();
          UI.renderShop(this.player, (w) => this._handleShopWeapon(w), (r) => this._handleShopResource(r), this.activeShop);
          UI.updateHUD(this.player, this.enemyMgr);
        }

        _performAttack() {
          const attack = this.player.triggerAttack();
          if (!attack) return;
          this.pendingAttack = attack;
        }

        _applyPendingAttack() {
          if (!this.pendingAttack) return;
          const attack = this.pendingAttack; this.pendingAttack = null;
          this.enemyMgr.applyPlayerAttack(attack,
            (enemy, dmg, isBuffed, crit) => { UI.spawnFloatingText(`${crit ? 'CRIT ' : ''}-${dmg}`, new THREE.Vector3(enemy.x, enemy.y + 1.8, enemy.z), this.world.camera, crit ? 'parry' : (isBuffed ? 'buff-dmg' : 'dmg')); },
            (enemy, goldReward) => { this.player.kills++; this.player.gold += goldReward; this.player.totalGoldEarned += goldReward; SoundEngine.coin(); UI.spawnFloatingText(`+${goldReward} G`, new THREE.Vector3(enemy.x, enemy.y + 2.25, enemy.z), this.world.camera, 'gold'); UI.pushLoot('Gold', goldReward, { kind: 'gold', icon: '🪙', note: (enemy && enemy.name) || 'Monster gugur' }); }
          );
          this._saveProgress();
        }

        _checkDeath() {
          if (this.player.hp > 0 || this.state === 'dead') return;
          this.state = 'dead'; this._saveProgress();
          if (document.pointerLockElement === this.canvas) document.exitPointerLock();
          document.getElementById('death-kills').textContent = String(this.player.kills);
          document.getElementById('death-gold').textContent = String(this.player.totalGoldEarned);
          document.getElementById('death-weapons').textContent = `${this.player.ownedWeapons.size} / ${CONFIG.weapons.length}`;
          document.getElementById('death-modal').classList.add('open');
        }

        respawnPlayer() {
          document.getElementById('death-modal').classList.remove('open');
          this.player.resetToVillageSpawn();
          this.player.hunger = 100; this.player.thirst = 100;
          this.state = 'playing';
          UI.updateHUD(this.player, this.enemyMgr);
          UI.showToast('Anda bangkit kembali di Desa Valoria.', 'success');
        }

        _readMovementInput() {
          let mx = this.touchState.joyX, mz = this.touchState.joyY;
          if (this.input.keys.has('KeyA') || this.input.keys.has('ArrowLeft')) mx -= 1;
          if (this.input.keys.has('KeyD') || this.input.keys.has('ArrowRight')) mx += 1;
          if (this.input.keys.has('KeyW') || this.input.keys.has('ArrowUp')) mz -= 1;
          if (this.input.keys.has('KeyS') || this.input.keys.has('ArrowDown')) mz += 1;
          this.input.moveX = mx; this.input.moveZ = mz;
          this.input.sprint = this.input.keys.has('ShiftLeft') || this.input.keys.has('ShiftRight');
        }

        _checkShopProximity() {
          let daftar = CONFIG.shops;
          if (window.VALORIA_NPC_ENT) {
            const p = this.player.position;
            let sapa = '', dekat = 6;
            daftar = [];
            window.VALORIA_NPC_ENT.forEach(({ e, mesh }) => {
              const x = e.pos[0], z = e.pos[2], jarak = Math.hypot(p.x - x, p.z - z);
              const shop = CONFIG.shops.find((c) => 'npc_' + c.id === e.assetId);
              if (shop) daftar.push({ ...shop, x, z, rotY: 0, interactOffsetZ: 0 });
              if (mesh) {
                const tuju = jarak < 6 ? Math.atan2(p.x - x, p.z - z) : (e.rot ? e.rot[1] : 0);
                mesh.rotation.y += Math.atan2(Math.sin(tuju - mesh.rotation.y), Math.cos(tuju - mesh.rotation.y)) * 0.1;
              }
              if (jarak < dekat) {
                dekat = jarak;
                sapa = shop ? shop.npcName + ': ' + shop.greeting : (e.name || 'Penjaga') + ': ' + ((e.meta && e.meta.greeting) || 'Halo! Hati-hati di luar sana.');
              }
            });
            let el = document.getElementById('npc-sapa');
            if (!el) {
              el = document.createElement('div');
              el.id = 'npc-sapa';
              el.style.cssText = 'position:fixed;left:50%;bottom:190px;transform:translateX(-50%);z-index:50;max-width:80vw;padding:10px 16px;border-radius:10px;background:rgba(15,20,28,.85);color:#fff;pointer-events:none';
              document.body.appendChild(el);
            }
            if (el.textContent !== sapa) el.textContent = sapa;
            el.style.display = sapa && this.state === 'playing' ? 'block' : 'none';
          }
          let nearestShop = null, bestDist = CONFIG.player.shopInteractRadius;
          daftar.forEach((shop) => {
            const offset = shop.interactOffsetZ || 0;
            const ix = shop.x + Math.sin(shop.rotY || 0) * offset;
            const iz = shop.z + Math.cos(shop.rotY || 0) * offset;
            const d = distXZ(this.player.position.x, this.player.position.z, ix, iz);
            if (d <= bestDist) { bestDist = d; nearestShop = shop; }
          });
          this.activeShop = nearestShop;
          const prompt = document.getElementById('interact-prompt');
          const touchShopBtn = document.getElementById('btn-touch-shop');
          if (nearestShop && this.state === 'playing') {
            const teksToko = `Tukar Gold — ${nearestShop.name} (${nearestShop.npcName})`;
            const elToko = document.getElementById('interact-text');
            if (elToko.textContent !== teksToko) elToko.textContent = teksToko;
            prompt.classList.add('visible'); touchShopBtn.classList.add('visible');
          } else { prompt.classList.remove('visible'); touchShopBtn.classList.remove('visible'); }
        }

        _loop(nowMs) {
          this.rafId = requestAnimationFrame((t) => this._loop(t));
          const rawDt = Math.max(0.0001, (nowMs - this.lastFrameMs) / 1000);
          this.lastFrameMs = nowMs;
          let dt = Math.min(rawDt, CONFIG.render.maxDeltaTime);
          if (this.hitStopTimer > 0) dt *= 0.06;
          this.elapsedTime += dt;
          SHADER_UNIFORMS.uTime.value = this.elapsedTime;
          this.fpsSmooth = this.fpsSmooth * 0.9 + (1 / rawDt) * 0.1;

          if (this.state === 'title') {
            const a = this.elapsedTime * 0.12;
            const tc = window.VALORIA_TITLE_CENTER;
            if (tc) {
              const camX = tc.x + Math.sin(a) * tc.rx, camZ = tc.z + Math.cos(a) * tc.rz;
              this.world.camera.position.set(camX, tc.h + getTerrainHeight(camX, camZ), camZ);
              this.world.camera.lookAt(tc.tx, tc.ty, tc.tz);
            } else {
              const camX = Math.sin(a) * 16.5, camZ = 18.5 + Math.cos(a) * 7.5;
              this.world.camera.position.set(camX, 7.6 + getTerrainHeight(camX, camZ), camZ);
              this.world.camera.lookAt(0, 3.2, -14);
            }
          } else {
            if (this.state === 'playing') {
              this._readMovementInput();
              this.player.update(dt, this.input, this.elapsedTime);
              this._updateHouseInteriors();
              if (this.pendingAttack && this.player.swingAnimTimer > 0) { const swingP = 1 - this.player.swingAnimTimer / this.player.swingDuration; if (swingP >= 0.28 && swingP <= 0.50) this._applyPendingAttack(); }
          if (this.hitStopTimer > 0) this.hitStopTimer = Math.max(0, this.hitStopTimer - rawDt);
              if (this.cameraShake > 0) { this.world.camera.position.y += Math.sin(this.elapsedTime * 95) * this.cameraShake * 0.08; this.cameraShake = Math.max(0, this.cameraShake - rawDt * 0.9); }
          this._saveTimer += dt; if (this._saveTimer >= 2) { this._saveTimer = 0; this._saveProgress(); }
              UI.tickSurvival(this.player, dt);
              this.enemyMgr.update(dt, this.player, this.elapsedTime, (result) => {
                const textPos = this.player.position.clone().add(new THREE.Vector3(0, 2.15, 0));
                if (result.type === 'parry') UI.spawnFloatingText('PARRY!', textPos, this.world.camera, 'parry');
                else if (result.type === 'block') UI.spawnFloatingText(`TANGKIS -${result.amount}`, textPos, this.world.camera, 'block');
                else if (result.type === 'guard_break') { UI.spawnFloatingText(`HANCUR -${result.amount}`, textPos, this.world.camera, 'player-hurt'); UI.showToast('Perisai jebol! Tunggu stamina pulih.', 'error'); }
                else UI.spawnFloatingText(`-${result.amount}`, textPos, this.world.camera, 'player-hurt');
              });
              this._checkShopProximity();
              this._checkDeath();
            }
            document.getElementById('damage-vignette').style.opacity = this.player.hurtFlashTimer > 0 ? String(clamp(this.player.hurtFlashTimer * 3.8, 0, 0.9)) : '0';
            this.enemyMgr.updateOverlayBars(this.world.camera);
            UI.updateHUD(this.player, this.enemyMgr);
          }

          updateGolemEffects(this.world.scene,dt);
          updateEffects(dt);
          this.world.updateCullingAndRender(this.player.position, this.elapsedTime);
          if (this.state === 'inventory') this._renderPreview(dt);
          if (this.debugOpen) {
            this.fpsUpdateAccum += dt;
            if (this.fpsUpdateAccum > 0.12) { this.fpsUpdateAccum = 0; UI.updateDebugPanel(this.fpsSmooth, this.world, this.player, this.enemyMgr); }
          }
        }
      }

