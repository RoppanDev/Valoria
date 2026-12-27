import pathlib, sys
p = next(pathlib.Path("apps/studio-map/parts").glob("010_*.txt"))
s = p.read_bytes().decode()
lama = "      if (mainMode !== 'none' && mainType !== 'none') {"
baru = """      // Aset berkode custom yang mendaftarkan lantainya sendiri tidak memakai kotak utama preset
      const lantaiKode = !!(ent.customCode || assetCodeOverrides[ent.assetId]) && (ent.subColliders || []).some((c) => c.mode === 'walkable_deck');
      if (!lantaiKode && mainMode !== 'none' && mainType !== 'none') {"""
if "lantaiKode" in s: sys.exit("BATAL: sudah terpasang")
if s.count(lama) != 1: sys.exit("BATAL: baris tidak ketemu")
p.write_bytes(s.replace(lama, baru).encode())
print("TERPASANG")
