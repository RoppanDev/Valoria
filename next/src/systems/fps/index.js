import Stats from 'stats.js';
import config from './config.json' with { type: 'json' };

/**
 * Sistem pemantau performa (FPS, MS, dan memori) menggunakan stats.js.
 */
export function createFpsSystem() {
  let stats = null;
  let unsubToggle = null;
  let isVisible = config.enabled;

  return {
    name: 'fps',

    /**
     * Inisialisasi panel stats.js dan pendengar event.
     * @param {object} game
     */
    init(game) {
      if (!config.enabled) return;

      stats = new Stats();
      stats.showPanel(config.panel);
      stats.dom.style.position = 'fixed';
      stats.dom.style.top = config.position.top;
      stats.dom.style.left = config.position.left;
      stats.dom.style.zIndex = '100';

      document.body.appendChild(stats.dom);

      unsubToggle = game.events.on('fps:toggle', (visible) => {
        if (!stats) return;
        isVisible = typeof visible === 'boolean' ? visible : !isVisible;
        stats.dom.style.display = isVisible ? 'block' : 'none';
      });
    },

    /**
     * Mengukur waktu frame.
     * Dipanggil melalui siklus render utama game.
     */
    begin() {
      if (stats && isVisible) {
        stats.begin();
      }
    },

    end() {
      if (stats && isVisible) {
        stats.end();
      }
    },

    /**
     * Memenuhi kontrak sistem standar.
     */
    update() {},

    /**
     * Menghapus elemen DOM dan pendengar event.
     */
    dispose() {
      if (unsubToggle) {
        unsubToggle();
        unsubToggle = null;
      }
      if (stats && stats.dom && stats.dom.parentNode) {
        stats.dom.parentNode.removeChild(stats.dom);
      }
      stats = null;
    },
  };
}