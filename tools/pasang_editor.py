#!/usr/bin/env python3
"""Edit aset dari library, simpanan permanen (aset + model vegetasi), angin vegetasi & tanpa kilau di game."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def one(pattern):
    found = sorted(ROOT.glob(pattern))
    if len(found) != 1:
        sys.exit(f"BATAL: {pattern} tidak ditemukan.")
    return found[0]

PUSTAKA = r"""  /* ---- Pustaka permanen: content/studio/library.studio.json ---- */
  let pustaka = null, pustakaSiap = false, antreSimpan = null, jejakVeg = '';

  function terapkanPustaka() {
    if (!pustaka) return;
    const aset = new Map(customCodeAssets.map((a) => [a.id, a]));
    (pustaka.assets || []).forEach((a) => aset.set(a.id, a));
    customCodeAssets = [...aset.values()];
    assetCodeOverrides = Object.assign({}, assetCodeOverrides, pustaka.overrides);
    assetAnimCfg = Object.assign({}, assetAnimCfg, pustaka.anim);
    if (Array.isArray(pustaka.veg)) {
      const simpanan = JSON.parse(JSON.stringify(pustaka.veg));
      const ada = new Set(simpanan.map((m) => m.id)), dipakai = new Set((state.world.vegetation || []).map((i) => i.t));
      /* Model milik map yang masih tertanam tetap dipertahankan. */
      state.world.vegModels = simpanan.concat((state.world.vegModels || []).filter((m) => !ada.has(m.id) && dipakai.has(m.id)));
      jejakVeg = JSON.stringify(state.world.vegModels);
      VEG.thumbs = {}; VEG.ref = null; vegUI(); vegCodeUI();
    }
  }

  function kirimPustaka() {
    if (!pustakaSiap) return;
    clearTimeout(antreSimpan);
    antreSimpan = setTimeout(async () => {
      pustaka = { valoriaStudio: 1, assets: customCodeAssets, overrides: assetCodeOverrides, anim: assetAnimCfg, veg: vegModels() };
      try {
        const res = await fetch('/api/save/studio/library', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pustaka)
        });
        if (!res.ok) throw new Error((await res.text()) || res.status);
        showToast('Tersimpan permanen di content/studio/', 'ok');
      } catch (e) {
        jejakVeg = '';
        showToast('BELUM tersimpan ke repo (server Rust mati?): ' + e.message, 'err');
      }
    }, 600);
  }

  async function muatPustaka() {
    try {
      const res = await fetch('/content/studio/library.studio.json', { cache: 'no-store' });
      if (res.ok) pustaka = await res.json();
      else if (res.status !== 404) throw new Error(res.status);
    } catch (e) { console.warn('Pustaka tidak terbaca:', e.message); return; }
    pustakaSiap = true;
    if (pustaka) {
      terapkanPustaka();
      compiledFactoryCache.clear(); assetThumbCache.clear();
      state.entities.forEach((e) => mountEntityMesh(e));
      renderAssetLibrary(); refreshOutliner();
    } else if (customCodeAssets.length || Object.keys(assetCodeOverrides).length) {
      kirimPustaka(); /* pindahkan editan lama di browser ini ke repo */
    }
    /* Setiap perubahan model vegetasi (kode, warna, gambar, slider) ikut disimpan. */
    setInterval(() => {
      const kini = JSON.stringify(vegModels());
      if (kini !== jejakVeg) { jejakVeg = kini; kirimPustaka(); }
    }, 1500);
  }

  /** Membuka editor layar penuh untuk sebuah aset di library. */
  function editAsset(a) {
    if (focus) exitFocusMode();
    const code = getEditableCodeForEntity({ assetId: a.id, name: a.name, meta: {} });
    enterFocusMode(null);
    fillForm({ id: a.id, name: a.name, cat: a.cat, col: a.col, colMode: a.colMode, code }, true);
    focus.autoId = false; /* simpan menimpa aset ini, bukan membuat salinan */
    resetFocusPose(); isolateFocus();
    focus.appliedCode = $('#ca-code-input').value;
    setCodeStatus(true, '✓ Mengedit aset "' + a.name + '". Tekan Simpan untuk menyimpan.');
  }

