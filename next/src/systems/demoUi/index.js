import config from './config.json' with { type: 'json' };

/**
 * Panel UI ringan untuk menguji kepadatan rumput, kepadatan/jenis semak,
 * siklus siang-malam, cuaca hujan, serta memantau jumlah instansi rumput.
 * Mendukung mode minimize/expand melalui tombol pada bilah judul.
 */
export function createDemoUiSystem() {
  let panelEl = null;
  let unsubStats = null;
  let unsubBushSettings = null;
  let isMinimized = false;

  return {
    name: 'demoUi',

    init(game) {
      const uiLayer = document.getElementById('ui-layer') || document.body;
      isMinimized = Boolean(config.initialMinimized);

      panelEl = document.createElement('div');
      panelEl.style.cssText = [
        'position: fixed',
        'top: 8px',
        'right: 8px',
        'width: 230px',
        'padding: 12px',
        'border-radius: 10px',
        'background: rgba(15, 23, 42, 0.78)',
        'backdrop-filter: blur(8px)',
        'border: 1px solid rgba(148, 163, 184, 0.25)',
        'color: #f1f5f9',
        'font-size: 12px',
        'line-height: 1.4',
        'box-shadow: 0 8px 24px rgba(0,0,0,0.35)',
        'box-sizing: border-box',
      ].join(';');

      panelEl.innerHTML = `
        <div
          id="demo-panel-header"
          style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px; cursor:pointer; user-select:none;"
        >
          <span id="demo-panel-title" style="font-weight:700; font-size:13px; white-space:nowrap;"></span>
          <button
            id="btn-toggle-minimize"
            type="button"
            aria-expanded="true"
            aria-controls="demo-panel-body"
            title="Perkecil panel"
            style="width:22px; height:22px; display:inline-flex; align-items:center; justify-content:center; border-radius:6px; border:1px solid rgba(148,163,184,0.35); background:rgba(30,41,59,0.85); color:#f1f5f9; font-size:15px; font-weight:700; line-height:1; padding:0; cursor:pointer; flex-shrink:0;"
          >−</button>
        </div>

        <div id="demo-panel-body">
          <label style="display:block; margin-bottom: 6px;">
            <div style="display:flex; justify-content:space-between;">
              <span>Kepadatan Rumput</span>
              <span id="val-density">${Math.round(config.initialDensity * 100)}%</span>
            </div>
            <input id="inp-density" type="range" min="0" max="1" step="0.05"
              value="${config.initialDensity}" style="width:100%; margin-top:4px;" />
          </label>

          <div style="padding-top:6px; margin-bottom:8px; border-top:1px solid rgba(148,163,184,0.2);">
            <label style="display:block; margin-bottom:6px;">
              <div style="display:flex; justify-content:space-between;">
                <span>Kepadatan Semak</span>
                <span id="val-bush-density">0%</span>
              </div>
              <input id="inp-bush-density" type="range" min="0" max="1" step="0.05"
                value="0" style="width:100%; margin-top:4px;" />
            </label>
            <label style="display:block;">
              <span>Jenis Semak</span>
              <select id="sel-bush-variant" style="display:block; width:100%; margin-top:4px; padding:4px; border-radius:5px;"></select>
            </label>
          </div>

          <label style="display:block; margin-bottom: 6px;">
            <div style="display:flex; justify-content:space-between;">
              <span>Waktu Siang-Malam</span>
              <span id="val-time">${Math.round(config.initialTime * 100)}%</span>
            </div>
            <input id="inp-time" type="range" min="0" max="1" step="0.01"
              value="${config.initialTime}" style="width:100%; margin-top:4px;" />
          </label>

          <label style="display:flex; align-items:center; gap:6px; margin-bottom: 8px; cursor:pointer;">
            <input id="inp-auto" type="checkbox" ${config.autoCycle ? 'checked' : ''} />
            <span>Siklus otomatis</span>
          </label>

          <div style="padding-top:6px; margin-bottom:8px; border-top:1px solid rgba(148,163,184,0.2);">
            <label style="display:flex; align-items:center; gap:6px; margin-bottom: 4px; cursor:pointer;">
              <input id="inp-rain" type="checkbox" ${config.initialRain ? 'checked' : ''} />
              <span>Hujan</span>
            </label>
            <label style="display:block;">
              <div style="display:flex; justify-content:space-between;">
                <span>Intensitas Hujan</span>
                <span id="val-rain">${Math.round(config.initialRainIntensity * 100)}%</span>
              </div>
              <input id="inp-rain-intensity" type="range" min="0.1" max="1" step="0.05"
                value="${config.initialRainIntensity}" style="width:100%; margin-top:4px;" />
            </label>
          </div>

          <div style="padding-top:6px; border-top:1px solid rgba(148,163,184,0.2); font-size:11px; color:#cbd5e1;">
            <div>Chunk: <strong id="stat-chunks">0</strong></div>
            <div>Helai aktif: <strong id="stat-instances">0</strong></div>
          </div>
        </div>
      `;

      uiLayer.appendChild(panelEl);

      const headerEl = panelEl.querySelector('#demo-panel-header');
      const titleEl = panelEl.querySelector('#demo-panel-title');
      const btnToggle = panelEl.querySelector('#btn-toggle-minimize');
      const bodyEl = panelEl.querySelector('#demo-panel-body');

      const inpDensity = panelEl.querySelector('#inp-density');
      const valDensity = panelEl.querySelector('#val-density');
      const inpBushDensity = panelEl.querySelector('#inp-bush-density');
      const valBushDensity = panelEl.querySelector('#val-bush-density');
      const selBushVariant = panelEl.querySelector('#sel-bush-variant');
      const inpTime = panelEl.querySelector('#inp-time');
      const valTime = panelEl.querySelector('#val-time');
      const inpAuto = panelEl.querySelector('#inp-auto');
      const inpRain = panelEl.querySelector('#inp-rain');
      const inpRainIntensity = panelEl.querySelector('#inp-rain-intensity');
      const valRain = panelEl.querySelector('#val-rain');
      const statChunks = panelEl.querySelector('#stat-chunks');
      const statInstances = panelEl.querySelector('#stat-instances');

      titleEl.textContent = config.title;

      /**
       * Menerapkan tampilan panel saat ini sesuai status minimize.
       */
      function applyMinimizedState() {
        if (isMinimized) {
          bodyEl.style.display = 'none';
          headerEl.style.marginBottom = '0';
          panelEl.style.width = 'auto';
          panelEl.style.padding = '7px 10px';
          btnToggle.textContent = '+';
          btnToggle.title = 'Tampilkan panel';
          btnToggle.setAttribute('aria-expanded', 'false');
        } else {
          bodyEl.style.display = 'block';
          headerEl.style.marginBottom = '8px';
          panelEl.style.width = '230px';
          panelEl.style.padding = '12px';
          btnToggle.textContent = '−';
          btnToggle.title = 'Perkecil panel';
          btnToggle.setAttribute('aria-expanded', 'true');
        }
      }

      /**
       * Mengubah status minimize/expand dan mencegah konflik interaksi dengan kanvas game.
       */
      function toggleMinimize(event) {
        if (event) {
          event.stopPropagation();
        }
        isMinimized = !isMinimized;
        applyMinimizedState();
        btnToggle.blur();
      }

      // Mencegah event pointer pada bilah judul diteruskan ke kontrol kanvas permainan.
      headerEl.addEventListener('pointerdown', (event) => {
        event.stopPropagation();
      });
      headerEl.addEventListener('mousedown', (event) => {
        event.stopPropagation();
      });
      headerEl.addEventListener('click', toggleMinimize);

      btnToggle.addEventListener('pointerdown', (event) => {
        event.stopPropagation();
      });
      btnToggle.addEventListener('mousedown', (event) => {
        event.stopPropagation();
      });
      btnToggle.addEventListener('click', toggleMinimize);

      btnToggle.addEventListener('mouseenter', () => {
        btnToggle.style.background = 'rgba(51, 65, 85, 0.95)';
      });
      btnToggle.addEventListener('mouseleave', () => {
        btnToggle.style.background = 'rgba(30, 41, 59, 0.85)';
      });

      applyMinimizedState();

      inpDensity.addEventListener('input', () => {
        const val = parseFloat(inpDensity.value);
        valDensity.textContent = `${Math.round(val * 100)}%`;
        game.events.emit('grass:density', val);
      });

      inpBushDensity.addEventListener('input', () => {
        const val = parseFloat(inpBushDensity.value);
        valBushDensity.textContent = `${Math.round(val * 100)}%`;
        game.events.emit('bushes:density', val);
      });

      selBushVariant.addEventListener('change', () => {
        game.events.emit('bushes:variant', selBushVariant.value);
      });

      inpTime.addEventListener('input', () => {
        const val = parseFloat(inpTime.value);
        valTime.textContent = `${Math.round(val * 100)}%`;
        inpAuto.checked = false;
        game.events.emit('daynight:auto', false);
        game.events.emit('daynight:set', val);
      });

      inpAuto.addEventListener('change', () => {
        game.events.emit('daynight:auto', inpAuto.checked);
      });

      inpRain.addEventListener('change', () => {
        game.events.emit('rain:toggle', inpRain.checked);
      });

      inpRainIntensity.addEventListener('input', () => {
        const val = parseFloat(inpRainIntensity.value);
        valRain.textContent = `${Math.round(val * 100)}%`;
        game.events.emit('rain:intensity', val);
      });

      unsubStats = game.events.on('grass:stats', (s) => {
        statChunks.textContent = String(s.chunks);
        statInstances.textContent = s.instances.toLocaleString('id-ID');
      });
      unsubBushSettings = game.events.on('bushes:settings', (settings) => {
        inpBushDensity.value = String(settings.density);
        valBushDensity.textContent = `${Math.round(settings.density * 100)}%`;
        selBushVariant.replaceChildren(new Option('Semua jenis', 'all'));
        settings.variants.forEach(({ id, label }) => {
          selBushVariant.add(new Option(label, id));
        });
        selBushVariant.value = settings.variant;
      });
      game.events.emit('bushes:requestSettings');
    },

    update() {},

    dispose() {
      if (unsubStats) {
        unsubStats();
        unsubStats = null;
      }
      if (unsubBushSettings) {
        unsubBushSettings();
        unsubBushSettings = null;
      }
      if (panelEl && panelEl.parentNode) {
        panelEl.parentNode.removeChild(panelEl);
      }
      panelEl = null;
      isMinimized = false;
    },
  };
}