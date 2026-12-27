_bindEvents() {
          window.addEventListener('resize', () => this.world.resize());
          document.getElementById('btn-start').addEventListener('click', () => this.startGame());
          document.getElementById('btn-close-shop').addEventListener('click', () => this.closeShop());
          document.getElementById('btn-close-shop-top').addEventListener('click', () => this.closeShop());
          document.getElementById('btn-help').addEventListener('click', () => this.openHelp());
          document.getElementById('btn-inventory').addEventListener('click', () => { if (this.state === 'playing') this.openInventory(); });
          document.getElementById('inventory-screen').addEventListener('click', (e) => {
            const b = e.target.closest('[data-act]'); if (!b) return;
            const a = b.dataset.act, v = b.dataset.v, p = this.player;
            if (a === 'close') { this.closeInventory(); return; }
            if (a === 'tab') this.invFilter = v;
            else if (a === 'sel') this.invSel = v;
            else if (a === 'use') {
              const it = this._invItems().find((i) => i.id === this.invSel); if (!it) return;
              if (it.type === 'weapon') p.equipWeapon(it.id); else if (it.type === 'armor') p.equipArmor(it.id); else this.useItem(it.id);
            } else if (a === 'cycle') { this.wdOpen = true; this.wdTab = v; }
            else if (a === 'wd') this.wdOpen = !this.wdOpen;
            else if (a === 'wdtab') this.wdTab = v;
            else if (a === 'wdset') { p.studioParts={}; p.equipArmor(v); }
            else if (a === 'wdpiece') { if(window.CharImport&&window.CharImport.setPart)window.CharImport.setPart(p,b.dataset.s,v); else p.equipArmorPiece(b.dataset.s,v); }
            else if (a === 'cyclew') { const ow = CONFIG.weapons.filter((w) => p.ownedWeapons.has(w.id)); p.equipWeapon(ow[(ow.findIndex((w) => w.id === p.equippedWeaponId) + 1) % ow.length].id); }
            else if (a === 'qs') this._selectWeaponSlot(Number(v));
            this._renderInventory(); this._saveProgress();
          });
          document.getElementById('btn-close-help').addEventListener('click', () => this.closeHelp());
          document.getElementById('btn-respawn').addEventListener('click', () => this.respawnPlayer());
          document.getElementById('btn-f3').addEventListener('click', () => this.toggleDebug());

          const audioBtn = document.getElementById('btn-audio');
          audioBtn.addEventListener('click', () => {
            SoundEngine.unlock(); SoundEngine.muted = !SoundEngine.muted;
            const label = audioBtn.querySelector('.hud-btn-label');
            if (label) label.textContent = SoundEngine.muted ? 'MUTE' : 'AUDIO';
            else audioBtn.textContent = SoundEngine.muted ? 'MUTE' : 'AUDIO';
            audioBtn.classList.toggle('is-muted', SoundEngine.muted);
            audioBtn.setAttribute('aria-pressed', SoundEngine.muted ? 'false' : 'true');
            UI.showToast(SoundEngine.muted ? 'Audio disenyapkan' : 'Audio diaktifkan');
          });


          // Pengaturan game: navigasi panel, kontrol kustom RPG, dan sinkronisasi state renderer.
          const settingsOverlay = document.getElementById('settings-overlay');
          const qualitySelect = document.getElementById('setting-quality');
          const qualityUi = document.getElementById('setting-quality-ui');
          const qualityTrigger = document.getElementById('setting-quality-trigger');
          const qualityText = document.getElementById('setting-quality-text');
          const qualityMenu = document.getElementById('setting-quality-menu');
          const qualityOptions = qualityMenu ? Array.from(qualityMenu.querySelectorAll('[role="option"]')) : [];
          const qualityLabels = { low: 'Rendah', medium: 'Menengah', high: 'Tinggi' };
          const qualityRow = qualityUi ? qualityUi.closest('.setting-row-select') : null;
          let qualityFocusIndex = -1;

          const syncQualityUI = () => {
            if (!qualitySelect || !qualityUi) return;
            const val = qualityLabels[qualitySelect.value] ? qualitySelect.value : 'medium';
            qualityUi.dataset.quality = val;
            if (qualityText) qualityText.textContent = qualityLabels[val];
            const triggerDots = qualityTrigger ? qualityTrigger.querySelector('.rpg-quality-dots') : null;
            if (triggerDots) triggerDots.dataset.level = val;
            qualityOptions.forEach((opt) => {
              opt.setAttribute('aria-selected', opt.dataset.value === val ? 'true' : 'false');
            });
          };

          const setQualityMenuOpen = (isOpen) => {
            if (!qualityUi || !qualityTrigger || !qualityMenu) return;
            qualityMenu.hidden = !isOpen;
            qualityUi.classList.toggle('is-open', isOpen);
            if (qualityRow) qualityRow.classList.toggle('is-open', isOpen);
            qualityTrigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            if (isOpen) {
              qualityFocusIndex = Math.max(0, qualityOptions.findIndex((o) => o.dataset.value === qualitySelect.value));
              qualityOptions.forEach((o, i) => o.classList.toggle('is-focused', i === qualityFocusIndex));
            } else {
              qualityOptions.forEach((o) => o.classList.remove('is-focused'));
              qualityFocusIndex = -1;
            }
          };

          const selectQualityValue = (val) => {
            if (!qualitySelect || !qualityLabels[val]) return;
            const changed = qualitySelect.value !== val;
            qualitySelect.value = val;
            syncQualityUI();
            setQualityMenuOpen(false);
            if (changed) qualitySelect.dispatchEvent(new Event('change', { bubbles: true }));
            if (qualityTrigger) qualityTrigger.focus();
          };

          const syncRangeControl = (inputId, outputId) => {
            const input = document.getElementById(inputId);
            if (!input) return;
            const min = Number(input.min || 0);
            const max = Number(input.max || 100);
            const val = Number(input.value);
            const pct = max > min ? clamp(((val - min) / (max - min)) * 100, 0, 100) : 0;
            input.style.setProperty('--range-pct', `${pct}%`);
            const out = document.getElementById(outputId);
            if (out) out.textContent = `${Math.round(val)}%`;
          };

          const syncAllSettingReadouts = () => {
            syncQualityUI();
            syncRangeControl('setting-volume', 'setting-volume-value');
            syncRangeControl('setting-sensitivity', 'setting-sensitivity-value');
          };

          const applyQualityPreset = (value) => {
            const ratio = value === 'low' ? 0.8 : value === 'high' ? Math.min(window.devicePixelRatio || 1, 2) : Math.min(window.devicePixelRatio || 1, 1.35);
            if (this.renderer) this.renderer.setPixelRatio(ratio);
            if (this.renderer && this.camera) {
              this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight, false);
              this.camera.aspect = this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight);
              this.camera.updateProjectionMatrix();
            }
          };

          const openSettings = () => {
            if (document.pointerLockElement === this.canvas) document.exitPointerLock();
            if (this.state === 'playing') this.state = 'settings';
            syncAllSettingReadouts();
            setQualityMenuOpen(false);
            settingsOverlay.classList.add('open');
          };
          const closeSettings = () => {
            setQualityMenuOpen(false);
            settingsOverlay.classList.remove('open');
            if (this.state === 'settings') this.state = 'playing';
            document.body.classList.remove('ui-layout-edit');
            const lm = document.getElementById('setting-layout-mode'); if (lm) lm.checked = false;
          };
          this.openSettings = openSettings;
          const settingsBtn = document.getElementById('btn-settings');
          if (settingsBtn) settingsBtn.addEventListener('click', () => { if (this.state === 'playing') openSettings(); });

          if (qualityTrigger && qualityMenu) {
            qualityTrigger.addEventListener('click', (e) => {
              e.stopPropagation();
              setQualityMenuOpen(qualityMenu.hidden);
            });
            qualityTrigger.addEventListener('keydown', (e) => {
              if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
                e.preventDefault();
                if (qualityMenu.hidden) {
                  setQualityMenuOpen(true);
                  return;
                }
                const dir = e.code === 'ArrowDown' ? 1 : -1;
                qualityFocusIndex = (qualityFocusIndex + dir + qualityOptions.length) % qualityOptions.length;
                qualityOptions.forEach((o, i) => o.classList.toggle('is-focused', i === qualityFocusIndex));
              } else if (e.code === 'Enter' || e.code === 'Space') {
                e.preventDefault();
                if (qualityMenu.hidden) setQualityMenuOpen(true);
                else if (qualityOptions[qualityFocusIndex]) selectQualityValue(qualityOptions[qualityFocusIndex].dataset.value);
              }
            });
            qualityOptions.forEach((opt) => {
              opt.addEventListener('click', (e) => {
                e.stopPropagation();
                selectQualityValue(opt.dataset.value);
              });
            });
            document.addEventListener('click', (e) => {
              if (qualityUi && !qualityMenu.hidden && !qualityUi.contains(e.target)) setQualityMenuOpen(false);
            });
          }

          let wasLocked = false;
          document.addEventListener('pointerlockchange', () => {
            const now = document.pointerLockElement === this.canvas;
            if (wasLocked && !now && this.state === 'playing') openSettings();
            wasLocked = now;
          });
          window.addEventListener('keydown', (e) => { if (e.code === 'KeyP' && !e.repeat && this.state === 'playing' && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) openSettings(); });
          if (!MOBILE) { const st = document.createElement('style'); st.textContent = '#touch-controls{display:none!important}'; document.head.appendChild(st); }
          document.getElementById('settings-close').addEventListener('click', closeSettings);
          document.getElementById('settings-resume').addEventListener('click', closeSettings);
          const settingsEscBtn = document.getElementById('settings-esc-btn');
          if (settingsEscBtn) settingsEscBtn.addEventListener('click', closeSettings);
          document.querySelectorAll('.settings-tabs button').forEach((b) => b.addEventListener('click', () => {
            setQualityMenuOpen(false);
            document.querySelectorAll('.settings-tabs button').forEach(x => {
              const active = x === b;
              x.classList.toggle('selected', active);
              x.setAttribute('aria-selected', active ? 'true' : 'false');
            });
            document.querySelectorAll('.settings-panel').forEach(x => x.hidden = x.dataset.panel !== b.dataset.tab);
          }));
          document.getElementById('setting-audio-toggle').addEventListener('change', e => {
            SoundEngine.unlock(); SoundEngine.muted = !e.target.checked;
          });
          document.getElementById('setting-volume').addEventListener('input', e => {
            SoundEngine.masterVolume = Number(e.target.value) / 100;
            syncRangeControl('setting-volume', 'setting-volume-value');
          });
          qualitySelect.addEventListener('change', e => {
            applyQualityPreset(e.target.value);
            syncQualityUI();
          });
          document.getElementById('setting-shadows').addEventListener('change', e => {
            if (this.renderer) {
              this.renderer.shadowMap.enabled = e.target.checked;
              this.renderer.shadowMap.needsUpdate = true;
            }
          });
          document.getElementById('setting-effects').addEventListener('change', e => { document.body.classList.toggle('reduced-effects', !e.target.checked); });
          document.getElementById('setting-sensitivity').addEventListener('input', e => {
            this.cameraSensitivity = Number(e.target.value) / 100;
            syncRangeControl('setting-sensitivity', 'setting-sensitivity-value');
          });
          document.getElementById('setting-invert').addEventListener('change', e => { this.invertCameraY = e.target.checked; });
          document.getElementById('settings-reset').addEventListener('click', () => {
            document.getElementById('setting-volume').value = 70; SoundEngine.masterVolume = .7;
            document.getElementById('setting-audio-toggle').checked = true; SoundEngine.muted = false;
            qualitySelect.value = 'medium';
            applyQualityPreset('medium');
            document.getElementById('setting-shadows').checked = true;
            if (this.renderer) {
              this.renderer.shadowMap.enabled = true;
              this.renderer.shadowMap.needsUpdate = true;
            }
            document.getElementById('setting-effects').checked = true; document.body.classList.remove('reduced-effects');
            document.getElementById('setting-sensitivity').value = 100; this.cameraSensitivity = 1;
            document.getElementById('setting-invert').checked = false; this.invertCameraY = false;
            syncAllSettingReadouts();
          });
          syncAllSettingReadouts();
          const layoutNodes = ['minimap-wrap','vitals','compass-wrap','weapon-bar','money-hud','hud-actions','loot-feed'].map(id => document.getElementById(id)).filter(Boolean);
          document.getElementById('setting-layout-mode').addEventListener('change', e => {
            document.body.classList.toggle('ui-layout-edit', e.target.checked);
            if (e.target.checked) UI.showToast('Geser elemen HUD untuk mengatur posisi');
          });
          layoutNodes.forEach(node => {
            node.addEventListener('pointerdown', e => {
              if (!document.body.classList.contains('ui-layout-edit') || e.target.closest('button')) return;
              const rect = node.getBoundingClientRect(); node.setPointerCapture(e.pointerId);
              node._dragOffset = {x:e.clientX-rect.left,y:e.clientY-rect.top};
              node.style.position='fixed'; node.style.left=rect.left+'px'; node.style.top=rect.top+'px'; node.style.right='auto'; node.style.bottom='auto'; e.preventDefault();
            });
            node.addEventListener('pointermove', e => {
              if (!node.hasPointerCapture(e.pointerId) || !node._dragOffset) return;
              const x=Math.max(0,Math.min(innerWidth-node.offsetWidth,e.clientX-node._dragOffset.x));
              const y=Math.max(0,Math.min(innerHeight-node.offsetHeight,e.clientY-node._dragOffset.y));
              node.style.left=x+'px'; node.style.top=y+'px';
            });
            node.addEventListener('pointerup', e => { if(node.hasPointerCapture(e.pointerId)) node.releasePointerCapture(e.pointerId); node._dragOffset=null; });
          });
          document.getElementById('layout-reset').addEventListener('click', () => {
            layoutNodes.forEach(n => { n.style.position='';n.style.left='';n.style.top='';n.style.right='';n.style.bottom=''; });
          });
          window.addEventListener('keydown', (e) => {
            const code = e.code;
            if (code === 'F3') { e.preventDefault(); this.toggleDebug(); return; }
            if (code === 'Slash' || code === 'Question') { if (this.state === 'playing') { e.preventDefault(); this.openHelp(); return; } }
            if ((code === 'KeyI' || code === 'Tab') && (this.state === 'playing' || this.state === 'inventory')) { e.preventDefault(); if (this.state === 'inventory') this.closeInventory(); else this.openInventory(); return; }
            if (code === 'KeyC' && this.state === 'playing') { e.preventDefault(); this.openInventory(true); return; }
            if (code === 'Escape') {
              e.preventDefault();
              if (this.state === 'settings') {
                if (qualityMenu && !qualityMenu.hidden) {
                  setQualityMenuOpen(false);
                  if (qualityTrigger) qualityTrigger.focus();
                } else {
                  closeSettings();
                }
              }
              else if (this.state === 'shop') this.closeShop();
              else if (this.state === 'help') this.closeHelp();
              else if (this.state === 'inventory') this.closeInventory();
              else if (this.state === 'playing') openSettings();
              return;
            }
            if (code === 'KeyE') {
              if (this.state === 'shop') this.closeShop();
              else if (this.state === 'playing') {
                if (!this._toggleNearbyHouse() && this.activeShop) this.openShop();
              }
              return;
            }
            if (this.state !== 'playing') return;
            if (code === 'Space') { e.preventDefault(); SoundEngine.unlock(); this.player.triggerJump(); }
            if (code === 'KeyF') { SoundEngine.unlock(); this._performAttack(); }
            if (code === 'KeyQ') { SoundEngine.unlock(); this.input.block = true; }
            if (code === 'Digit1') this._selectWeaponSlot(1);
            if (code === 'Digit2') this._selectWeaponSlot(2);
            if (code === 'Digit3') this._selectWeaponSlot(3);
            if (code === 'Digit4') this._selectWeaponSlot(4);
            this.input.keys.add(code);
          });

          window.addEventListener('keyup', (e) => {
            this.input.keys.delete(e.code);
            if (e.code === 'KeyQ') this.input.block = false;
          });

          this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
          this.canvas.addEventListener('mousedown', (e) => {
            if (this.state !== 'playing') return;
            SoundEngine.unlock();
            if (e.button === 2) { this.input.block = true; return; }
            if (e.button !== 0) return;
            if (document.pointerLockElement === this.canvas) { this._performAttack(); return; }
            this.input.dragging = true; this.input.lastX = e.clientX; this.input.lastY = e.clientY; this.input.dragMoved = 0;
          });

          window.addEventListener('mousemove', (e) => {
            if (this.state !== 'playing') return;
            const sens = 0.0046 * (this.cameraSensitivity || 1);
            const invertY = this.invertCameraY ? -1 : 1;
            if (document.pointerLockElement === this.canvas) {
              this.player.camYaw -= e.movementX * sens;
              this.player.camPitch = clamp(this.player.camPitch + e.movementY * sens * invertY, this.player.inWater ? -0.7 : 0.14, 1.05);
            } else if (this.input.dragging) {
              const dx = e.clientX - this.input.lastX, dy = e.clientY - this.input.lastY;
              this.input.lastX = e.clientX; this.input.lastY = e.clientY;
              this.input.dragMoved += Math.abs(dx) + Math.abs(dy);
              this.player.camYaw -= dx * sens * 1.15;
              this.player.camPitch = clamp(this.player.camPitch + dy * sens * invertY, this.player.inWater ? -0.7 : 0.14, 1.05);
            }
          });

          window.addEventListener('mouseup', (e) => {
            if (e.button === 2) { this.input.block = false; return; }
            if (!this.input.dragging) return;
            this.input.dragging = false;
            if (this.state === 'playing' && this.input.dragMoved < 6) this._performAttack();
          });

          this.canvas.addEventListener('dblclick', () => {
            if (this.state === 'playing' && this.canvas.requestPointerLock) {
              try { this.canvas.requestPointerLock(); } catch (err) {}
            }
          });

          document.addEventListener('pointerlockchange', () => {
            const locked = document.pointerLockElement === this.canvas;
            this.canvas.classList.toggle('pointer-locked', locked);
            document.getElementById('crosshair').classList.toggle('visible', locked && this.state === 'playing');
          });

          this.canvas.addEventListener('wheel', (e) => {
            if (this.state !== 'playing') return;
            this.player.camTargetDistance = clamp(this.player.camTargetDistance + e.deltaY * 0.006, 4.8, 15.5);
          }, { passive: true });

          this._bindTouchControls();
        }

        _bindTouchControls() {
          const joyZone = document.getElementById('joystick-zone');
          const joyKnob = document.getElementById('joystick-knob');
          joyZone.addEventListener('touchstart', (e) => {
            e.preventDefault(); SoundEngine.unlock();
            const t = e.changedTouches[0];
            this.touchState.joyId = t.identifier;
            const rect = joyZone.getBoundingClientRect();
            this.touchState.joyStartX = rect.left + rect.width * 0.5;
            this.touchState.joyStartY = rect.top + rect.height * 0.5;
          }, { passive: false });
          joyZone.addEventListener('touchmove', (e) => {
            e.preventDefault();
            for (const t of e.changedTouches) {
              if (t.identifier !== this.touchState.joyId) continue;
              const maxR = 36;
              let dx = t.clientX - this.touchState.joyStartX, dy = t.clientY - this.touchState.joyStartY;
              const len = Math.hypot(dx, dy);
              if (len > maxR) { dx = (dx / len) * maxR; dy = (dy / len) * maxR; }
              joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
              this.touchState.joyX = dx / maxR; this.touchState.joyY = dy / maxR;
            }
          }, { passive: false });
          const endJoy = (e) => {
            for (const t of e.changedTouches) {
              if (t.identifier !== this.touchState.joyId) continue;
              this.touchState.joyId = null; this.touchState.joyX = 0; this.touchState.joyY = 0;
              joyKnob.style.transform = 'translate(0px, 0px)';
            }
          };
          joyZone.addEventListener('touchend', endJoy);
          joyZone.addEventListener('touchcancel', endJoy);

          this.canvas.addEventListener('touchstart', (e) => {
            if (this.state !== 'playing' || this.touchState.camId !== null) return;
            const t = e.changedTouches[0];
            this.touchState.camId = t.identifier; this.touchState.camLastX = t.clientX; this.touchState.camLastY = t.clientY;
          }, { passive: true });
          this.canvas.addEventListener('touchmove', (e) => {
            if (this.state !== 'playing') return;
            for (const t of e.changedTouches) {
              if (t.identifier !== this.touchState.camId) continue;
              const dx = t.clientX - this.touchState.camLastX, dy = t.clientY - this.touchState.camLastY;
              this.touchState.camLastX = t.clientX; this.touchState.camLastY = t.clientY;
              const sens = this.cameraSensitivity || 1;
              const invertY = this.invertCameraY ? -1 : 1;
              this.player.camYaw -= dx * 0.0068 * sens;
              this.player.camPitch = clamp(this.player.camPitch + dy * 0.0055 * sens * invertY, this.player.inWater ? -0.7 : 0.14, 1.05);
            }
          }, { passive: true });
          const endCam = (e) => { for (const t of e.changedTouches) if (t.identifier === this.touchState.camId) this.touchState.camId = null; };
          this.canvas.addEventListener('touchend', endCam);
          this.canvas.addEventListener('touchcancel', endCam);

          document.getElementById('btn-touch-attack').addEventListener('touchstart', (e) => { e.preventDefault(); SoundEngine.unlock(); this._performAttack(); }, { passive: false });
          document.getElementById('btn-touch-jump').addEventListener('touchstart', (e) => { e.preventDefault(); SoundEngine.unlock(); this.player.triggerJump(); }, { passive: false });
          const btnTouchBlock = document.getElementById('btn-touch-block');
          const stopTouchBlock = () => { this.input.block = false; };
          btnTouchBlock.addEventListener('touchstart', (e) => { e.preventDefault(); SoundEngine.unlock(); this.input.block = true; }, { passive: false });
          btnTouchBlock.addEventListener('touchend', stopTouchBlock);
          btnTouchBlock.addEventListener('touchcancel', stopTouchBlock);
          document.getElementById('btn-touch-sprint').addEventListener('touchstart', (e) => { e.preventDefault(); SoundEngine.unlock(); this.player.sprintToggle = !this.player.sprintToggle; }, { passive: false });
          document.getElementById('btn-touch-shop').addEventListener('click', () => { if (this.activeShop) this.openShop(); });
        }