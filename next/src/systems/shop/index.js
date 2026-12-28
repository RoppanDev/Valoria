import shopData from './items.json' with { type: 'json' };

/**
 * Sistem Toko yang membaca katalog barang dari items.json.
 * Pembelian diproses melalui event ke sistem Inventory.
 */
export function createShopSystem() {
  let events = null;
  let unsubBuy = null;
  let unsubRequest = null;

  function emitCatalog() {
    if (!events) return;
    events.emit('shop:catalog', {
      title: shopData.title,
      catalog: shopData.catalog.map((item) => ({ ...item })),
    });
  }

  function handleBuy(itemId) {
    const product = shopData.catalog.find((p) => p.id === itemId);
    if (!product) return;

    events.emit('inventory:spendCoins', {
      amount: product.price,
      onSuccess: () => {
        events.emit('inventory:add', {
          id: product.id,
          name: product.name,
          category: product.category,
          qty: 1,
          description: product.description,
        });
        events.emit('ui:toast', { message: `Berhasil membeli ${product.name}!` });
      },
    });
  }

  return {
    name: 'shop',

    init(game) {
      events = game.events;
      unsubBuy = events.on('shop:buy', handleBuy);
      unsubRequest = events.on('shop:requestCatalog', emitCatalog);
      emitCatalog();
    },

    update() {},

    dispose() {
      if (unsubBuy) unsubBuy();
      if (unsubRequest) unsubRequest();
      events = null;
    },
  };
}