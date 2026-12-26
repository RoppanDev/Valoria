import pathlib, re, sys

p = pathlib.Path("apps/game/parts/018d2_inventory_3d.txt")
s = p.read_text()

SERET = r'''        _aturTas() {
          const layar = document.getElementById('inventory-screen'), grid = document.getElementById('inv-grid'), p = this.player;
          if (!this._posisi) { try { this._posisi = JSON.parse(localStorage.getItem('valoria_tas_v1')) || {}; } catch (e) { this._posisi = {}; } }
          const isi = new Array(30).fill(null), sisa = [];
          grid.querySelectorAll('.inv-cell').forEach((el) => {
            const id = el.dataset.v;
            if (id === p.equippedWeaponId) return;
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
          const tangan = layar.querySelector('.inv-ps[data-act="cyclew"]');
          if (tangan) tangan.draggable = true;
          if (!this._seretSiap) this._pasangSeret(layar);
        }

        _pasangSeret(layar) {
          this._seretSiap = true;
          const tip = document.createElement('div');
          tip.id = 'tas-tip';
          tip.style.cssText = 'display:none;position:fixed;z-index:210;width:240px;padding:10px 12px;background:#171410;border:1px solid #f2c96b;border-radius:6px;color:#ddd;font-size:12px;pointer-events:none';
          layar.appendChild(tip);
          const sasaranSenjata = (t) => t.closest('.inv-ps[data-act="cyclew"], .inv-q');
          const senjata = (id) => CONFIG.weapons.find((w) => w.id === id);
          const sembunyi = () => { tip.style.display = 'none'; };
          layar.addEventListener('mousemove', (e) => {
            const el = e.target.closest('.inv-cell, .inv-ps[data-act="cyclew"]');
            const id = el && (el.classList.contains('inv-cell') ? el.dataset.v : this.player.equippedWeaponId);
            const item = id && this._invItems().find((i) => i.id === id);
            if (!item || this._seret || document.querySelector('#inv-detail.show')) return sembunyi();
            tip.innerHTML = `<b style="color:#fff">${item.name}</b><br>${item.desc}`;
            tip.style.display = 'block';
            tip.style.left = Math.min(window.innerWidth - 260, e.clientX + 16) + 'px';
            tip.style.top = Math.min(window.innerHeight - tip.offsetHeight - 8, e.clientY + 16) + 'px';
          });
          layar.addEventListener('mouseleave', sembunyi);
          layar.addEventListener('dragstart', (e) => {
            const el = e.target.closest('.inv-cell, .inv-ps[data-act="cyclew"]');
            if (!el) return;
            const tas = el.classList.contains('inv-cell');
            this._seret = { id: tas ? el.dataset.v : this.player.equippedWeaponId, tas };
            e.dataTransfer.setData('text/plain', this._seret.id);
            this._popup = false; this._posisiPopup(); sembunyi();
          });
          layar.addEventListener('dragend', () => { this._seret = null; });
          const boleh = (t) => {
            if (!this._seret) return false;
            if (sasaranSenjata(t)) return this._seret.tas && !!senjata(this._seret.id);
            return this._seret.tas && !!t.closest('#inv-grid [data-i]');
          };
          layar.addEventListener('dragover', (e) => { if (boleh(e.target)) e.preventDefault(); });
          layar.addEventListener('drop', (e) => {
            if (!boleh(e.target)) return;
            e.preventDefault();
            const id = this._seret.id, pos = this._posisi;
            this._seret = null;
            if (sasaranSenjata(e.target)) {
              const lama = this.player.equippedWeaponId, w = senjata(id);
              if (pos[id] !== undefined) pos[lama] = pos[id];
              delete pos[id];
              const tombol = layar.querySelector('.inv-q[data-v="' + w.slot + '"]');
              if (tombol) tombol.click();
            } else {
              const tujuan = +e.target.closest('#inv-grid [data-i]').dataset.i, asal = pos[id];
              Object.keys(pos).forEach((k) => { if (pos[k] === tujuan && k !== this.player.equippedWeaponId) pos[k] = asal; });
              pos[id] = tujuan;
            }
            try { localStorage.setItem('valoria_tas_v1', JSON.stringify(pos)); } catch (err) {}
            this._renderInventory();
          });
        }

'''

lama, n = re.subn(r"          const grid = document\.getElementById\('inv-grid'\);\n          for \(let i = grid.*\n", "", s)
tanda = "        _posisiPopup() {"
akhir = "          this._posisiPopup();\n        }\n\n" + tanda
if "_aturTas" in s: sys.exit("BATAL: sudah terpasang")
if n != 1 or lama.count(akhir) != 1: sys.exit("BATAL: tidak ketemu")
p.write_text(lama.replace(akhir, "          this._aturTas();\n" + akhir).replace(tanda, SERET + tanda))
print("TERPASANG")
