        _benda(id) {
          const g = new THREE.Group();
          const m = (geo, warna, y = 0) => { const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: warna, flatShading: true, roughness: 0.6 })); o.position.y = y; g.add(o); return o; };
          if (id === 'red_potion' || id === 'water') {
            m(new THREE.IcosahedronGeometry(0.34, 0), id === 'water' ? 0x3fa9e0 : 0xd8324a);
            m(new THREE.CylinderGeometry(0.11, 0.13, 0.26, 8), 0xcfe6ee, 0.4);
            m(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 8), 0x8a5a2b, 0.57);
          } else if (id === 'bread') {
            m(new THREE.SphereGeometry(0.4, 8, 5), 0xc98a3d).scale.set(1.4, 0.65, 0.85);
            [-0.22, 0.04, 0.3].forEach((x) => { const s = m(new THREE.BoxGeometry(0.07, 0.04, 0.45), 0xf0c983, 0.26); s.position.x = x; s.rotation.y = 0.4; });
          } else if (id === 'whetstone') {
            m(new THREE.BoxGeometry(0.85, 0.22, 0.32), 0x8d949c).rotation.z = 0.35;
          } else return null;
          return g;
        }

        _baju(slots, gaya) {
          const rig = LowPolyFactory.createPlayerMesh(), lama = new Set(), g = new THREE.Group();
          slots.forEach((s) => LowPolyFactory.applyArmorSlot(rig, s, 'none'));
          rig.root.traverse((o) => lama.add(o));
          slots.forEach((s) => LowPolyFactory.applyArmorSlot(rig, s, gaya(s)));
          LowPolyFactory.syncRig(rig);
          rig.root.updateMatrixWorld(true);
          rig.root.traverseVisible((o) => {
            if (!o.isMesh || lama.has(o)) return;
            const c = new THREE.Mesh(o.geometry, o.material);
            o.matrixWorld.decompose(c.position, c.quaternion, c.scale);
            g.add(c);
          });
          return g.children.length ? g : null;
        }

        _ikon(kunci, buat, putar) {
          this._ikonSimpan = this._ikonSimpan || {};
          if (kunci in this._ikonSimpan) return this._ikonSimpan[kunci];
          let url = '';
          try {
            const obj = buat();
            if (obj) {
              if (!this._ir) {
                this._ir = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
                this._ir.setSize(128, 128); this._ir.outputEncoding = THREE.sRGBEncoding;
              }
              const sc = new THREE.Scene(), wadah = new THREE.Group();
              sc.add(new THREE.HemisphereLight(0xffffff, 0x554433, 1.1));
              const d = new THREE.DirectionalLight(0xffffff, 1); d.position.set(2, 4, 5); sc.add(d);
              wadah.add(obj); wadah.rotation.set(putar[0], putar[1], putar[2]); sc.add(wadah);
              wadah.updateMatrixWorld(true);
              const box = new THREE.Box3().setFromObject(wadah), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
              const r = Math.max(s.x, s.y) * 0.56 || 1;
              const cam = new THREE.OrthographicCamera(-r, r, r, -r, 0.1, 100);
              cam.position.set(c.x, c.y, c.z + 10);
              this._ir.render(sc, cam);
              url = this._ir.domElement.toDataURL();
            }
          } catch (e) { console.warn('[Tas] ikon gagal', kunci, e); }
          return (this._ikonSimpan[kunci] = url);
        }

        _hiasTas() {
          const layar = document.getElementById('inventory-screen'), p = this.player;
          if (!document.getElementById('tas-css')) this._pasangTas(layar);
          const img = (url) => `<img class="tas-3d" src="${url}" alt="">`;
          const senjata = (id) => this._ikon('w:' + id, () => LowPolyFactory.createWeaponMesh(id), [0, 0.5, -0.75]);
          layar.querySelectorAll('.inv-cell').forEach((el) => {
            const id = el.dataset.v, w = CONFIG.weapons.find((x) => x.id === id);
            const url = w ? senjata(id) : this._ikon('i:' + id, () => this._benda(id), [0.3, 0.5, 0]);
            if (!url) return;
            const jumlah = el.querySelector('b');
            el.innerHTML = img(url) + (jumlah ? jumlah.outerHTML : '');
          });
          layar.querySelectorAll('.inv-ps').forEach((el) => {
            const ico = el.querySelector('i'), slot = el.dataset.v;
            let url = '';
            if (el.dataset.act === 'cyclew') url = senjata(p.equippedWeaponId);
            const gaya = p.armor && p.armor[slot];
            if (el.dataset.act === 'cycle' && gaya && gaya !== 'none') url = this._ikon('s:' + slot + ':' + gaya, () => this._baju([slot], () => gaya), [0.1, 0.5, 0]);
            if (ico && url) ico.innerHTML = img(url);
          });
          layar.querySelectorAll('.wd-c[data-act="wdset"], .wd-c:not([data-s])').forEach((el) => {
            const set = CONFIG.armors.find((a) => a.id === el.dataset.v), ico = el.querySelector('.wd-i');
            if (!set || !set.parts || !ico) return;
            const url = this._ikon('set:' + set.id, () => this._baju(CONFIG.armorSlots.map((s) => s.id), (s) => set.parts[s] || 'none'), [0.05, 0.45, 0]);
            if (url) ico.innerHTML = img(url);
          });
          this._aturTas();
          this._posisiPopup();
        }

        _ikonSenjata(id) { return this._ikon('w:' + id, () => LowPolyFactory.createWeaponMesh(id), [0, 0.5, -0.75]); }

        _aturTas() {
          const layar = document.getElementById('inventory-screen'), grid = document.getElementById('inv-grid'), hot = UI.hotbar(this.player);
          if (!this._posisi) { try { this._posisi = JSON.parse(localStorage.getItem('valoria_tas_v1')) || {}; } catch (e) { this._posisi = {}; } }
          const isi = new Array(30).fill(null), sisa = [];
          grid.querySelectorAll('.inv-cell').forEach((el) => {
            const id = el.dataset.v;
            if (hot.includes(id)) return;
            el.draggable = true;
            const i = this._posisi[id];
            if (i >= 0 && i < 30 && !isi[i]) isi[i] = el; else sisa.push(el);
          });
          sisa.forEach((el) => { const i = isi.indexOf(null); if (i >= 0) { isi[i] = el; this._posisi[el.dataset.v] = i; } });
          grid.innerHTML = '';
          isi.forEach((el, i) => {
            const kotak = el || document.createElement('span');
            if (!el) kotak.className = 'tas-kosong';
            kotak.dataset.i = i;
            grid.appendChild(kotak);
          });
          if (!this._seretSiap) this._pasangSeret(layar);
        }

        _pasangSeret(layar) {
          this._seretSiap = true;
          const tip = document.createElement('div');
          tip.style.cssText = 'display:none;position:fixed;z-index:210;width:240px;padding:10px 12px;background:#171410;border:1px solid #f2c96b;border-radius:6px;color:#ddd;font-size:12px;pointer-events:none';
          layar.appendChild(tip);
          const sumber = (t) => t.closest('.inv-cell, .inv-q');
          const idDari = (el) => el.classList.contains('inv-q') ? UI.hotbar(this.player)[el.dataset.v - 1] : el.dataset.v;
          const senjata = (id) => CONFIG.weapons.find((w) => w.id === id);
          const sembunyi = () => { tip.style.display = 'none'; };
          layar.addEventListener('mousemove', (e) => {
            const el = sumber(e.target), id = el && idDari(el);
            const item = id && this._invItems().find((i) => i.id === id);
            if (!item || this._seret || document.querySelector('#inv-detail.show')) return sembunyi();
            tip.innerHTML = `<b style="color:#fff">${item.name}</b><br>${item.desc}`;
            tip.style.display = 'block';
            tip.style.left = Math.min(window.innerWidth - 260, e.clientX + 16) + 'px';
            tip.style.top = Math.min(window.innerHeight - tip.offsetHeight - 8, e.clientY + 16) + 'px';
          });
          layar.addEventListener('mouseleave', sembunyi);
          layar.addEventListener('dragstart', (e) => {
            const el = sumber(e.target), id = el && idDari(el);
            if (!id) return;
            this._seret = { id, dari: el.classList.contains('inv-q') ? el.dataset.v - 1 : -1 };
            e.dataTransfer.setData('text/plain', id);
            this._popup = false; this._posisiPopup(); sembunyi();
          });
          layar.addEventListener('dragend', () => { this._seret = null; });
          const boleh = (t) => {
            if (!this._seret) return false;
            if (t.closest('.inv-q')) return !!senjata(this._seret.id);
            return !!t.closest('#inv-grid [data-i]');
          };
          layar.addEventListener('dragover', (e) => { if (boleh(e.target)) e.preventDefault(); });
          layar.addEventListener('drop', (e) => {
            if (!boleh(e.target)) return;
            e.preventDefault();
            const { id, dari } = this._seret, p = this.player, pos = this._posisi, hot = UI.hotbar(p);
            this._seret = null;
            const q = e.target.closest('.inv-q');
            let pegang = null;
            if (q) {
              const ke = q.dataset.v - 1, lama = hot[ke];
              if (dari >= 0) hot[dari] = lama;
              else {
                if (lama) pos[lama] = pos[id];
                delete pos[id];
                if (lama && lama === p.equippedWeaponId) pegang = ke;
              }
              hot[ke] = id;
            } else {
              const kotak = e.target.closest('#inv-grid [data-i]'), tujuan = +kotak.dataset.i;
              const isiKotak = kotak.dataset.v;
              if (dari >= 0) {
                if (hot.filter(Boolean).length < 2) { UI.showToast('Minimal satu senjata di slot', 'error'); return; }
                hot[dari] = null;
                if (id === p.equippedWeaponId) pegang = hot.findIndex(Boolean);
                if (isiKotak) delete pos[isiKotak];
              } else if (isiKotak) pos[isiKotak] = pos[id];
              pos[id] = tujuan;
            }
            try { localStorage.setItem('valoria_tas_v1', JSON.stringify(pos)); localStorage.setItem('valoria_hotbar_v1', JSON.stringify(hot)); } catch (err) {}
            if (pegang !== null) this._selectWeaponSlot(pegang + 1);
            UI.renderWeaponBar(p, (n) => this._selectWeaponSlot(n));
            this._renderInventory();
          });
        }

        _posisiPopup() {
          const pop = document.getElementById('inv-detail'), sel = document.querySelector('#inv-grid .inv-cell.sel');
          pop.classList.toggle('show', !!(this._popup && sel && !this.wdOpen));
          if (!pop.classList.contains('show')) return;
          const r = sel.getBoundingClientRect();
          pop.style.left = Math.max(8, Math.min(window.innerWidth - 270, r.right + 10)) + 'px';
          pop.style.top = Math.max(8, Math.min(window.innerHeight - pop.offsetHeight - 8, r.top)) + 'px';
        }

