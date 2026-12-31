/* Tampilan HP: tombol layar penuh (semua aplikasi) dan tata letak Studio Map. Tampilan PC tidak berubah. */
(function () {
  'use strict';
  if (!window.matchMedia('(pointer: coarse)').matches) return;
  var akar = document.documentElement;

  function tombol(teks, label, kelas, aksi) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = kelas; b.textContent = teks;
    b.title = label; b.setAttribute('aria-label', label);
    b.addEventListener('click', function (e) { e.stopPropagation(); aksi(); });
    return b;
  }

  function layarPenuh() {
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    if (!akar.requestFullscreen) {
      window.alert('Browser ini tidak mendukung layar penuh. Di iPhone: Bagikan > Tambahkan ke Layar Utama, lalu buka dari ikonnya.');
      return;
    }
    akar.requestFullscreen({ navigationUI: 'hide' }).then(function () {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {});
    }).catch(function () {});
  }

  var CSS = [
    'body.m-map header{height:52px!important;overflow-x:auto;overflow-y:hidden;gap:8px}',
    'body.m-map header>*{flex:none!important}',
    'body.m-map header button{min-height:40px;min-width:40px}',
    'body.m-map header .hidden.sm\\:block{display:block!important}',
    'body.m-map #btn-toggle-assets,body.m-map #btn-toggle-inspector,body.m-map footer,body.m-map .rz,body.m-map #viewport-coords{display:none!important}',
    'body.m-map aside.w-11{width:48px!important;overflow-y:auto;padding-bottom:8px}',
    'body.m-map aside.w-11 button{width:42px!important;height:42px!important;flex:none}',
    'body.m-map #left-drawer,body.m-map #right-drawer{display:none!important;position:absolute;top:0;bottom:0;z-index:60;width:min(300px,70vw)!important;box-shadow:0 0 24px #000a}',
    'body.m-map #left-drawer{left:48px}',
    'body.m-map #left-panel-assets{overflow-y:auto}','body.m-map #left-panel-assets>*{flex:none!important}',
    'body.m-map #right-drawer{right:0}',
    'body.m-map.m-kiri #left-drawer,body.m-map.m-kanan #right-drawer{display:flex!important}',
    'body.m-map #viewport-container>div.absolute.top-2{flex-wrap:nowrap!important;overflow-x:auto;align-items:center;justify-content:flex-start;gap:8px}',
    'body.m-map #viewport-container>div.absolute.top-2>*{flex:none!important;flex-wrap:nowrap!important}',
    'body.m-map #viewport-container>div.absolute.top-2 button{min-height:36px}',
    '.m-laci{position:absolute;bottom:10px;z-index:55;height:44px;padding:0 14px;border-radius:10px;border:1px solid #64748b;background:#111827e6;color:#fff;font:600 13px system-ui,sans-serif}',
    '#m-putar{display:none;position:fixed;inset:0;z-index:100001;background:#0f1014;color:#fff;align-items:center;justify-content:center;text-align:center;padding:24px;font:600 16px system-ui,sans-serif}',
    '@media (orientation:portrait){body.m-map #m-putar{display:flex}}'
  ].join('\n');

  function pasang() {
    var cepat = document.getElementById('hud-actions');
    var menu = document.querySelector('.btn-main-menu');
    var penuh = tombol('⛶', 'Layar penuh', cepat ? 'icon-btn' : 'btn-penuh', layarPenuh);
    if (cepat) cepat.appendChild(penuh);
    else {
      penuh.style.cssText = 'flex:none;min-width:40px;min-height:36px;border-radius:8px;border:1px solid #64748b;background:#1e293b;color:#fff;font-size:18px';
      if (menu) menu.insertAdjacentElement('afterend', penuh);
    }

    // Game: tombol layar penuh juga ada di Pengaturan, di samping Main Menu.
    var lanjut = document.getElementById('settings-resume');
    if (lanjut) {
      var diMenu = tombol('', 'Layar penuh', 'settings-resume-btn', layarPenuh);
      var tulisan = document.createElement('span');
      tulisan.textContent = 'LAYAR PENUH';
      diMenu.appendChild(tulisan);
      lanjut.parentElement.appendChild(diMenu);
    }

    // Setelah HP diputar, ukuran layar sering terlambat terbaca: samakan lagi ukuran render.
    if (cepat) setInterval(function () {
      var w = window.valoriaGame && window.valoriaGame.world;
      if (!w || document.hidden) return;
      var c = w.renderer.domElement, r = w.renderer.getPixelRatio();
      var lebar = c.clientWidth, tinggi = c.clientHeight;
      if (!lebar || !tinggi) return;
      if (Math.abs(c.width - Math.floor(lebar * r)) > 2 || Math.abs(c.height - Math.floor(tinggi * r)) > 2) {
        w.camera.aspect = lebar / tinggi;
        w.camera.updateProjectionMatrix();
        w.renderer.setSize(lebar, tinggi, false);
      }
    }, 500);

    var kiri = document.getElementById('left-drawer'), kanan = document.getElementById('right-drawer');
    if (!kiri || !kanan) return;   // tata letak di bawah khusus Studio Map
    var gaya = document.createElement('style');
    gaya.textContent = CSS;
    document.head.appendChild(gaya);
    document.body.classList.add('m-map');

    var area = document.getElementById('viewport-container');
    function laci(kelas, lain) {
      return function () {
        document.body.classList.remove(lain);
        document.body.classList.toggle(kelas);
      };
    }
    var a = tombol('☰ Aset', 'Panel aset', 'm-laci', laci('m-kiri', 'm-kanan'));
    var b = tombol('Objek ☰', 'Panel objek', 'm-laci', laci('m-kanan', 'm-kiri'));
    a.style.left = '10px'; b.style.left = '108px';
    area.append(a, b);
    // Sentuh viewport untuk menutup panel.
    var kanvas = document.getElementById('viewport-canvas');
    if (kanvas) kanvas.addEventListener('pointerdown', function () { document.body.classList.remove('m-kiri', 'm-kanan'); });

    var putar = document.createElement('div');
    putar.id = 'm-putar';
    putar.textContent = 'Putar HP ke posisi mendatar untuk memakai studio.';
    document.body.appendChild(putar);
    window.dispatchEvent(new Event('resize'));
  }

  if (document.readyState === 'complete') pasang();
  else window.addEventListener('load', pasang, { once: true });
})();
