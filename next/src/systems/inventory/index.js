import config from './config.json' with { type: 'json' };

/**
 * Sistem Inventory & Koin pemain.
 * Seluruh perubahan state disiarkan melalui EventBus agar UI dan sistem lain tetap sinkron.
 */
export function createInventorySystem() {
  let events = null;
  let coins = config.startingCoins;
  let items = config.startingItems.map((item) => ({ ...item }));

  let unsubAdd = null;
  let unsubRemove = null;
  let unsubSpend = null;
  let unsubAddCoins = null;
  let unsubRequest = null;

  function emitState() {
    if (!events) return;
    events.emit('inventory:state', {
      coins,
      maxSlots: config.maxSlots,
      items: items.map((item) => ({ ...item })),
    });
  }

  function addItem(payload) {
    if (!payload || !payload.id) return false;
    const qty = Number(payload.qty || 1);
    const existing = items.find((i) => i.id === payload.id);

    if (existing) {
      existing.qty += qty;
    } else {
      if (items.length >= config.maxSlots) {
        events.emit('ui:toast', { message: 'Tas penuh! Kosongkan slot terlebih dahulu.' });
        return false;
      }
      items.push({
        id: payload.id,
        name: payload.name || payload.id,
        category: payload.category || 'umum',
        qty,
        description: payload.description || '',
      });
    }

    emitState();
    return true;
  }

  function removeItem(payload) {
    if (!payload || !payload.id) return false;
    const qty = Number(payload.qty || 1);
    const idx = items.findIndex((i) => i.id === payload.id);
    if (idx === -1) return false;

    items[idx].qty -= qty;
    if (items[idx].qty <= 0) {
      items.splice(idx, 1);
    }

    emitState();
    return true;
  }

  function addCoins(amount) {
    const gain = Number(amount || 0);
    if (gain <= 0) return;
    coins += gain;
    emitState();
  }

  function spendCoins(amount) {
    const cost = Number(amount || 0);
    if (cost <= 0) return true;
    if (coins < cost) {
      events.emit('ui:toast', { message: 'Koin tidak cukup!' });
      return false;
    }
    coins -= cost;
    emitState();
    return true;
  }

  return {
    name: 'inventory',

    init(game) {
      events = game.events;

      unsubAdd = events.on('inventory:add', addItem);
      unsubRemove = events.on('inventory:remove', removeItem);
      unsubAddCoins = events.on('inventory:addCoins', addCoins);
      unsubSpend = events.on('inventory:spendCoins', ({ amount, onSuccess }) => {
        if (spendCoins(amount) && typeof onSuccess === 'function') {
          onSuccess();
        }
      });
      unsubRequest = events.on('inventory:requestState', emitState);

      emitState();
    },

    update() {},

    dispose() {
      if (unsubAdd) unsubAdd();
      if (unsubRemove) unsubRemove();
      if (unsubAddCoins) unsubAddCoins();
      if (unsubSpend) unsubSpend();
      if (unsubRequest) unsubRequest();
      events = null;
    },
  };
}