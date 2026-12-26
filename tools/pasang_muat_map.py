import pathlib, sys

parts = pathlib.Path("apps/game/parts")
manifest = pathlib.Path("apps/game/parts.json")
tinggi = parts / "006_section_id_settings_overlay_aria.txt"
akhir = parts / "023_pembuat_aset_dipakai_studio_game.txt"

LOADER = r'''<script>
(() => {
  const KEY = 'valoria_map_terrain_v1';
  function pakai(d) {
    const t = d && d.terrain, w = d && d.world;
    if (!t || !w || !w.width || !w.depth || t.heights.length !== (t.seg + 1) ** 2) throw new Error('Format map tidak cocok');
    const n = t.seg, clip = (v) => Math.max(0, Math.min(n, v));
    const idx = (ix, iz) => clip(iz) * (n + 1) + clip(ix);
    const grid = (x, z) => [(x / w.width + 0.5) * n, (z / w.depth + 0.5) * n];
    window.VALORIA_MAP = { height(x, z) {
      const [gx, gz] = grid(x, z), x0 = Math.floor(gx), z0 = Math.floor(gz), fx = gx - x0, fz = gz - z0;
      const h = (a, b) => t.heights[idx(a, b)];
      return (h(x0, z0) * (1 - fx) + h(x0 + 1, z0) * fx) * (1 - fz) + (h(x0, z0 + 1) * (1 - fx) + h(x0 + 1, z0 + 1) * fx) * fz;
    } };
    window.valoriaGame.world.chunks.forEach((c) => {
      const g = c.group.children[0].geometry, p = g.attributes.position, col = g.attributes.color;
      let min = Infinity, max = -Infinity;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), y = window.VALORIA_MAP.height(x, z);
        p.setY(i, y); min = Math.min(min, y); max = Math.max(max, y);
        const [gx, gz] = grid(x, z), k = idx(Math.round(gx), Math.round(gz)) * 3;
        if (t.colors) col.setXYZ(i, t.colors[k], t.colors[k + 1], t.colors[k + 2]);
      }
      p.needsUpdate = col.needsUpdate = true;
      g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox();
      c.box.min.y = min - 1.5; c.box.max.y = max + 9;
    });
  }

  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:99999;display:flex;gap:6px';
  bar.innerHTML = '<button type="button">Muat Map</button><button type="button">Map Asli</button><input type="file" accept=".json" hidden>';
  document.body.appendChild(bar);
  const [muat, asli, file] = bar.children;
  muat.onclick = () => file.click();
  asli.onclick = () => { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); };
  file.onchange = async () => {
    try {
      const d = JSON.parse(await file.files[0].text());
      pakai(d);
      try { localStorage.setItem(KEY, JSON.stringify({ world: { width: d.world.width, depth: d.world.depth }, terrain: d.terrain })); } catch (e) {}
    } catch (e) { alert('Gagal muat map: ' + e.message); }
    file.value = '';
  };

  const tunggu = setInterval(() => {
    const g = window.valoriaGame;
    if (!g || !g.world || !g.world.chunks || !g.world.chunks.length) return;
    clearInterval(tunggu);
    try { const s = localStorage.getItem(KEY); if (s) pakai(JSON.parse(s)); } catch (e) { console.warn(e); }
  }, 300);
})();
</script>
'''

sig = b"function getTerrainHeight(x, z) {"
a, b, m = tinggi.read_bytes(), akhir.read_bytes(), manifest.read_bytes()
entry = f'"{akhir.name}"'.encode()
pos = b.rfind(b"</body>")
if b"VALORIA_MAP" in a: sys.exit("BATAL: sudah terpasang")
if a.count(sig) != 1: sys.exit("BATAL: getTerrainHeight tidak ketemu")
if pos < 0: sys.exit("BATAL: </body> tidak ada di 023")
if m.count(entry) != 1: sys.exit("BATAL: 023 tidak ada di parts.json")

tinggi.write_bytes(a.replace(sig, sig + b"\n        if (window.VALORIA_MAP) return window.VALORIA_MAP.height(x, z);"))
akhir.write_bytes(b[:pos])
(parts / "024_muat_map.txt").write_text(LOADER)
(parts / "025_penutup.txt").write_bytes(b[pos:])
manifest.write_bytes(m.replace(entry, entry + b',\n    "024_muat_map.txt",\n    "025_penutup.txt"'))
print("TERPASANG")
