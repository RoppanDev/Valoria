#!/usr/bin/env python3
"""Tabrakan objek map di game, dan vegetasi boleh tumbuh di bawah penanda spawn/NPC."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def one(pattern):
    found = sorted(ROOT.glob(pattern))
    if len(found) != 1:
        sys.exit(f"BATAL: {pattern} tidak ditemukan.")
    return found[0]

export = one("apps/studio-map/parts/016_*.txt")
veg = one("apps/studio-map/parts/019_*.txt")
game = one("apps/game/parts/024_muat_map.txt")

FISIKA = r"""  /** Tabrakan memakai data dan fungsi yang sama dengan mode jalan di Map Studio. */
  function fisika(d) {
    const B = d.baked || {};
    if (!B.collider || !B.fisika) { console.warn('Map belum membawa data tabrakan: Kirim ke Game ulang dari Studio.'); return; }
    const g = window.valoriaGame, W = g.world, pl = g.player;
    const jalan = new Function('return (' + B.fisika + ')')();
    const R = 0.45;
    /* Pintu belum bisa dibuka di game, jadi penghalang pintu tertutup dilewati dulu. */
    const cols = B.collider.filter((c) => c.when !== 'closed');
    const dekat = (x, z) => cols.filter((c) => Math.abs(c.x - x) < c.hw + c.hd + 4 && Math.abs(c.z - z) < c.hw + c.hd + 4);
    const tanah = window.VALORIA_MAP.height;
    const hitung = (x, z) => jalan(dekat(x, z), x, z, pl.position.y, pl.position.y + 1.85, R, tanah(x, z), 'Tanah', tanah);

    pl._resolveObstacles = (x, z) => { const r = hitung(x, z); return { x: r.x, z: r.z }; };

    /* Lantai, tangga, dan dek: hanya berlaku untuk tinggi pijakan pemain. */
    let memperbarui = false;
    window.VALORIA_MAP.height = (x, z) =>
      memperbarui && x === pl.position.x && z === pl.position.z ? hitung(x, z).supportY : tanah(x, z);
    const asliUpdate = pl.update;
    pl.update = function () {
      memperbarui = true;
      try { return asliUpdate.apply(this, arguments); } finally { memperbarui = false; }
    };

    /* Monster dan hewan: dinding diteruskan ke daftar penghalang game. */
    cols.forEach((c) => {
      if (c.mode === 'walkable_deck' || c.maxY - tanah(c.x, c.z) < 0.6) return;
      if (c.type === 'circle') { W.obstacles.push({ x: c.x, z: c.z, r: c.hw }); return; }
      const co = Math.abs(Math.cos(c.ry)), si = Math.abs(Math.sin(c.ry));
      const ex = c.hw * co + c.hd * si, ez = c.hw * si + c.hd * co;
      W.obstacles.push({ minX: c.x - ex, maxX: c.x + ex, minZ: c.z - ez, maxZ: c.z + ez });
    });
  }

"""

EDITS = {
    export: [(
        "d.baked = {",
        "const collider = state.entities.filter((e) => !e.hidden && !String(e.assetId).startsWith('spawn')).flatMap(getEntityColliderList);\n"
        "        d.baked = { collider, fisika: walkCollide.toString(),",
    )],
    veg: [(
        "entityMeshMap.forEach((grp) => {\n        if (!grp.visible) return;",
        "entityMeshMap.forEach((grp, id) => {\n        if (!grp.visible) return;\n"
        "        /* Penanda spawn dan NPC tidak menghalangi vegetasi. */\n"
        "        const ent = state.entities.find((e) => e.id === id), def = ent && getAssetDef(ent.assetId);\n"
        "        if (def && def.cat === 'npc') return;",
    )],
    game: [
        ("    isi(d);\n    hias(d);", "    isi(d);\n    hias(d);\n    fisika(d);"),
        ("  function simpan(d) {", FISIKA + "  function simpan(d) {"),
    ],
}

# Periksa semua dulu; tidak ada file yang diubah bila satu saja tidak cocok.
if "pl._resolveObstacles" in game.read_text(encoding="utf-8"):
    sys.exit("Sudah terpasang.")
result = {}
for path, edits in EDITS.items():
    text = path.read_text(encoding="utf-8")
    for old, new in edits:
        if text.count(old) != 1:
            sys.exit(f"BATAL: kode di {path.name} tidak sesuai dugaan ({old[:40]!r}).")
        text = text.replace(old, new)
    result[path] = text
for path, text in result.items():
    path.write_text(text, encoding="utf-8")
print("Tabrakan dan vegetasi spawn/NPC terpasang.")
