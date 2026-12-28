import config from './config.json' with { type: 'json' };

/**
 * Panel UI ringan untuk menguji kepadatan rumput, siklus siang-malam,
 * cuaca hujan, dan memantau jumlah instansi rumput yang sedang dirender.
 */
export function createDemoUiSystem() {
  let panelEl = null;
  let unsubStats = null;

  return {
    name: 'demoUi',

    init(game) {
      const uiLayer = document.getElementById('ui-layer') || document.body;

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
      ].join(';');

      panelEl.innerHTML = `
        <div style="font-weight: 700; margin-bottom: 8px; font-size: 13px;">
          ${config.title}
        </div>

        <label style="display:block; margin-bottom: 6px;">
          <div style="display:flex; justify-content:space-between;">
            <span>Kepadatan Rumput</span>
            <span id="val-density">${Math.round(config.initialDensity * 100)}%</span>
          </div>
          <input id="inp-density" type="range" min="0" max="1" step="0.05"
            value="${config.initialDensity}" style="width:100%; margin-top:4px;" />
        </label>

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
      `;

      uiLayer.appendChild(panelEl);

      const inpDensity = panelEl.querySelector('#inp-density');
      const valDensity = panelEl.querySelector('#val-density');
      const inpTime = panelEl.querySelector('#inp-time');
      const valTime = panelEl.querySelector('#val-time');
      const inpAuto = panelEl.querySelector('#inp-auto');
      const inpRain = panelEl.querySelector('#inp-rain');
      const inpRainIntensity = panelEl.querySelector('#inp-rain-intensity');
      const valRain = panelEl.querySelector('#val-rain');
      const statChunks = panelEl.querySelector('#stat-chunks');
      const statInstances = panelEl.querySelector('#stat-instances');

      inpDensity.addEventListener('input', () => {
        const val = parseFloat(inpDensity.value);
        valDensity.textContent = `${Math.round(val * 100)}%`;
        game.events.emit('grass:density', val);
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
    },

    update() {},

    dispose() {
      if (unsubStats) {
        unsubStats();
        unsubStats = null;
      }
      if (panelEl && panelEl.parentNode) {
        panelEl.parentNode.removeChild(panelEl);
      }
      panelEl = null;
    },
  };
}