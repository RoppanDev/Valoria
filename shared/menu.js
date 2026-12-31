/* Tombol "Main Menu" untuk game dan semua studio. Menuju launcher di "/". */
(function () {
  'use strict';

  function buat(kelas, teks, tanya) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn-main-menu ' + kelas;
    b.title = 'Main Menu';
    b.setAttribute('aria-label', 'Main Menu');
    b.textContent = teks;
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      if (tanya && !window.confirm('Kembali ke Main Menu? Pastikan perubahan sudah disimpan.')) return;
      window.location.href = '/';
    });
    return b;
  }

  function pasang() {
    if (location.protocol === 'file:' || document.querySelector('.btn-main-menu')) return;

    // Game: hanya di Pengaturan, sejajar dengan tombol Lanjutkan, rata tengah.
    var lanjut = document.getElementById('settings-resume');
    if (lanjut) {
      var menu = buat('settings-resume-btn', '', false);
      var teks = document.createElement('span');
      teks.textContent = 'MAIN MENU';
      menu.appendChild(teks);
      var kaki = lanjut.parentElement;
      kaki.style.cssText += ';display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:12px';
      var petunjuk = kaki.querySelector('.settings-foot-hint');
      if (petunjuk) petunjuk.style.cssText += ';flex-basis:100%;justify-content:center;text-align:center';
      kaki.appendChild(menu);
      return;
    }

    // Studio: tepat setelah logo / tombol Buka.
    var tombol = buat('st-btn xs', '🏠 Menu', true);
    tombol.style.cssText = 'flex:none;white-space:nowrap;cursor:pointer;margin:0 6px;padding:4px 10px;' +
      'border-radius:8px;border:1px solid #64748b;background:#1e293b;color:#fff;font:600 12px system-ui,sans-serif';
    var simpan = document.getElementById('btn-save-local');                          // karakter
    var bukaMap = document.getElementById('btn-close-html');                         // map
    var judul = document.querySelector('#top-header h1');                            // monster
    if (simpan) simpan.parentElement.insertBefore(tombol, simpan);
    else if (bukaMap) bukaMap.insertAdjacentElement('afterend', tombol);
    else if (judul) judul.insertAdjacentElement('afterend', tombol);
    else {
      tombol.style.cssText += ';position:fixed;left:8px;bottom:8px;z-index:9999';
      document.body.appendChild(tombol);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pasang, { once: true });
  else pasang();
})();

/* Tata letak HP dan layar penuh. */
(function () {
  if (location.protocol === 'file:') return;
  var s = document.createElement('script');
  s.src = '/shared/mobile.js';
  document.body.appendChild(s);
})();
