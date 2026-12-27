(function () {
  'use strict';
  if (window.__valoriaHudV5Init) return;
  window.__valoriaHudV5Init = true;

  var KEY_SHOW_TOUCH = 'valoria_v4_show_touch';
  var KEY_FORCE_MOBILE = 'valoria_v4_force_mobile';

  function readFlag(key) {
    try { return localStorage.getItem(key) === '1'; } catch (_) { return false; }
  }
  function saveFlag(key, val) {
    try { localStorage.setItem(key, val ? '1' : '0'); } catch (_) {}
  }

  // Kumpulan Ikon RPG Parchment-Ivory + Bronze Outline (selaras crop blueprint)
  var DEFS_ID = 'v5-icon-grad';
  function icoSvg(body, cls) {
    return (
      '<svg class="v5-ico ' + (cls || '') + '" viewBox="0 0 40 40" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="' + DEFS_ID + 'I" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#fff8e4"/>' +
            '<stop offset="56%" stop-color="#ead7ad"/>' +
            '<stop offset="100%" stop-color="#b99a64"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + DEFS_ID + 'B" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#c9a566"/>' +
            '<stop offset="100%" stop-color="#765629"/>' +
          '</linearGradient>' +
        '</defs>' +
        body +
      '</svg>'
    );
  }

  var ICONS = {
    // Menu: 3 balok horizontal parchment-bronze
    menu: icoSvg(
      '<rect x="5" y="7" width="30" height="6.5" rx="2.6" fill="url(#' + DEFS_ID + 'I)" stroke="#2b1e12" stroke-width="2.1"/>' +
      '<rect x="5" y="16.8" width="30" height="6.5" rx="2.6" fill="url(#' + DEFS_ID + 'I)" stroke="#2b1e12" stroke-width="2.1"/>' +
      '<rect x="5" y="26.6" width="30" height="6.5" rx="2.6" fill="url(#' + DEFS_ID + 'I)" stroke="#2b1e12" stroke-width="2.1"/>' +
      '<line x1="8.5" y1="9.2" x2="31.5" y2="9.2" stroke="rgba(255,255,255,0.6)" stroke-width="1.1"/>' +
      '<line x1="8.5" y1="19" x2="31.5" y2="19" stroke="rgba(255,255,255,0.6)" stroke-width="1.1"/>' +
      '<line x1="8.5" y1="28.8" x2="31.5" y2="28.8" stroke="rgba(255,255,255,0.6)" stroke-width="1.1"/>'
    ),
    // Tas: ransel petualang kulit-parchment dengan gesper perunggu
    tas: icoSvg(
      '<path d="M15 9.5 C15 5.8, 25 5.8, 25 9.5" fill="none" stroke="url(#' + DEFS_ID + 'B)" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M15 9.5 C15 5.8, 25 5.8, 25 9.5" fill="none" stroke="#2b1e12" stroke-width="1.1" stroke-linecap="round"/>' +
      '<rect x="8" y="12" width="24" height="22" rx="6.5" fill="url(#' + DEFS_ID + 'B)" stroke="#2b1e12" stroke-width="2.1"/>' +
      '<path d="M9 17.5 C9 12.2, 13.5 10.5, 20 10.5 C26.5 10.5, 31 12.2, 31 17.5 L29.5 22.8 Q20 26.2 10.5 22.8 Z" fill="url(#' + DEFS_ID + 'I)" stroke="#2b1e12" stroke-width="1.9"/>' +
      '<rect x="13.5" y="19" width="2.4" height="6.8" rx="1" fill="#825f2d" stroke="#2b1e12" stroke-width="1"/>' +
      '<rect x="24.1" y="19" width="2.4" height="6.8" rx="1" fill="#825f2d" stroke="#2b1e12" stroke-width="1"/>' +
      '<rect x="17.2" y="21.5" width="5.6" height="5.2" rx="1.2" fill="#f5d88b" stroke="#2b1e12" stroke-width="1.4"/>'
    ),
    // Karakter: helm ksatria spartan/valoria parchment-bronze
    karakter: icoSvg(
      '<path d="M20 5 C11.5 5, 8 11.5, 8.2 19.5 L9.5 29 C11.5 32.5, 14.2 34.4, 16.5 34.8 L17.6 25.5 L13.8 22.2 L14 19 L19.2 21.8 L20 21.8 L20.8 21.8 L26 19 L26.2 22.2 L22.4 25.5 L23.5 34.8 C25.8 34.4, 28.5 32.5, 30.5 29 L31.8 19.5 C32 11.5, 28.5 5, 20 5 Z" fill="url(#' + DEFS_ID + 'I)" stroke="#2b1e12" stroke-width="2.1" stroke-linejoin="round"/>' +
      '<path d="M20 5.5 L20 21.5" stroke="rgba(120,86,40,0.45)" stroke-width="1.4"/>' +
      '<path d="M12.5 19.5 Q20 15.8 27.5 19.5" fill="none" stroke="url(#' + DEFS_ID + 'B)" stroke-width="1.9"/>' +
      '<path d="M18.2 24.5 L20 21.8 L21.8 24.5 L21.2 34.2 L18.8 34.2 Z" fill="#2b1e12"/>' +
      '<path d="M13 13 C14 9.6, 17 8.3, 19 8.2" fill="none" stroke="rgba(255,255,255,0.68)" stroke-width="1.6" stroke-linecap="round"/>'
    ),
    // Toko: peti harta kayu-parchment berstrap perunggu
    toko: icoSvg(
      '<path d="M6.5 18 C6.5 11.8, 10.5 9.2, 20 9.2 C29.5 9.2, 33.5 11.8, 33.5 18 Z" fill="url(#' + DEFS_ID + 'I)" stroke="#2b1e12" stroke-width="2.1" stroke-linejoin="round"/>' +
      '<rect x="6.5" y="17.8" width="27" height="15.2" rx="2.6" fill="url(#' + DEFS_ID + 'B)" stroke="#2b1e12" stroke-width="2.1"/>' +
      '<rect x="11.5" y="9.8" width="3.6" height="22.8" fill="url(#' + DEFS_ID + 'I)" stroke="#2b1e12" stroke-width="1.5"/>' +
      '<rect x="24.9" y="9.8" width="3.6" height="22.8" fill="url(#' + DEFS_ID + 'I)" stroke="#2b1e12" stroke-width="1.5"/>' +
      '<rect x="17" y="15.6" width="6" height="6.8" rx="1.4" fill="#f5d88b" stroke="#2b1e12" stroke-width="1.6"/>' +
      '<circle cx="20" cy="19" r="1.2" fill="#2b1e12"/>'
    ),
    // Suara (aktif)
    suara: icoSvg(
      '<path d="M7.5 15 L14.5 15 L22.8 8.8 L22.8 31.2 L14.5 25 L7.5 25 Z" fill="url(#' + DEFS_ID + 'I)" stroke="#2b1e12" stroke-width="2.1" stroke-linejoin="round"/>' +
      '<path d="M27.2 14.2 C30.5 17.5, 30.5 22.5, 27.2 25.8" fill="none" stroke="url(#' + DEFS_ID + 'I)" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M31.2 10.6 C36.2 15.8, 36.2 24.2, 31.2 29.4" fill="none" stroke="url(#' + DEFS_ID + 'B)" stroke-width="2.5" stroke-linecap="round"/>'
    ),
    // Suara (mute)
    suaraMute: icoSvg(
      '<path d="M7.5 15 L14.5 15 L22.8 8.8 L22.8 31.2 L14.5 25 L7.5 25 Z" fill="url(#' + DEFS_ID + 'B)" stroke="#2b1e12" stroke-width="2.1" stroke-linejoin="round"/>' +
      '<line x1="27.5" y1="15.5" x2="34.5" y2="24.5" stroke="#ff7c6e" stroke-width="2.8" stroke-linecap="round"/>' +
      '<line x1="34.5" y1="15.5" x2="27.5" y2="24.5" stroke="#ff7c6e" stroke-width="2.8" stroke-linecap="round"/>'
    ),
    // Info: medali parchment-bronze dengan tanda ?
    info: icoSvg(
      '<circle cx="20" cy="20" r="13.8" fill="url(#' + DEFS_ID + 'I)" stroke="#2b1e12" stroke-width="2.2"/>' +
      '<circle cx="20" cy="20" r="10.4" fill="none" stroke="url(#' + DEFS_ID + 'B)" stroke-width="1.5"/>' +
      '<path d="M16.4 15.2 C16.6 12.6, 18.2 11.4, 20.2 11.4 C22.5 11.4, 24 12.8, 24 14.9 C24 16.9, 22.3 17.8, 21.1 18.8 C20.2 19.6, 20 20.4, 20 21.9" fill="none" stroke="#2b1e12" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="20" cy="26.5" r="1.8" fill="#2b1e12"/>'
    ),
    // Debug: bintang rune 8-sudut (selaras ikon Skill di referensi)
    debug: icoSvg(
      '<path d="M20 4.8 L23.6 13.4 L32.6 10.6 L28.4 18.9 L35.2 24.4 L26 25.4 L26.4 34.4 L20 28.4 L13.6 34.4 L14 25.4 L4.8 24.4 L11.6 18.9 L7.4 10.6 L16.4 13.4 Z" fill="url(#' + DEFS_ID + 'I)" stroke="#2b1e12" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="20" cy="20.4" r="5" fill="url(#' + DEFS_ID + 'B)" stroke="#2b1e12" stroke-width="1.7"/>' +
      '<circle cx="20" cy="20.4" r="2" fill="#fff7dd"/>'
    )
  };

  function showMiniToast(msg) {
    var box = document.getElementById('toast-container');
    if (!box) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2450);
  }

  function roleForButton(btn) {
    var raw = (
      (btn.id || '') + ' ' +
      (btn.getAttribute('title') || '') + ' ' +
      (btn.getAttribute('aria-label') || '') + ' ' +
      (btn.textContent || '')
    ).toLowerCase();
    if (/wardrobe|karakter|armor|equip|char|profil/.test(raw)) return 'karakter';
    if (/inv|tas|bag|backpack|ransel/.test(raw)) return 'tas';
    if (/setting|pengaturan|gear|opsi|\bmenu\b/.test(raw)) return 'menu';
    if (/audio|sound|suara|mute|musik|volume/.test(raw)) return 'suara';
    if (/f3|debug|render|culling/.test(raw)) return 'debug';
    if (/help|bantuan|kontrol|\?|\binfo\b/.test(raw)) return 'info';
    if (/shop|toko|pedagang/.test(raw)) return 'toko';
    return '';
  }

  function labelForRole(role) {
    return {
      menu: 'Menu',
      tas: 'Tas',
      karakter: 'Karakter',
      toko: 'Toko',
      suara: 'Suara',
      info: 'Info',
      debug: 'Debug'
    }[role] || '';
  }

  function enhanceAvatarAndProfile() {
    // Hapus strip di bawah kompas jika sempat ada
    var oldQuest = document.getElementById('v4-quest-strip');
    if (oldQuest && oldQuest.parentNode) oldQuest.parentNode.removeChild(oldQuest);

    var av = document.querySelector('#gta-hud .uf-avatar');
    if (av && !av.dataset.v5Avatar) {
      av.dataset.v5Avatar = '1';
      av.innerHTML =
        '<div class="v5-av-ring">' +
          '<div class="v5-av-clip">' +
            '<svg viewBox="0 0 80 80" aria-hidden="true">' +
              '<defs>' +
                '<linearGradient id="v5St" x1="0" y1="0" x2="1" y2="1">' +
                  '<stop offset="0%" stop-color="#f2f6fa"/>' +
                  '<stop offset="46%" stop-color="#9ca6b2"/>' +
                  '<stop offset="100%" stop-color="#4b545f"/>' +
                '</linearGradient>' +
                '<linearGradient id="v5Pl" x1="0" y1="0" x2="1" y2="1">' +
                  '<stop offset="0%" stop-color="#de4440"/>' +
                  '<stop offset="100%" stop-color="#6e1616"/>' +
                '</linearGradient>' +
                '<linearGradient id="v5Gd" x1="0" y1="0" x2="0" y2="1">' +
                  '<stop offset="0%" stop-color="#f7de96"/>' +
                  '<stop offset="100%" stop-color="#9a6c22"/>' +
                '</linearGradient>' +
              '</defs>' +
              /* Jambul merah ksatria */
              '<path d="M36 22 C24 5, 11 10, 12 29 C19 22, 27 21, 33 27 Z" fill="url(#v5Pl)"/>' +
              '<path d="M34 20 C27 10, 19 9, 14 17 C21 15, 27 17, 31 23 Z" fill="#ff736a" opacity="0.55"/>' +
              /* Bahu & jubah merah tua */
              '<path d="M6 80 C8 62, 20 55, 40 55 C60 55, 72 62, 74 80 Z" fill="#5e6874" stroke="#181410" stroke-width="1.5"/>' +
              '<path d="M12 63 Q40 73 68 63 L70 74 Q40 83 10 74 Z" fill="#8f2420"/>' +
              '<path d="M16 61 Q40 68 64 61" fill="none" stroke="url(#v5Gd)" stroke-width="2.4" stroke-linecap="round"/>' +
              /* Helm greathelm berjeruji seperti referensi */
              '<path d="M23 36 C23 19, 57 19, 57 36 L58 56 Q40 67 22 56 Z" fill="url(#v5St)" stroke="#1b150e" stroke-width="2"/>' +
              '<path d="M40 20 C52 20, 57 26, 57 36 L58 56 Q49 62 40 62 Z" fill="rgba(16,22,30,0.34)"/>' +
              '<path d="M40 19 L40 62" stroke="#dce4ee" stroke-width="2" opacity="0.65"/>' +
              /* Celah visor & jeruji gelap */
              '<path d="M24 38 L56 38 L55 43 L25 43 Z" fill="#17191d"/>' +
              '<path d="M25 41 L55 41" stroke="#313944" stroke-width="0.9"/>' +
              '<rect x="28" y="46" width="3.2" height="10.5" rx="1.4" fill="#1b1d22"/>' +
              '<rect x="33.5" y="46.5" width="3.2" height="11.5" rx="1.4" fill="#1b1d22"/>' +
              '<rect x="38.4" y="47" width="3.2" height="12" rx="1.4" fill="#1b1d22"/>' +
              '<rect x="43.5" y="46.5" width="3.2" height="11.5" rx="1.4" fill="#1b1d22"/>' +
              '<rect x="49" y="46" width="3.2" height="10.5" rx="1.4" fill="#1b1d22"/>' +
              /* Pita alis helm & kilau baja */
              '<path d="M23 36.5 Q40 39.5 57 36.5" fill="none" stroke="url(#v5Gd)" stroke-width="2.1"/>' +
              '<path d="M27 31 C28.5 25.5, 34 23.5, 38 23.5" fill="none" stroke="rgba(255,255,255,0.72)" stroke-width="2.2" stroke-linecap="round"/>' +
              '<rect x="29.5" y="39.6" width="5.5" height="1.8" rx="0.9" fill="#ffe18c" opacity="0.72"/>' +
              '<rect x="45" y="39.6" width="5.5" height="1.8" rx="0.9" fill="#ffe18c" opacity="0.72"/>' +
            '</svg>' +
          '</div>' +
        '</div>' +
        '<i class="v5-av-finial top" aria-hidden="true"></i>' +
        '<i class="v5-av-finial bot" aria-hidden="true"></i>' +
        '<i class="v5-av-finial lft" aria-hidden="true"></i>' +
        '<div class="v5-av-crest" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24">' +
            '<path d="M12 2 L19 5.5 V11.5 C19 16.2 15.8 19.8 12 21.6 C8.2 19.8 5 16.2 5 11.5 V5.5 Z" fill="#fff3ff" opacity="0.94"/>' +
            '<path d="M12 5.2 L12 18.2 M8.5 10.8 L15.5 10.8" stroke="#622a9e" stroke-width="2" stroke-linecap="round"/>' +
          '</svg>' +
        '</div>';
    }

    var ufTop = document.querySelector('#gta-hud .uf-top');
    if (ufTop) {
      var ufInfo = ufTop.querySelector('.uf-info') || ufTop.querySelector(':scope > div:not(.uf-avatar)');
      if (ufInfo) ufInfo.classList.add('v5-uf-info');
      var ufName = ufTop.querySelector('.uf-name');
      if (ufName && ufInfo && ufName.parentElement && ufName.parentElement !== ufInfo) {
        ufName.parentElement.classList.add('v5-uf-head');
      }
      ufTop.querySelectorAll('span, small, b').forEach(function (el) {
        if (el.id || el.classList.contains('uf-name') || el.classList.contains('uf-lbl') || el.classList.contains('uf-val')) return;
        if ((el.textContent || '').trim().toUpperCase() === 'ADV') {
          el.classList.add('v4-uf-badge');
          if (ufInfo && el.parentElement !== ufInfo) ufInfo.appendChild(el);
        }
      });
    }
  }

