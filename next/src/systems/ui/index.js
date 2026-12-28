import layout from './layout.json' with { type: 'json' };

/**
 * Sistem UI berbasis JSON untuk HUD koin, modal Tas Inventory, modal Toko,
 * serta notifikasi singkat (toast).
 */
export function createUiSystem() {
  let rootEl = null;
  let coinsEl = null;
  let invModalEl = null;
  let invGridEl = null;
  let shopModalEl = null;
  let shopListEl = null;
  let toastEl = null;
  let toastTimer = null;

  let unsubInv = null;
  let unsubShop = null;
  let unsubToast = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.style.opacity = '1';
    toastEl.style.transform = 'translateX(-50%) translateY(0)';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (!toastEl) return;
      toastEl.style.opacity = '0';
      toastEl.style.transform = 'translateX(-50%) translateY(10px)';
    }, 2200);
  }

  function renderInventory(state) {
    if (!coinsEl || !invGridEl) return;
    coinsEl.textContent = String(state.coins);

    if (!state.items || state.items.length === 0) {
      invGridEl.innerHTML = `<div style="grid-column: 1 / -1; color:#94a3b8; font-size:12px;">${layout.labels.emptyInventory}</div>`;
      return;
    }

    invGridEl.innerHTML = state.items
      .map(
        (item) => `
        <div style="padding:10px; border-radius:8px; background:rgba(30,41,59,0.85); border:1px solid rgba(148,163,184,0.2);">
          <div style="display:flex; justify-content:space-between; font-weight:600; font-size:12px; margin-bottom:4px;">
            <span>${item.name}</span>
            <span style="color:#38bdf8;">x${item.qty}</span>
          </div>
          <div style="font-size:11px; color:#94a3b8;">${item.description}</div>
        </div>
      `
      )
      .join('');
  }

  function renderShop(data, events) {
    if (!shopListEl) return;
    shopListEl.innerHTML = data.catalog
      .map(
        (item) => `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px; border-radius:8px; background:rgba(30,41,59,0.85); border:1px solid rgba(148,163,184,0.2);">
          <div>
            <div style="font-weight:600; font-size:13px;">${item.name}</div>
            <div style="font-size:11px; color:#94a3b8;">${item.description}</div>
          </div>
          <button data-buy-id="${item.id}" style="padding:6px 12px; border:none; border-radius:6px; background:#0ea5e9; color:#fff; font-weight:600; font-size:12px; cursor:pointer; white-space:nowrap;">
            ${layout.labels.buy} (${item.price})
          </button>
        </div>
      `
      )
      .join('');

    shopListEl.querySelectorAll('[data-buy-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        events.emit('shop:buy', btn.getAttribute('data-buy-id'));
      });
    });
  }

  return {
    name: 'ui',

    init(game) {
      const uiLayer = document.getElementById('ui-layer') || document.body;

      rootEl = document.createElement('div');
      rootEl.innerHTML = `
        <div style="position:fixed; bottom:14px; left:50%; transform:translateX(-50%); display:flex; align-items:center; gap:8px; padding:8px 12px; border-radius:12px; background:rgba(15,23,42,0.82); backdrop-filter:blur(8px); border:1px solid rgba(148,163,184,0.25); color:#f8fafc; font-size:12px;">
          <div style="padding:4px 10px; border-radius:8px; background:rgba(234,179,8,0.18); color:#fde047; font-weight:700;">
            ${layout.labels.coins}: <span id="hud-coins">0</span>
          </div>
          <button id="btn-open-inv" style="padding:6px 12px; border-radius:8px; border:1px solid rgba(148,163,184,0.3); background:#1e293b; color:#f8fafc; font-weight:600; cursor:pointer;">
            ${layout.labels.openInventory}
          </button>
          <button id="btn-open-shop" style="padding:6px 12px; border-radius:8px; border:1px solid rgba(148,163,184,0.3); background:#0284c7; color:#f8fafc; font-weight:600; cursor:pointer;">
            ${layout.labels.openShop}
          </button>
        </div>

        <div id="modal-inv" style="display:none; position:fixed; top:50%; left:50%; transform:translate(-50%,-50%); width:min(92vw, 420px); max-height:70vh; overflow-y:auto; padding:16px; border-radius:12px; background:rgba(15,23,42,0.92); backdrop-filter:blur(10px); border:1px solid rgba(148,163,184,0.3); color:#f8fafc; box-shadow:0 16px 40px rgba(0,0,0,0.45);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <strong style="font-size:14px;">${layout.labels.openInventory}</strong>
            <button id="btn-close-inv" style="padding:4px 10px; border-radius:6px; border:none; background:#334155; color:#f8fafc; cursor:pointer; font-size:12px;">${layout.labels.close}</button>
          </div>
          <div id="inv-grid" style="display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:8px;"></div>
        </div>

        <div id="modal-shop" style="display:none; position:fixed; top:50%; left:50%; transform:translate(-50%,-50%); width:min(92vw, 440px); max-height:70vh; overflow-y:auto; padding:16px; border-radius:12px; background:rgba(15,23,42,0.92); backdrop-filter:blur(10px); border:1px solid rgba(148,163,184,0.3); color:#f8fafc; box-shadow:0 16px 40px rgba(0,0,0,0.45);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <strong style="font-size:14px;">${layout.labels.openShop}</strong>
            <button id="btn-close-shop" style="padding:4px 10px; border-radius:6px; border:none; background:#334155; color:#f8fafc; cursor:pointer; font-size:12px;">${layout.labels.close}</button>
          </div>
          <div id="shop-list" style="display:flex; flex-direction:column; gap:8px;"></div>
        </div>

        <div id="ui-toast" style="position:fixed; bottom:66px; left:50%; transform:translateX(-50%) translateY(10px); opacity:0; pointer-events:none; transition:all 0.2s ease; padding:6px 14px; border-radius:8px; background:rgba(15,23,42,0.92); border:1px solid rgba(56,189,248,0.4); color:#f8fafc; font-size:12px;"></div>
      `;

      uiLayer.appendChild(rootEl);

      coinsEl = rootEl.querySelector('#hud-coins');
      invModalEl = rootEl.querySelector('#modal-inv');
      invGridEl = rootEl.querySelector('#inv-grid');
      shopModalEl = rootEl.querySelector('#modal-shop');
      shopListEl = rootEl.querySelector('#shop-list');
      toastEl = rootEl.querySelector('#ui-toast');

      rootEl.querySelector('#btn-open-inv').addEventListener('click', () => {
        shopModalEl.style.display = 'none';
        invModalEl.style.display = invModalEl.style.display === 'none' ? 'block' : 'none';
      });
      rootEl.querySelector('#btn-close-inv').addEventListener('click', () => {
        invModalEl.style.display = 'none';
      });

      rootEl.querySelector('#btn-open-shop').addEventListener('click', () => {
        invModalEl.style.display = 'none';
        shopModalEl.style.display = shopModalEl.style.display === 'none' ? 'block' : 'none';
      });
      rootEl.querySelector('#btn-close-shop').addEventListener('click', () => {
        shopModalEl.style.display = 'none';
      });

      unsubInv = game.events.on('inventory:state', renderInventory);
      unsubShop = game.events.on('shop:catalog', (data) => renderShop(data, game.events));
      unsubToast = game.events.on('ui:toast', (payload) => showToast(payload.message));

      game.events.emit('inventory:requestState');
      game.events.emit('shop:requestCatalog');
    },

    update() {},

    dispose() {
      clearTimeout(toastTimer);
      if (unsubInv) unsubInv();
      if (unsubShop) unsubShop();
      if (unsubToast) unsubToast();
      if (rootEl && rootEl.parentNode) {
        rootEl.parentNode.removeChild(rootEl);
      }
      rootEl = null;
    },
  };
}