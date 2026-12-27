        openInventory(wd) {
          this.wdOpen = !!wd;
          if (document.pointerLockElement === this.canvas) document.exitPointerLock();
          this.state = 'inventory'; this.input.keys.clear(); this.input.block = false;
          this.invFilter = this.invFilter || 'all';
          document.getElementById('inventory-screen').classList.add('open');
          this._initPreview();
          this._renderInventory();
        }

        closeInventory() {
          document.getElementById('inventory-screen').classList.remove('open');
          this.state = 'playing';
          UI.renderWeaponBar(this.player, (slot) => this._selectWeaponSlot(slot));
        }

        _invItems() {
          const p = this.player, out = [];
          const emo = ITEM_IC;
          CONFIG.weapons.forEach((w) => { if (p.ownedWeapons.has(w.id)) out.push({ id: w.id, type: 'weapon', name: w.name, desc: `${w.desc} DMG ${w.damage} · Jangkauan ${w.range}m`, icon: UI.getWeaponIconSvg(w.id), on: p.equippedWeaponId === w.id }); });
          CONFIG.resources.forEach((r) => { if (emo[r.id] && p.inv[r.id] > 0) out.push({ id: r.id, type: 'item', name: r.name, desc: r.desc, icon: `<span class="inv-emo">${emo[r.id]}</span>`, n: p.inv[r.id] }); });
          return out;
        }

        useItem(id) {
          const p = this.player, r = CONFIG.resources.find((x) => x.id === id);
          if (!r || !(p.inv[id] > 0)) return;
          let note = 'Digunakan';
          if (id === 'red_potion') { if (p.hp >= p.maxHp) { UI.showToast('HP sudah penuh', 'error'); return; } p.hp = Math.min(p.maxHp, p.hp + r.healAmount); note = `+${r.healAmount} HP`; SoundEngine.heal(); }
          else if (id === 'bread' || id === 'water') { const k = id === 'bread' ? 'hunger' : 'thirst'; if ((p[k] === undefined ? 100 : p[k]) >= 99) { UI.showToast('Sudah kenyang', 'error'); return; } p[k] = Math.min(100, (p[k] === undefined ? 100 : p[k]) + r.restore); note = `+${r.restore}% ${id === 'bread' ? 'Lapar' : 'Haus'}`; SoundEngine.heal(); }
          else if (id === 'whetstone') { p.whetstoneTimer = r.duration; note = `+20% DMG (${r.duration}d)`; SoundEngine.buy(); }
          p.inv[id]--;
          const useIcon = { red_potion: '🧪', bread: '🍞', water: '💧', whetstone: '✨' }[id] || '✦';
          UI.pushLoot(r.name, -1, { kind: 'use', icon: useIcon, note });
        }

        _renderInventory() {
          const p = this.player, f = this.invFilter;
          const list = this._invItems().filter((i) => f === 'all' || i.type === f);
          if (!list.some((i) => i.id === this.invSel)) this.invSel = list[0] ? list[0].id : null;
          const sel = list.find((i) => i.id === this.invSel);
          const tabs = [['all', 'Semua'], ['weapon', 'Senjata'], ['item', 'Konsumsi']].map((t) => `<button class="inv-tab${f === t[0] ? ' on' : ''}" data-act="tab" data-v="${t[0]}">${t[1]}</button>`).join('');
          const grid = list.map((i) => `<button class="inv-cell${i.id === this.invSel ? ' sel' : ''}${i.on ? ' eq' : ''}" data-act="sel" data-v="${i.id}">${i.icon}${i.n ? `<b>${i.n}</b>` : ''}</button>`).join('') || '<p class="inv-empty">Kosong</p>';
          const label = !sel ? '' : sel.type === 'armor' ? 'Pasang' : sel.type === 'weapon' && sel.on ? 'Dipakai' : 'Pakai';
          const detail = sel ? `<h4>${sel.name}</h4><p>${sel.desc}</p><button class="shop-btn" data-act="use" ${sel.on ? 'disabled' : ''}>${label}</button>` : '<p class="inv-empty">Pilih item</p>';
          const slots = CONFIG.armorSlots.map((s) => `<button class="inv-slot" data-act="cycle" data-v="${s.id}"><span>${s.icon} ${s.label}</span><em>${CONFIG.armorPartNames[s.id][p.armor[s.id]]}</em></button>`).join('');
          const quick = UI.hotbar(p).map((id, i) => { const url = id ? this._ikonSenjata(id) : ''; return `<button class="inv-q${id && p.equippedWeaponId === id ? ' eq' : ''}" data-act="qs" data-v="${i + 1}"${id ? ' draggable="true"' : ''} style="height:52px">${url ? `<img class="tas-3d" src="${url}" alt="">` : i + 1}</button>`; }).join('');
          const pc = (v) => Math.round(clamp(v === undefined ? 100 : v, 0, 100)) + '%';
          const slot = (act, v, ico, lab, val, sw) => `<button class="inv-ps" data-act="${act}" data-v="${v}"><i>${ico}</i>${lab}<b>${val}</b><s style="background:${sw || 'transparent'}"></s></button>`;
          const studioLoad = window.CharImport && window.CharImport.getLoadout ? window.CharImport.getLoadout(p) : {};
          const studioCat = window.CharImport && window.CharImport.getCatalog ? window.CharImport.getCatalog() : {};
          const studioSlot = { helm:'head', chest:'torso', legs:'legs', boots:'boots', cape:'cape' };
          const partLabel = (slot) => studioCat&&studioCat[slot]&&studioCat[slot][studioLoad[slot]] ? studioCat[slot][studioLoad[slot]].label : '—';
          const sh = (id) => id==='chest' ? [partLabel('torso'),partLabel('shoulders'),partLabel('arms')].join(' · ') : partLabel(studioSlot[id]||id);
          const colorHex = (v) => '#'+((v||0x888888)>>>0).toString(16).padStart(6,'0').slice(-6);
          const partColor = (id) => {
            const slot=studioSlot[id]||id, item=studioCat&&studioCat[slot]&&studioCat[slot][studioLoad[slot]];
            return item ? colorHex(item.color) : '#8a7868';
          };
          const pc2 = (id) => `<span style="color:${partColor(id)}">${IC[id]}</span>`;
          const swc = (id) => `linear-gradient(135deg, ${partColor(id)} 50%, #343b48 50%)`;
          const set = (id, h) => { document.getElementById(id).innerHTML = h; };
          const cw = CONFIG.weapons.find((w) => w.id === p.equippedWeaponId);
          set('inv-tabs', tabs); set('inv-grid', grid); set('inv-detail', detail); set('inv-quick', quick);
          set('inv-sl', CONFIG.armorSlots.slice(0, 4).map((x) => slot('cycle', x.id, pc2(x.id), x.label.toUpperCase(), sh(x.id), swc(x.id))).join(''));
          set('inv-sr', slot('cycle', 'cape', pc2('cape'), 'JUBAH', sh('cape'), swc('cape')) + slot('cyclew', '', UI.getWeaponIconSvg(cw.id), 'SENJATA', cw.shortName, '') + `<div class="inv-ps"><i style="color:${p.shieldPurchases ? '#e8be5a' : '#6a6a72'}">${IC.shield}</i>PERISAI<b>${p.shieldPurchases}/3</b></div>`);
          const bar = (l, v, t, c) => `<div class="sb"><div class="sbl"><span>${l}</span><b>${t}</b></div><div class="sbt"><i style="width:${clamp(v, 0, 100)}%;background:${c}"></i></div></div>`;
          const aset = CONFIG.armors.find((x) => x.id === p.equippedArmorId);
          const armorDef = window.CharImport && window.CharImport.getDefense ? window.CharImport.getDefense(p) : 0;
          const armorMitigation = Math.round(Math.min(0.40, armorDef * 0.004) * 100);
          const red = Math.round(Math.min(0.88, CONFIG.player.blockDamageReduction + p.shieldPurchases * CONFIG.player.blockShieldBonusPerTier) * 100);
          const hv = p.hunger === undefined ? 100 : p.hunger, tv = p.thirst === undefined ? 100 : p.thirst;
          set('inv-sum', `<div class="sn"><h4>Valoria Survivor</h4><small>${cw.name} · ${(p.studioParts&&Object.keys(p.studioParts).length)?'Studio Kustom':(aset?aset.name:'Equipment kustom')} · ${armorDef} DEF</small></div>` +
            `<div class="sbx">${bar('HP', p.hp / p.maxHp * 100, Math.ceil(p.hp) + ' / ' + p.maxHp, 'linear-gradient(90deg,#9d2424,#d94a38)')}${bar('Stamina', p.stamina, Math.round(p.stamina) + '%', 'linear-gradient(90deg,#c9a233,#f6d65a)')}${bar('Lapar', hv, Math.round(hv) + '%', 'linear-gradient(90deg,#c9701c,#f2a14a)')}${bar('Haus', tv, Math.round(tv) + '%', 'linear-gradient(90deg,#2a8fc4,#5cc8f2)')}</div>` +
            `<div class="scg"><div class="sc"><small>Gold</small><b style="color:#f5d88b">${p.gold} G</b></div><div class="sc"><small>Monster gugur</small><b>${p.kills}</b></div><div class="sc"><small>DMG efektif</small><b style="color:#5be37d">${p.getEffectiveDamage()}</b></div><div class="sc"><small>Pertahanan</small><b>${armorDef} DEF · ${armorMitigation}%</b></div><div class="sc"><small>Reduksi tangkis</small><b>${red}%</b></div></div>` +
            `<div class="sbf"><small>BUFF AKTIF</small>${p.whetstoneTimer > 0 ? '+20% DMG · ' + Math.ceil(p.whetstoneTimer) + ' dtk' : 'Tidak ada buff aktif.'}</div>`);
          const wdo = !!this.wdOpen;
          document.getElementById('inv-lv').style.display = wdo ? 'none' : '';
          document.getElementById('inv-wd').style.display = wdo ? 'flex' : 'none';
          document.getElementById('inv-lh').textContent = wdo ? 'WARDROBE' : 'INVENTORY';
          const wb = document.getElementById('btn-wd'); wb.classList.toggle('active', wdo); wb.textContent = wdo ? 'TUTUP WARDROBE' : 'WARDROBE';
          if (wdo) this._renderWd();
          this._hiasTas();
          if (this._pv) this._syncPreview();
        }

        _renderWd() {
          const p = this.player, tab = this.wdTab || 'set';
          const studioSlots = [
            ['head','Helm','⛑'],['torso','Torso','🛡'],['shoulders','Bahu','🦾'],
            ['arms','Lengan','🥊'],['cape','Jubah','🧣'],['legs','Celana','👖'],['boots','Boots','🥾']
          ];
          const tabs = [['set','Set'], ...studioSlots.map(x=>[x[0],x[1]])]
            .map(t=>`<button class="inv-tab${tab===t[0]?' on':''}" data-act="wdtab" data-v="${t[0]}">${t[1]}</button>`).join('');
          let cells='';
          if(tab==='set'){
            cells=CONFIG.armors.filter(a=>['no_armor','valoria_knight','ranger_tunic','royal_paladin','northern_viking'].includes(a.id)).map(a=>`<button class="wd-c${p.equippedArmorId===a.id?' on':''}" data-act="wdset" data-v="${a.id}">
              <span class="wd-i" style="color:${a.id==='no_armor'?'#c58f65':'#d4af5c'}">${a.id==='no_armor'?'◌':IC.chest}</span>
              <b>${a.name}</b><small>${a.desc}</small><s style="background:${a.swatch}"></s></button>`).join('');
          }else{
            const cat=window.CharImport&&window.CharImport.getCatalog?window.CharImport.getCatalog():null;
            const load=window.CharImport&&window.CharImport.getLoadout?window.CharImport.getLoadout(p):{};
            const slotMeta=studioSlots.find(x=>x[0]===tab);
            const options=cat&&cat[tab]?Object.values(cat[tab]):[];
            cells=options.map(item=>{
              const col='#'+((item.color||0x777777)>>>0).toString(16).padStart(6,'0').slice(-6);
              const def=item.defense||0;
              const extra=def>0?`+${def} DEF`:tab==='cape'?'Kosmetik':'Tanpa bonus DEF';
              return `<button class="wd-c${load[tab]===item.id?' on':''}" data-act="wdpiece" data-s="${tab}" data-v="${item.id}">
                <span class="wd-i" style="color:${col}">${slotMeta?slotMeta[2]:'◆'}</span>
                <b>${item.label||item.id}</b><small>${extra}</small><s style="background:${col}"></s></button>`;
            }).join('')||'<p class="inv-empty">Data slot belum tersedia.</p>';
          }
          document.getElementById('inv-wd').innerHTML = `<div class="inv-tabs">${tabs}</div><div class="wd-grid">${cells}</div>`;
        }

        _initPreview() {
          if (this._pv) return;
          const cv = document.getElementById('inv-cv');
          const r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
          r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
          r.outputEncoding = THREE.sRGBEncoding; r.setClearColor(0x000000, 0);
          const sc = new THREE.Scene();
          sc.add(new THREE.HemisphereLight(0xdfe8ff, 0x554433, 0.95));
          const d = new THREE.DirectionalLight(0xffffff, 1.15); d.position.set(3, 5, 4); sc.add(d);
          const rig = LowPolyFactory.createPlayerMesh();
          rig.shieldGroup.rotation.y = 0.873 - Math.PI / 2;
          rig.leftElbow.rotation.x = -0.18; rig.rightElbow.rotation.x = -0.22; rig.rightArm.rotation.x = 0.08;
          rig.contactShadow.visible = false;
          sc.add(rig.root);
          const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
          cam.position.set(0, 1.15, 6.2); cam.lookAt(0, 0.98, 0);
          this._pv = { r, sc, rig, cam, yaw: 0.35, wm: null };
          this._pvX = null;
          document.getElementById('inv-pv').addEventListener('pointerdown', (e) => { this._pvX = e.clientX; });
          window.addEventListener('pointermove', (e) => { if (this._pvX !== null && this._pv) { this._pv.yaw += (e.clientX - this._pvX) * 0.012; this._pvX = e.clientX; } });
          window.addEventListener('pointerup', () => { this._pvX = null; });
        }

        _syncPreview() {
          const pv = this._pv, p = this.player;
          LowPolyFactory.applyModularArmor(pv.rig, p.armor);
          if (pv.wm) LowPolyFactory.disposeWeaponInstance(pv.wm);
          pv.wm = LowPolyFactory.createWeaponMesh(p.equippedWeaponId);
          pv.rig.weaponMount.add(pv.wm);
        }

        _renderPreview(dt) {
          const pv = this._pv, cv = document.getElementById('inv-cv');
          if (!pv || !cv || cv.clientWidth < 10) return;
          pv.rig.root.rotation.y = pv.yaw;
          LowPolyFactory.syncRig(pv.rig);
          const w = cv.clientWidth, h = cv.clientHeight;
          if (pv.w !== w || pv.h !== h) { pv.w = w; pv.h = h; pv.r.setSize(w, h, false); pv.cam.aspect = w / h; pv.cam.updateProjectionMatrix(); }
          pv.r.render(pv.sc, pv.cam);
        }

        openHelp() { if (document.pointerLockElement === this.canvas) document.exitPointerLock(); this.state = 'help'; document.getElementById('help-modal').classList.add('open'); }
        closeHelp() { document.getElementById('help-modal').classList.remove('open'); this.state = 'playing'; }

