import io, pathlib, subprocess, sys

parts = pathlib.Path("apps/game/parts")
manifest = pathlib.Path("apps/game/parts.json")

# file lama: [(file baru, baris awal, teks wajib di baris itu)]
PLAN = {
    "009_model_animasi_efek_goblin_studio.txt": [
        ("009a_model_goblin.txt", 1, ""),
        ("009b_efek_animasi_goblin.txt", 337, "spawnGoblinSlashEffect"),
        ("009c_golem.txt", 644, "golemEffects"),
        ("009d_lowpoly_factory_senjata.txt", 692, "LowPolyFactory"),
    ],
    "018_8_gameloop_input_handling_wardrobe.txt": [
        ("018a_game_inti_simpan.txt", 1, ""),
        ("018b_game_input.txt", 63, "_bindEvents"),
        ("018c_game_rumah_menu.txt", 331, "_toggleNearbyHouse"),
        ("018d_game_inventory_wardrobe.txt", 395, "openInventory"),
        ("018e_game_combat_loop.txt", 551, "_selectWeaponSlot"),
    ],
}

def build():
    subprocess.run([sys.executable, "tools/build.py"], check=True)

def snapshot():
    return {p: p.read_bytes() for p in pathlib.Path("dist").glob("*.html")}

old_manifest = manifest.read_bytes()
new_manifest = old_manifest
originals, chunks = {}, {}
for old_name, cuts in PLAN.items():
    data = (parts / old_name).read_bytes()
    lines = io.BytesIO(data).readlines()
    for name, start, mark in cuts:
        if mark.encode() not in lines[start - 1]:
            sys.exit(f"BATAL: {old_name} baris {start} bukan {mark}")
    ends = [c[1] - 1 for c in cuts[1:]] + [len(lines)]
    for (name, start, _), end in zip(cuts, ends):
        chunks[name] = b"".join(lines[start - 1:end])
    entry = f'"{old_name}"'.encode()
    if new_manifest.count(entry) != 1:
        sys.exit(f"BATAL: {old_name} tidak ketemu di parts.json")
    new_entry = ",\n    ".join(f'"{c[0]}"' for c in cuts).encode()
    new_manifest = new_manifest.replace(entry, new_entry)
    originals[old_name] = data

build()
before = snapshot()
ok = False
try:
    for name, data in chunks.items():
        (parts / name).write_bytes(data)
    manifest.write_bytes(new_manifest)
    for old_name in originals:
        (parts / old_name).unlink()
    build()
    ok = snapshot() == before
finally:
    if not ok:
        for old_name, data in originals.items():
            (parts / old_name).write_bytes(data)
        manifest.write_bytes(old_manifest)
        for name in chunks:
            (parts / name).unlink(missing_ok=True)
        for path, data in before.items():
            path.write_bytes(data)
        print("GAGAL: semua dikembalikan seperti semula")

if not ok:
    sys.exit(1)

with open("docs/PETA_FILE.md", "a") as doc:
    for name in chunks:
        doc.write(f"- {name[:-4]}\n")
print("BERHASIL: hasil build sama persis")
