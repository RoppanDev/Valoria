import io, pathlib, subprocess, sys

parts = pathlib.Path("apps/game/parts")
manifest = pathlib.Path("apps/game/parts.json")
dist = pathlib.Path("dist/valoria_survivor.html")
old = parts / "011_armor_modular_per_slot_helm.txt"

# (nama baru, baris awal, teks yang harus ada di baris itu)
cuts = [
    ("011a_armor_modular.txt", 1, b""),
    ("011b_mesh_monster.txt", 367, b"createMonsterMesh"),
    ("011c_toko_dan_npc.txt", 456, b"_createShopSignTexture"),
    ("011d_bangunan_dan_dekorasi.txt", 865, b"createHouse("),
]

def build():
    subprocess.run([sys.executable, "tools/build.py"], check=True)

lines = io.BytesIO(old.read_bytes()).readlines()
for name, start, mark in cuts:
    if mark not in lines[start - 1]:
        sys.exit(f"BATAL: baris {start} bukan {mark.decode()}")

build()
before = dist.read_bytes()
old_data = old.read_bytes()
old_manifest = manifest.read_bytes()
entry = f'"{old.name}"'.encode()
if old_manifest.count(entry) != 1:
    sys.exit("BATAL: nama 011 di parts.json tidak ketemu")

ok = False
try:
    ends = [c[1] - 1 for c in cuts[1:]] + [len(lines)]
    for (name, start, _), end in zip(cuts, ends):
        (parts / name).write_bytes(b"".join(lines[start - 1:end]))
    new_entry = ",\n    ".join(f'"{c[0]}"' for c in cuts).encode()
    manifest.write_bytes(old_manifest.replace(entry, new_entry))
    old.unlink()
    build()
    ok = dist.read_bytes() == before
finally:
    if not ok:
        old.write_bytes(old_data)
        manifest.write_bytes(old_manifest)
        for c in cuts:
            (parts / c[0]).unlink(missing_ok=True)
        dist.write_bytes(before)
        print("GAGAL: semua dikembalikan seperti semula")

if ok:
    doc = pathlib.Path("docs/PETA_FILE.md")
    doc.parent.mkdir(exist_ok=True)
    doc.write_text(
        "# Peta file (apps/game/parts)\n\n"
        "File berlabel DATA jangan dibuka AI. Edit sumber, jangan dist.\n\n"
        "- 011a_armor_modular: armor dan pakaian\n"
        "- 011b_mesh_monster: model monster\n"
        "- 011c_toko_dan_npc: toko dan NPC\n"
        "- 011d_bangunan_dan_dekorasi: bangunan, sumur, lampu, pagar\n"
    )
    print("BERHASIL: hasil build sama persis")
