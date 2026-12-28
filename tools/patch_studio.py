import pathlib, sys

parts = pathlib.Path("apps/studio-map/parts")
ubah = {
    "016_": [
        ("state.entities.forEach((e) => { const m = entityMeshMap.get(e.id); if (m && /^(spawn|npc_)/.test(String(e.assetId))) set(m, 'visible', false); });",
         "// objCull() (Test Walk / Tes Jarak) menyembunyikan objek jauh; kembalikan dulu supaya tidak ikut ter-bake hilang\n        state.entities.forEach((e) => { const m = entityMeshMap.get(e.id); if (m) set(m, 'visible', !e.hidden && !/^(spawn|npc_)/.test(String(e.assetId))); });"),
        ("const pohon = (state.world.vegetation || []).map((i) => {",
         "// samakan dengan vegRebuild: tanaman di jalan atau di bawah bangunan tidak punya tabrakan\n        const tapak = vegFootprints();\n        const pohon = (state.world.vegetation || []).map((i) => {"),
        ("return meta && meta.solid ? { x: i.x, z: i.z, r:",
         "return meta && meta.solid && !roadExcludeMap[vegCell(i.x, i.z)] && !vegUnder(tapak, i.x, i.z, Math.max(0.3, meta.solid * i.s)) ? { x: i.x, z: i.z, r:"),
    ],
    "019_": [
        ("currentCodeEntityRef.customCode = null; delete assetCodeOverrides[currentCodeEntityRef.assetId];",
         "currentCodeEntityRef.customCode = null; delete assetCodeOverrides[currentCodeEntityRef.assetId];\n        persistCustomCode(); // supaya reset tetap berlaku setelah reload"),
        ("assetThumbCache.delete(currentCodeEntityRef.assetId); mountEntityMesh(currentCodeEntityRef);",
         "assetThumbCache.delete(currentCodeEntityRef.assetId);\n        state.entities.filter((e) => e.assetId === currentCodeEntityRef.assetId).forEach((e) => mountEntityMesh(e));"),
    ],
}
hasil = {}
for awalan, daftar in ubah.items():
    f = next(parts.glob(awalan + "*.txt"))
    s = f.read_bytes().decode()
    for lama, baru in daftar:
        if baru in s: sys.exit("BATAL: sudah terpasang")
        if s.count(lama) != 1: sys.exit(f"BATAL: {f.name} tidak cocok di: {lama[:50]}")
        s = s.replace(lama, baru)
    hasil[f] = s
for f, s in hasil.items():
    f.write_bytes(s.encode())
print("TERPASANG")
