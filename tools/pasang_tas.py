import pathlib, sys

parts = pathlib.Path("apps/game/parts")
manifest = pathlib.Path("apps/game/parts.json")
inv = parts / "018d_game_inventory_wardrobe.txt"

KODE = r'''        _benda(id) {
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
          const grid = document.getElementById('inv-grid');
          for (let i = grid.querySelectorAll('.inv-cell').length; i < 30; i++) grid.insertAdjacentHTML('beforeend', '<span class="tas-kosong"></span>');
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
          this._posisiPopup();
        }

        _posisiPopup() {
          const pop = document.getElementById('inv-detail'), sel = document.querySelector('#inv-grid .inv-cell.sel');
          pop.classList.toggle('show', !!(this._popup && sel && !this.wdOpen));
          if (!pop.classList.contains('show')) return;
          const r = sel.getBoundingClientRect();
          pop.style.left = Math.max(8, Math.min(window.innerWidth - 270, r.right + 10)) + 'px';
          pop.style.top = Math.max(8, Math.min(window.innerHeight - pop.offsetHeight - 8, r.top)) + 'px';
        }

        _pasangTas(layar) {
          const css = document.createElement('style');
          css.id = 'tas-css';
          css.textContent = `
            #inventory-screen .inv-cell,#inventory-screen .inv-ps,#inventory-screen .tas-kosong{background:radial-gradient(circle,#2a2620,#141210)!important;border:1px solid #6b5630!important;border-radius:4px;clip-path:none!important}
            #inventory-screen .tas-kosong{aspect-ratio:1;opacity:.55}
            #inventory-screen .inv-cell.sel,#inventory-screen .inv-ps:hover{border-color:#f2c96b!important;box-shadow:0 0 10px #f2c96b88!important}
            #inventory-screen .inv-tab.on,#inventory-screen .inv-q.eq{background:#8a6a2c!important;border-color:#f2c96b!important;color:#fff!important}
            #inventory-screen .tas-3d{width:100%;height:100%;object-fit:contain;pointer-events:none}
            #inventory-screen .inv-ps i{height:46px}
            #inventory-screen .wd-i .tas-3d{width:64px;height:64px}
            #inventory-screen #inv-pv{background:radial-gradient(ellipse 55% 9% at 50% 90%,#4fc3ff99,transparent 70%)}
            #inventory-screen .inv-detail{display:none;position:fixed;z-index:200;width:260px;background:#171410!important;border:1px solid #f2c96b!important;border-radius:6px;box-shadow:0 8px 24px #000c}
            #inventory-screen .inv-detail.show{display:flex}
            #inventory-screen .tas-judul{font-family:Georgia,serif;color:#f2d38a!important;letter-spacing:.12em}`;
          document.head.appendChild(css);
          const judul = [...layar.querySelectorAll('*')].find((e) => !e.children.length && /tas\s*&\s*karakter/i.test(e.textContent));
          if (judul) { judul.textContent = 'TAS INVENTORY'; judul.classList.add('tas-judul'); }
          layar.addEventListener('click', (e) => {
            if (e.target.closest('#inv-detail')) return;
            this._popup = !!e.target.closest('.inv-cell');
            setTimeout(() => this._posisiPopup(), 0);
          }, true);
        }

'''

s, m = inv.read_bytes().decode(), manifest.read_text()
tanda = "if (this._pv) this._syncPreview();"
entry = f'"{inv.name}"'
if "_hiasTas" in s: sys.exit("BATAL: sudah terpasang")
if s.count(tanda) != 1 or m.count(entry) != 1: sys.exit("BATAL: tidak ketemu")
inv.write_bytes(s.replace(tanda, "this._hiasTas();\n          " + tanda).encode())
(parts / "018d2_inventory_3d.txt").write_text(KODE)
manifest.write_text(m.replace(entry, entry + ',\n    "018d2_inventory_3d.txt"'))
print("TERPASANG")
