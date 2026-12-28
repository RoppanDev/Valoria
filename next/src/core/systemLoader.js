/**
 * Mengelola siklus hidup seluruh sistem permainan:
 * pendaftaran, inisialisasi, pembaruan per frame, dan pembersihan memori.
 */
export class SystemLoader {
  /**
   * @param {object} game - Konteks utama permainan.
   */
  constructor(game) {
    this.game = game;
    this.systems = [];
    this.systemMap = new Map();
  }

  /**
   * Mendaftarkan sistem baru dengan validasi kontrak dasar.
   * @param {{ name: string, init: Function, update: Function, dispose: Function }} system
   */
  register(system) {
    if (!system || typeof system.name !== 'string') {
      throw new Error('Sistem harus memiliki properti "name" bertipe string.');
    }
    if (this.systemMap.has(system.name)) {
      throw new Error(`Sistem dengan nama "${system.name}" sudah terdaftar.`);
    }
    if (
      typeof system.init !== 'function' ||
      typeof system.update !== 'function' ||
      typeof system.dispose !== 'function'
    ) {
      throw new Error(
        `Sistem "${system.name}" wajib memiliki metode init(game), update(dt), dan dispose().`
      );
    }

    this.systems.push(system);
    this.systemMap.set(system.name, system);
  }

  /**
   * Mengambil instansi sistem berdasarkan nama.
   * @param {string} name
   * @returns {object|undefined}
   */
  get(name) {
    return this.systemMap.get(name);
  }

  /**
   * Menginisialisasi seluruh sistem secara berurutan.
   */
  async initAll() {
    for (const system of this.systems) {
      await system.init(this.game);
      this.game.events.emit('system:initialized', { name: system.name });
    }
    this.game.events.emit('systems:ready', {
      count: this.systems.length,
      names: this.systems.map((s) => s.name),
    });
  }

  /**
   * Memperbarui seluruh sistem yang terdaftar pada setiap frame.
   * @param {number} dt - Delta time dalam satuan detik.
   */
  updateAll(dt) {
    for (const system of this.systems) {
      system.update(dt);
    }
  }

  /**
   * Membersihkan seluruh sistem secara terbalik dari urutan pendaftaran.
   */
  disposeAll() {
    for (let i = this.systems.length - 1; i >= 0; i--) {
      this.systems[i].dispose();
    }
    this.systems.length = 0;
    this.systemMap.clear();
  }
}