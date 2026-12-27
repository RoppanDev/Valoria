  function enhanceTopRightMenu() {
    var bar = document.getElementById('hud-actions');
    if (!bar) return;

    bar.querySelectorAll('button').forEach(function (btn) {
      var role = btn.dataset.v5Role || roleForButton(btn);
      if (!role) return;
      btn.dataset.v5Role = role;
      var lbl = labelForRole(role);
      if (lbl) btn.dataset.hudLbl = lbl;

      if (btn.dataset.v5IconDone) return;
      btn.dataset.v5IconDone = '1';

      if (role === 'menu') btn.innerHTML = ICONS.menu;
      else if (role === 'tas') btn.innerHTML = ICONS.tas;
      else if (role === 'info') btn.innerHTML = ICONS.info;
      else if (role === 'debug') btn.innerHTML = ICONS.debug + '<span class="v5-f3-tag">F3</span>';
      else if (role === 'suara') {
        var checkMuted = function () {
          var t = ((btn.getAttribute('title') || '') + ' ' + (btn.getAttribute('aria-label') || '')).toLowerCase();
          return btn.classList.contains('muted') ||
            btn.getAttribute('aria-pressed') === 'false' ||
            /nyalakan|unmute|bisu|muted/.test(t);
        };
        var paintAudio = function (isMuted) {
          btn.dataset.v5Muted = isMuted ? '1' : '0';
          btn.innerHTML = isMuted ? ICONS.suaraMute : ICONS.suara;
        };
        paintAudio(checkMuted());
        btn.addEventListener('click', function () {
          setTimeout(function () {
            var nextMuted = btn.dataset.v5Muted !== '1';
            var hasNativeX = /line|x|off|mute/i.test(btn.innerHTML) && !btn.querySelector('.v5-ico');
            if (hasNativeX) nextMuted = true;
            else if (!btn.querySelector('.v5-ico')) nextMuted = checkMuted();
            paintAudio(nextMuted);
          }, 25);
        });
      }
    });

    // Tambah tombol nyata Karakter -> buka Tas lalu tab Wardrobe jika ada
    if (!document.getElementById('v5-btn-char') && !bar.querySelector('[data-v5-role="karakter"]')) {
      var charBtn = document.createElement('button');
      charBtn.id = 'v5-btn-char';
      charBtn.className = 'v5-menu-btn';
      charBtn.type = 'button';
      charBtn.dataset.v5Role = 'karakter';
      charBtn.dataset.hudLbl = 'Karakter';
      charBtn.title = 'Karakter & Wardrobe';
      charBtn.setAttribute('aria-label', 'Karakter & Wardrobe');
      charBtn.innerHTML = ICONS.karakter;
      charBtn.addEventListener('click', function () {
        var inv = document.getElementById('inventory-screen');
        var tasBtn = bar.querySelector('[data-v5-role="tas"]');
        var isOpen = inv && (
          inv.classList.contains('open') ||
          inv.classList.contains('show') ||
          getComputedStyle(inv).display !== 'none'
        );
        if (!isOpen && tasBtn) tasBtn.click();
        setTimeout(function () {
          var tabs = document.querySelectorAll('#inventory-screen .inv-tab');
          for (var i = 0; i < tabs.length; i++) {
            var txt = (tabs[i].textContent || '').toLowerCase();
            if (/wardrobe|karakter|pakaian|baju|armor|kostum|tampilan/.test(txt)) {
              tabs[i].click();
              break;
            }
          }
        }, isOpen ? 0 : 80);
      });
      bar.appendChild(charBtn);
    }

    // Tambah tombol nyata Toko -> panggil #btn-touch-shop saat dekat NPC
    if (!document.getElementById('v5-btn-shop') && !bar.querySelector('[data-v5-role="toko"]')) {
      var shopBtn = document.createElement('button');
      shopBtn.id = 'v5-btn-shop';
      shopBtn.className = 'v5-menu-btn';
      shopBtn.type = 'button';
      shopBtn.dataset.v5Role = 'toko';
      shopBtn.dataset.hudLbl = 'Toko';
      shopBtn.title = 'Toko (dekat NPC Pandai Besi / Alkemis)';
      shopBtn.setAttribute('aria-label', 'Toko');
      shopBtn.innerHTML = ICONS.toko;
      shopBtn.addEventListener('click', function () {
        var ts = document.getElementById('btn-touch-shop');
        if (ts && ts.classList.contains('visible')) {
          ts.click();
        } else {
          showMiniToast('Dekati NPC Pandai Besi atau Alkemis di desa untuk membuka toko.');
        }
      });
      bar.appendChild(shopBtn);

      var tsEl = document.getElementById('btn-touch-shop');
      if (tsEl) {
        var syncShop = function () {
          shopBtn.classList.toggle('v5-in-range', tsEl.classList.contains('visible'));
        };
        syncShop();
        new MutationObserver(syncShop).observe(tsEl, { attributes: true, attributeFilter: ['class'] });
      }
    }
  }

  function enhanceJoystick() {
    var jz = document.getElementById('joystick-zone');
    if (!jz || jz.querySelector('.v4-joy-reticle')) return;
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 120 120');
    svg.setAttribute('class', 'v4-joy-reticle');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML =
      '<circle cx="60" cy="60" r="56" fill="none" stroke="rgba(245,216,139,0.34)" stroke-width="1.2"/>' +
      '<circle cx="60" cy="60" r="49" fill="none" stroke="rgba(245,216,139,0.2)" stroke-width="1" stroke-dasharray="6 5"/>' +
      '<polygon points="60,2 55,10 65,10" fill="rgba(245,216,139,0.88)"/>' +
      '<polygon points="60,118 55,110 65,110" fill="rgba(245,216,139,0.88)"/>' +
      '<polygon points="2,60 10,55 10,65" fill="rgba(245,216,139,0.88)"/>' +
      '<polygon points="118,60 110,55 110,65" fill="rgba(245,216,139,0.88)"/>';
    jz.insertBefore(svg, jz.firstChild);
  }

  function enhanceMobilePreviewSettings() {
    var showTouch = readFlag(KEY_SHOW_TOUCH);
    var forceMobile = readFlag(KEY_FORCE_MOBILE);
    if (forceMobile) showTouch = true;

    function syncSwitchUI() {
      var b1 = document.getElementById('v4-sw-touch');
      var b2 = document.getElementById('v4-sw-mobile-scale');
      if (b1) b1.setAttribute('aria-checked', showTouch ? 'true' : 'false');
      if (b2) b2.setAttribute('aria-checked', forceMobile ? 'true' : 'false');
    }

    function applyState() {
      if (forceMobile) showTouch = true;
      document.body.classList.toggle('v4-show-touch', showTouch);
      document.body.classList.toggle('v4-force-mobile', forceMobile);

      var tc = document.getElementById('touch-controls');
      if (tc) {
        if (tc.dataset.v4OrigEnabled === undefined) {
          tc.dataset.v4OrigEnabled = tc.classList.contains('enabled') ? '1' : '0';
        }
        var orig = tc.dataset.v4OrigEnabled === '1';
        tc.classList.toggle('enabled', showTouch || orig);
      }
      saveFlag(KEY_SHOW_TOUCH, showTouch);
      saveFlag(KEY_FORCE_MOBILE, forceMobile);
      syncSwitchUI();
      try { window.dispatchEvent(new Event('resize')); } catch (_) {}
    }

    function injectIntoSettings() {
      if (document.getElementById('v4-mobile-preview-box')) {
        syncSwitchUI();
        return;
      }
      var settings = document.getElementById('settings-overlay');
      if (!settings) return;

      var box = document.createElement('div');
      box.id = 'v4-mobile-preview-box';
      box.innerHTML =
        '<div class="v4-mp-head">Layout Mobile (Preview PC)</div>' +
        '<div class="v4-mp-row">' +
          '<div class="v4-mp-copy">' +
            '<span class="v4-mp-title">Tampilkan Kontrol Mobile</span>' +
            '<span class="v4-mp-desc">Munculkan joystick &amp; tombol radial Serang, Tangkis, Lompat, Lari di layar PC. Tombol Toko tampil saat dekat NPC.</span>' +
          '</div>' +
          '<button id="v4-sw-touch" class="v4-switch" type="button" role="switch" aria-checked="false" aria-label="Tampilkan Kontrol Mobile"></button>' +
        '</div>' +
        '<div class="v4-mp-row">' +
          '<div class="v4-mp-copy">' +
            '<span class="v4-mp-title">Skala Layout Mobile</span>' +
            '<span class="v4-mp-desc">Terapkan ukuran &amp; posisi HUD versi HP landscape untuk cek tampilan tanpa pindah perangkat.</span>' +
          '</div>' +
          '<button id="v4-sw-mobile-scale" class="v4-switch" type="button" role="switch" aria-checked="false" aria-label="Skala Layout Mobile"></button>' +
        '</div>';

      var anchor = settings.querySelector('.layout-targets');
      if (anchor && anchor.parentElement) {
        anchor.parentElement.insertBefore(box, anchor);
      } else {
        var fallback = settings.querySelector('.med-panel, .settings-body, .settings-panel, > div');
        if (fallback) fallback.appendChild(box);
        else settings.appendChild(box);
      }

      document.getElementById('v4-sw-touch').addEventListener('click', function () {
        showTouch = !showTouch;
        if (!showTouch) forceMobile = false;
        applyState();
      });
      document.getElementById('v4-sw-mobile-scale').addEventListener('click', function () {
        forceMobile = !forceMobile;
        if (forceMobile) showTouch = true;
        applyState();
      });

      syncSwitchUI();
    }

    applyState();
    injectIntoSettings();

    var settingsEl = document.getElementById('settings-overlay');
    if (settingsEl) {
      new MutationObserver(function () {
        if (!document.getElementById('v4-mobile-preview-box')) injectIntoSettings();
      }).observe(settingsEl, { childList: true, subtree: true });
    }
    document.addEventListener('click', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('#hud-actions button')) {
        setTimeout(injectIntoSettings, 60);
      }
    });
  }

  function init() {
    enhanceAvatarAndProfile();
    enhanceTopRightMenu();
    enhanceJoystick();
    enhanceMobilePreviewSettings();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
