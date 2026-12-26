import pathlib, sys

loader = pathlib.Path("apps/game/parts/024_muat_map.txt")
studio = next(pathlib.Path("apps/studio-map/parts").glob("016_*.txt"))
s, t = loader.read_text(), studio.read_text()

ISI = r'''  function isi(d) {
    const g = window.valoriaGame, em = g.enemyMgr, ents = d.entities || [];
    const defs = window.VALORIA_DEFS || (window.VALORIA_DEFS = {});
    em.enemies.forEach((e) => { defs[e.def.id] = e.def; });
    const areas = ents.filter((e) => e.meta && defs[e.meta.mob]);
    if (areas.length) {
      em.enemies.forEach((e) => { g.world.scene.remove(e.mesh); e.hpWrap.remove(); });
      em.enemies.length = 0;
      let id = 1;
      areas.forEach((a) => {
        for (let i = 0; i < a.meta.count; i++) {
          const sudut = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * a.meta.radius;
          em.enemies.push(em._createEnemy(id++, defs[a.meta.mob], a.pos[0] + Math.cos(sudut) * r, a.pos[2] + Math.sin(sudut) * r, Math.random));
        }
      });
    }
    if (window.VALORIA_AIR) window.VALORIA_AIR.forEach((m) => g.world.scene.remove(m));
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(d.world.waterColor || '#2b7cb3'), roughness: 0.25, transparent: true, opacity: 0.78, side: THREE.DoubleSide });
    window.VALORIA_AIR = (d.waterTris || []).map((arr) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      g.world.scene.add(m);
      return m;
    });
    const awal = ents.find((e) => e.assetId === 'spawn_player');
    if (awal) g.player.position.set(awal.pos[0], window.VALORIA_MAP.height(awal.pos[0], awal.pos[2]), awal.pos[2]);
  }

'''

ubah_loader = [
    ("const bar = document.createElement('div');", ISI + "  const bar = document.createElement('div');"),
    ("c.box.min.y = min - 1.5; c.box.max.y = max + 9;\n    });", "c.box.min.y = min - 1.5; c.box.max.y = max + 9;\n    });\n    isi(d);"),
    ("world: { width: d.world.width, depth: d.world.depth }, terrain: d.terrain", "world: { width: d.world.width, depth: d.world.depth, waterColor: d.world.waterColor }, terrain: d.terrain, waterTris: d.waterTris, entities: (d.entities || []).filter((e) => String(e.assetId).startsWith('spawn'))"),
]
ubah_studio = [
    ("schemaVersion: 2, terrainData:", "waterTris: riverMeshesGroup.children.map((m) => Array.from(m.geometry.attributes.position.array, (v) => +v.toFixed(2))),\n        schemaVersion: 2, terrainData:"),
]
if "function isi(d)" in s: sys.exit("BATAL: sudah terpasang")
for text, changes in ((s, ubah_loader), (t, ubah_studio)):
    for old, _ in changes:
        if text.count(old) != 1: sys.exit("BATAL: tidak ketemu: " + old[:50])
for old, new in ubah_loader: s = s.replace(old, new)
for old, new in ubah_studio: t = t.replace(old, new)
loader.write_text(s)
studio.write_text(t)
print("TERPASANG")
