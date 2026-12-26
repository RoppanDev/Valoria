import pathlib, sys

toko = next(pathlib.Path("apps/game/parts").glob("018e_*.txt"))
loader = pathlib.Path("apps/game/parts/024_muat_map.txt")
s, t = toko.read_text(), loader.read_text()

NPC = r'''let daftar = CONFIG.shops;
          if (window.VALORIA_NPC_ENT) {
            const p = this.player.position;
            let sapa = '', dekat = 6;
            daftar = [];
            window.VALORIA_NPC_ENT.forEach(({ e, mesh }) => {
              const x = e.pos[0], z = e.pos[2], jarak = Math.hypot(p.x - x, p.z - z);
              const shop = CONFIG.shops.find((c) => 'npc_' + c.id === e.assetId);
              if (shop) daftar.push({ ...shop, x, z, rotY: 0, interactOffsetZ: 0 });
              if (mesh) {
                const tuju = jarak < 6 ? Math.atan2(p.x - x, p.z - z) : (e.rot ? e.rot[1] : 0);
                mesh.rotation.y += Math.atan2(Math.sin(tuju - mesh.rotation.y), Math.cos(tuju - mesh.rotation.y)) * 0.1;
              }
              if (jarak < dekat) {
                dekat = jarak;
                sapa = shop ? shop.npcName + ': ' + shop.greeting : e.name + ': Halo! Hati-hati di luar sana.';
              }
            });
            let el = document.getElementById('npc-sapa');
            if (!el) {
              el = document.createElement('div');
              el.id = 'npc-sapa';
              el.style.cssText = 'position:fixed;left:50%;bottom:190px;transform:translateX(-50%);z-index:50;max-width:80vw;padding:10px 16px;border-radius:10px;background:rgba(15,20,28,.85);color:#fff;pointer-events:none';
              document.body.appendChild(el);
            }
            el.textContent = sapa;
            el.style.display = sapa && this.state === 'playing' ? 'block' : 'none';
          }
          '''

awal, loop = "let nearestShop = null", "CONFIG.shops.forEach((shop) => {"
tanpa, tanah = "if (!B) return;", "    new THREE.TextureLoader().load(B.tanah"
if "VALORIA_NPC_ENT" in s + t: sys.exit("BATAL: sudah terpasang")
for teks, tanda in ((s, awal), (s, loop), (t, tanpa), (t, tanah)):
    if teks.count(tanda) != 1: sys.exit("BATAL: tidak ketemu: " + tanda)

s = s.replace(awal, NPC + awal).replace(loop, "daftar.forEach((shop) => {")
t = t.replace(tanpa, "window.VALORIA_NPC_ENT = null;\n    " + tanpa)
t = t.replace(tanah, """    window.VALORIA_NPC_ENT = (d.entities || []).filter((e) => String(e.assetId).startsWith('npc_')).map((e) => ({
      e, mesh: window.VALORIA_HIASAN[0].children.find((m) => Math.hypot(m.position.x - e.pos[0], m.position.z - e.pos[2]) < 0.05)
    }));
""" + tanah)
toko.write_text(s)
loader.write_text(t)
print("TERPASANG")
