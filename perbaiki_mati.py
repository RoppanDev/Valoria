import re, pathlib, sys
# Monster mati: animasi + efek diputar dulu, baru hilang. Suara mati bawaan game dimatikan.
TANDA = '// == EFEK MATI MONSTER =='
JS = r"""// == EFEK MATI MONSTER ==
(() => {
  const LAMA = 4.0;      // detik sampai jasad hilang
  const TENGGELAM = 0.9; // detik terakhir: tenggelam dan mengecil
  SoundEngine.enemyDie = function () {};
  const warna = { slime: [0x7ee081, 0xd9ffd0], goblin: [0x8bbf4a, 0xe8d9a0], golem: [0x5cf6ff, 0x8a8f94] };
  const bentuk = new THREE.OctahedronGeometry(1, 0);
  const cincin = new THREE.RingGeometry(0.6, 0.8, 32);
  const partikel = [];
  function buat(scene, geo, color) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    scene.add(m); return m;
  }
  function ledakan(scene, e, jumlah, naik) {
    const c = warna[e.def.id] || [0xffffff, 0xcbd5e1], r = e.def.radius;
    for (let i = 0; i < jumlah; i++) {
      const m = buat(scene, bentuk, c[i % 2]), a = Math.random() * 6.283, v = (0.6 + Math.random() * 2.2) * r;
      m.position.set(e.x + Math.cos(a) * r * 0.4, e.y + 0.3 + Math.random() * r * 1.6, e.z + Math.sin(a) * r * 0.4);
      partikel.push({ m, t: 0, umur: 0.8 + Math.random() * 0.8, vx: Math.cos(a) * v, vy: naik + Math.random() * 2, vz: Math.sin(a) * v,
        g: naik > 1 ? 7 : -0.4, s: (0.05 + Math.random() * 0.08) * (0.6 + r) });
    }
    const m = buat(scene, cincin, c[0]); m.rotation.x = -Math.PI / 2; m.position.set(e.x, e.y + 0.12, e.z);
    partikel.push({ m, t: 0, umur: 0.7, ring: r * 2.6 });
  }
  function jalankanPartikel(dt) {
    for (let i = partikel.length - 1; i >= 0; i--) {
      const p = partikel[i], k = (p.t += dt) / p.umur;
      if (k >= 1) { p.m.parent && p.m.parent.remove(p.m); p.m.material.dispose(); partikel.splice(i, 1); continue; }
      p.m.material.opacity = 1 - k;
      if (p.ring) { p.m.scale.setScalar(0.2 + p.ring * k); continue; }
      p.vy -= p.g * dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
      p.m.scale.setScalar(p.s * (1 - k * 0.6)); p.m.rotation.x += dt * 5; p.m.rotation.y += dt * 4;
    }
  }
  function gerakMati(scene, e, t, elapsed) {
    if (e.golemModel) updateGolemAnimation(e.golemModel, 'death', t, elapsed + e.phase, e.golemAnimState);
    else if (e.goblinModel) updateGoblinAnimation(e.goblinModel, 'death', t, elapsed + e.phase, e.goblinAnimState, scene);
    else {
      const f = e.slimeModel && e.slimeModel.userData.projectAnimate;
      if (f) { try { f('death', t, elapsed + e.phase, e.mati.state); } catch (err) {} }
      const k = Math.min(1, t / 0.7), s = e.mati.skala;
      e.body.scale.set(s.x * (1 + 0.6 * k), s.y * (1 - 0.75 * k), s.z * (1 + 0.6 * k));
      e.body.position.y = 0; e.body.rotation.z = 0;
    }
  }
  const asli = EnemyManager.prototype.update;
  EnemyManager.prototype.update = function (dt, player, elapsedTime) {
    for (const e of this.enemies) if (!e.alive) { e.deathAnimTimer = 0; e.goblinDeathTimer = 0; }
    const hasil = asli.apply(this, arguments);
    for (const e of this.enemies) {
      if (e.alive) {
        if (e.mati) { e.mesh.scale.set(1, 1, 1); e.body.scale.copy(e.mati.skala); e.mesh.visible = true; e.mati = null; }
        continue;
      }
      if (!e.mati) {
        e.mati = { t: 0, state: {}, skala: e.body.scale.clone(), y: e.mesh.position.y, asap: false };
        e.y = e.mati.y; e.mesh.visible = true; e.hpWrap.style.display = 'none';
        ledakan(this.scene, e, 22, 2.5);
      }
      const m = e.mati;
      if (m.t >= LAMA) { e.mesh.visible = false; continue; }
      m.t += dt;
      if (m.t > 0.14) e.flashMats.forEach(x => { x.emissive.setHex(0); x.emissiveIntensity = 0; });
      e.mesh.visible = true;
      gerakMati(this.scene, e, m.t, elapsedTime);
      const k = Math.max(0, (m.t - (LAMA - TENGGELAM)) / TENGGELAM);
      if (k > 0) {
        if (!m.asap) { m.asap = true; ledakan(this.scene, e, 14, 0.5); }
        e.mesh.position.y = m.y - k * e.def.radius * 1.2;
        e.mesh.scale.setScalar(Math.max(0.01, 1 - 0.6 * k));
      }
      if (m.t >= LAMA) e.mesh.visible = false;
    }
    jalankanPartikel(dt);
    return hasil;
  };
})();
"""
POLA = re.compile(r"^[ \t]*window\.addEventListener\('DOMContentLoaded', \(\) => \{\s*window\.valoriaGame = new ValoriaGame\(\);", re.M)
ketemu = 0
for f in pathlib.Path('.').rglob('*'):
    if not f.is_file() or f.suffix not in ('.txt', '.js', '.html') or {'dist', 'node_modules', '.git'} & set(f.parts):
        continue
    s = f.read_bytes().decode('utf-8', 'ignore')
    if 'window.valoriaGame = new ValoriaGame();' not in s:
        continue
    if TANDA in s:
        print('Sudah diperbaiki:', f); ketemu += 1; continue
    m = POLA.search(s)
    if m:
        f.write_bytes((s[:m.start()] + JS + '\n' + s[m.start():]).encode('utf-8')); print('Beres:', f); ketemu += 1
    else:
        print('Gagal, tidak diubah:', f)
if not ketemu:
    sys.exit('Tidak ada file yang diubah.')