"""

TOMBOL = """const edit = document.createElement('span');
        edit.textContent = '✎ Edit';
        edit.className = 'btn-edit-aset';
        edit.style.cssText = 'display:block;width:100%;text-align:center;font-size:10px;padding:3px;border-radius:5px;background:#0e7490;color:#fff';
        edit.onclick = (ev) => { ev.stopPropagation(); editAsset(a); };
        if (a.cat !== 'npc' && !customPrefabs.includes(a)) card.appendChild(edit);
        """

ANGIN = r"""  /** Angin dan tekukan rumput, memakai shader yang sama dengan Map Studio. */
  let loopAngin = 0;
  function angin(d) {
    const B = d.baked || {}, g = window.valoriaGame;
    cancelAnimationFrame(loopAngin);
    if (!B.angin) return;
    const vegU = { uTime: { value: 0 }, uPlayer: { value: new THREE.Vector3(1e6, 0, 1e6) } };
    const buat = new Function('THREE', 'vegU', 'return (' + B.angin + ')')(THREE, vegU);
    window.VALORIA_HIASAN.forEach((o) => o.traverse((m) => {
      const lama = m.material, s = lama && lama.userData && lama.userData.sway;
      if (s) m.material = buat(lama.color, s, lama.map);
    }));
    const mulai = performance.now();
    const putar = (now) => {
      loopAngin = requestAnimationFrame(putar);
      vegU.uTime.value = (now - mulai) / 1000;
      vegU.uPlayer.value.copy(g.player.position);
    };
    loopAngin = requestAnimationFrame(putar);
  }

"""

EDITS = {
    "tools/server/src/main.rs": [(
        '"creatures" => Some(("creatures", ".creature.json", "valoriaCreature")),',
        '"creatures" => Some(("creatures", ".creature.json", "valoriaCreature")),\n'
        '        "studio" => Some(("studio", ".studio.json", "valoriaStudio")),')],
    "apps/studio-map/parts/002_*.txt": [(
        '<option value="single">Hanya Objek Ini</option>\n                  <option value="global">Semua Tipe Ini</option>',
        '<option value="global">Semua Tipe Ini (tersimpan)</option>\n                  <option value="single">Hanya Objek Ini</option>')],
    "apps/studio-map/parts/015_*.txt": [
        ("card.onclick = () => {\n          state.activeAssetId = a.id;", TOMBOL + "card.onclick = () => {\n          state.activeAssetId = a.id;"),
        ("localStorage.setItem(CUSTOM_CODE_KEY, JSON.stringify({ assets: customCodeAssets, overrides: assetCodeOverrides, anim: assetAnimCfg }));\n        } else {",
         "persistCustomCode();\n        } else {"),
        ("function persistCustomCode() {\n", "function persistCustomCode() {\n      kirimPustaka();\n"),
    ],
    "apps/studio-map/parts/016_*.txt": [
        ("assetAnimCfg = d.assetAnimCfg || {};\n", "assetAnimCfg = d.assetAnimCfg || {};\n      terapkanPustaka(); /* pustaka repo menang atas salinan lama di file proyek */\n"),
        ("  function simpan(d) {", PUSTAKA + "  function simpan(d) {"),
        ("d.baked = { collider,", "d.baked = { angin: vegMaterial.toString(), collider,"),
    ],
    "apps/studio-map/parts/019_*.txt": [
        ("if (loaded) vegUI();", "if (loaded) { vegUI(); vegCodeUI(); }"),
        ("if (p.anim) assetAnimCfg = p.anim; }\n      } catch (e) {}\n", "if (p.anim) assetAnimCfg = p.anim; }\n      } catch (e) {}\n      setTimeout(muatPustaka, 0);\n"),
        ("if (!d || (!d.wind && !d.bend)) return m;\n", "if (!d || (!d.wind && !d.bend)) return m;\n      m.userData.sway = { wind: d.wind, speed: d.speed, bend: d.bend };\n"),
    ],
    "apps/game/parts/024_muat_map.txt": [
        ("  function simpan(d) {", ANGIN + "  function simpan(d) {"),
        ("    hias(d);\n", "    hias(d);\n    angin(d);\n"
         "    /* Kilau bawaan game dimatikan; kabut mengikuti setelan map. */\n"
         "    const dunia = window.valoriaGame.world;\n"
         "    if (dunia.dustMotes) dunia.dustMotes.visible = false;\n"
         "    if (dunia.scene.fog && d.world.fogDensity !== undefined) dunia.scene.fog = new THREE.FogExp2(dunia.scene.fog.color.getHex(), d.world.fogDensity);\n"),
    ],
}

if "muatPustaka" in one("apps/studio-map/parts/016_*.txt").read_text(encoding="utf-8"):
    sys.exit("Sudah terpasang.")

result = {}
for pattern, edits in EDITS.items():
    path = one(pattern)
    raw = path.read_bytes().decode("utf-8")
    crlf = "\r\n" in raw
    text = raw.replace("\r\n", "\n")
    if "muatPustaka" in text:
        sys.exit("Sudah terpasang.")
    for old, new in edits:
        if text.count(old) != 1:
            sys.exit(f"BATAL: kode di {path.name} tidak sesuai dugaan ({old[:50]!r}). Tidak ada yang diubah.")
        text = text.replace(old, new)
    result[path] = text.replace("\n", "\r\n") if crlf else text
for path, text in result.items():
    path.write_bytes(text.encode("utf-8"))
print("Terpasang. Lanjut: python3 tools/build.py")
