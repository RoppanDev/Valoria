/* ===== Meja Enchant: kamera sinematik, panel, dan hasil berhasil/gagal ===== */
(function () {
  'use strict';
  var MAKS = 10, PELUANG = [100, 90, 80, 70, 60, 50, 40, 30, 25, 20];
  var aktif = null;

  function el(tag, css, teks) { var n = document.createElement(tag); n.style.cssText = css; if (teks) n.textContent = teks; return n; }

  function buka(st) {
    var g = window.valoriaGame;
    if (aktif || !g) return;
    var p = g.player, cam = g.world.camera, r = g.world.renderer;
    var meja = new THREE.Vector3(st.pos[0], st.pos[1], st.pos[2]);
    var arah = new THREE.Vector3(p.position.x - meja.x, 0, p.position.z - meja.z);
    if (arah.lengthSq() < 0.01) arah.set(0, 0, 1);
    arah.normalize();
    var lihat = meja.clone(); lihat.y += 1.35;
    // Pilih sudut kamera yang tidak terhalang, mulai dari sisi pemain.
    var benda = [], sinar = new THREE.Raycaster(), sudutAwal = Math.atan2(arah.x, arah.z), tujuan = null, terjauh = -1;
    g.world.scene.traverseVisible(function (o) { if (o.isMesh && o.material && !o.material.transparent && o.material.type !== 'ShaderMaterial') benda.push(o); });
    [0, 0.79, -0.79, 1.57, -1.57, 2.36, -2.36, 3.14].some(function (geser) {
      var calon = new THREE.Vector3(meja.x + Math.sin(sudutAwal + geser) * 3.8, meja.y + 2.9, meja.z + Math.cos(sudutAwal + geser) * 3.8);
      var ke = calon.clone().sub(lihat), jarak = ke.length();
      sinar.set(lihat, ke.normalize()); sinar.near = 1.1; sinar.far = jarak;
      var kena = [];
      try { kena = sinar.intersectObjects(benda, false); } catch (e) {}
      var bebas = kena.length ? kena[0].distance : jarak;
      if (bebas > terjauh) { terjauh = bebas; tujuan = lihat.clone().addScaledVector(ke, Math.max(1.8, bebas - 0.3)); }
      return !kena.length;
    });
    var posisi = cam.position.clone(), asal = p.position.clone(), goyang = 0;

    var tubuh = p.rig && p.rig.root;
    var asliRender = r.render;
    r.render = function (scene, kamera) {
      if (scene === g.world.scene) {
        posisi.lerp(tujuan, 0.08);
        kamera.position.copy(posisi);
        if (goyang > 0.005) { kamera.position.x += (Math.random() - 0.5) * goyang; kamera.position.y += (Math.random() - 0.5) * goyang; goyang *= 0.9; }
        kamera.lookAt(lihat);
        p.position.copy(asal);
        if (tubuh) tubuh.visible = false;
      }
      asliRender.apply(this, arguments);
    };
    if (document.exitPointerLock) document.exitPointerLock();

    var layar = el('div', 'position:fixed;inset:0;z-index:9000;font:14px system-ui,sans-serif;color:#fff');
    var panel = el('div', 'position:absolute;left:50%;bottom:16px;transform:translateX(-50%);width:min(360px,92vw);background:#130f22ee;border:1px solid #8b5cf6;border-radius:14px;padding:14px;text-align:center');
    var judul = el('div', 'font-weight:700;font-size:16px'), info = el('div', 'margin:6px 0;opacity:.85'), hasil = el('div', 'min-height:24px;font-weight:800;font-size:18px');
    var css = 'margin:6px 4px 0;padding:10px 20px;border:0;border-radius:8px;color:#fff;font-weight:700;cursor:pointer;background:';
    var tempa = el('button', css + '#7c3aed', 'ENCHANT'), keluar = el('button', css + '#4b5563', 'Keluar');
    panel.append(judul, info, hasil, tempa, keluar); layar.appendChild(panel); document.body.appendChild(layar);

    function level() { return p.weaponLevels[p.equippedWeaponId] || 0; }
    function biaya() { return 50 * (level() + 1); }
    function segarkan() {
      var lv = level(), penuh = lv >= MAKS;
      judul.textContent = (p.equippedWeapon.name || p.equippedWeaponId) + ' +' + lv;
      info.textContent = penuh ? 'Level maksimal.' : 'Peluang ' + PELUANG[lv] + '% · Biaya ' + biaya() + ' G · Gold ' + p.gold + (lv >= 5 ? ' · Gagal: level turun 1' : '');
      tempa.disabled = penuh || p.gold < biaya();
      tempa.style.opacity = tempa.disabled ? 0.4 : 1;
    }
    var jeda = [];
    tempa.onclick = function () {
      var lv = level();
      if (lv >= MAKS || p.gold < biaya()) return;
      p.gold -= biaya();
      var berhasil = Math.random() * 100 < PELUANG[lv];
      st.fx = 'proses'; hasil.textContent = 'Menempa...'; hasil.style.color = '#c4b5fd';
      tempa.disabled = keluar.disabled = true;
      // Hasil diterapkan saat itu juga supaya tidak bisa diulang dengan memuat ulang.
      p.weaponLevels[p.equippedWeaponId] = berhasil ? lv + 1 : (lv >= 5 ? lv - 1 : lv);
      if (g._saveProgress) g._saveProgress();
      jeda.push(setTimeout(function () {
        st.fx = berhasil ? 'berhasil' : 'gagal'; goyang = berhasil ? 0.12 : 0.25;
        hasil.textContent = berhasil ? 'BERHASIL!' : 'GAGAL';
        hasil.style.color = berhasil ? '#ffd35a' : '#ff5a4f';
        keluar.disabled = false; segarkan();
        jeda.push(setTimeout(function () { st.fx = 'idle'; }, 2200));
      }, 2000));
    };
    function tutup() {
      if (keluar.disabled) return;
      jeda.forEach(clearTimeout); st.fx = 'idle';
      r.render = asliRender; if (tubuh) tubuh.visible = true;
      window.removeEventListener('keydown', tahan, true);
      layar.remove(); aktif = null;
    }
    function tahan(e) { e.stopImmediatePropagation(); if (e.code === 'Escape') tutup(); }
    window.addEventListener('keydown', tahan, true);
    keluar.onclick = tutup;
    aktif = layar; segarkan();
  }

  window.valoriaEnchant = { buka: buka };
})();
