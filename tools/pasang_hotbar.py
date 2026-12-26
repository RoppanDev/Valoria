import pathlib, re, sys

parts = pathlib.Path("apps/game/parts")
files = {f: f.read_bytes().decode() for f in parts.glob("01[68]*.txt")}
def cari(awalan): return next(f for f in files if f.name.startswith(awalan))
ui, tas, inv, combat = cari("016_"), cari("018d2_"), cari("018d_"), cari("018e_")

HUD = r'''        hotbar(player) {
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

'''

PILIH = r'''        _selectWeaponSlot(nomor) {
          const id = UI.hotbar(this.player)[nomor - 1], w = CONFIG.weapons.find((x) => x.id === id);
          if (!w) return;
          this._pakaiSenjata(w.slot);
          UI.renderWeaponBar(this.player, (n) => this._selectWeaponSlot(n));
        }

'''

QUICK = r'''          const quick = UI.hotbar(p).map((id, i) => { const url = id ? this._ikonSenjata(id) : ''; return `<button class="inv-q${id && p.equippedWeaponId === id ? ' eq' : ''}" data-act="qs" data-v="${i + 1}"${id ? ' draggable="true"' : ''} style="height:52px">${url ? `<img class="tas-3d" src="${url}" alt="">` : i + 1}</button>`; }).join('');
'''

SERET = r'''        _ikonSenjata(id) { return this._ikon('w:' + id, () => LowPolyFactory.createWeaponMesh(id), [0, 0.5, -0.75]); }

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

'''

def antara(teks, awal, akhir, baru):
    if teks.count(awal) != 1 or teks.count(akhir) != 1: sys.exit("BATAL: tidak ketemu: " + awal.strip())
    return teks[:teks.index(awal)] + baru + teks[teks.index(akhir):]

if "_pakaiSenjata" in files[combat]: sys.exit("BATAL: sudah terpasang")
baru = dict(files)
baru[ui] = antara(baru[ui], "        renderWeaponBar(player, onSelectSlot) {", "        renderShop(", HUD)
baru[tas] = antara(baru[tas], "        _aturTas() {", "        _posisiPopup() {", SERET)
baru[inv], n = re.subn(r"          const quick = CONFIG\.weapons.*\r?\n", lambda m: QUICK, baru[inv])
if n != 1: sys.exit("BATAL: baris quick tidak ketemu")
kepala = "        _selectWeaponSlot(slotNumber) {"
if baru[combat].count(kepala) != 1: sys.exit("BATAL: _selectWeaponSlot tidak ketemu")
for f in baru:
    baru[f] = re.sub(r"_selectWeaponSlot\(([\w.]+\.slot)\)", r"_pakaiSenjata(\1)", baru[f])
baru[combat] = baru[combat].replace(kepala, PILIH + "        _pakaiSenjata(slotNumber) {")
for f, t in baru.items():
    if t != files[f]: f.write_bytes(t.encode())
print("TERPASANG")
