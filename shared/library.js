/* Library aset bersama Valoria: satu pintu baca dan simpan untuk semua studio dan game. */
(function () {
  'use strict';
  var MARKER = { characters: 'valoria', creatures: 'valoriaCreature', studio: 'valoriaStudio', maps: 'valoriaMap' };

  async function json(url) {
    var res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('Gagal membaca ' + url + ' (' + res.status + ')');
    return res.json();
  }

  async function list(kind) {
    var assets = (await json('/content/manifest.json')).assets || [];
    return kind ? assets.filter(function (a) { return a.kind === kind; }) : assets;
  }

  async function get(uid) {
    var a = (await list()).find(function (x) { return x.uid === uid; });
    if (!a) throw new Error('Aset tidak ditemukan: ' + uid);
    var data = await json('/' + a.path);
    if (a.kind === 'objects') return data.assets.find(function (x) { return x.id === a.id; });
    if (a.kind === 'vegetation') return data.veg.find(function (x) { return x.id === a.id; });
    if (a.kind === 'overrides') return data.overrides[a.id];
    return data;
  }

  async function save(kind, id, data) {
    if (!MARKER[kind]) throw new Error('Jenis tidak bisa disimpan langsung: ' + kind);
    var body = Object.assign({}, data);
    body[MARKER[kind]] = 1;
    var res = await fetch('/api/save/' + kind + '/' + encodeURIComponent(id), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    var text = await res.text();
    if (!res.ok) throw new Error(text || String(res.status));
    return text;
  }

  window.ValoriaLibrary = { list: list, get: get, save: save };
})();
