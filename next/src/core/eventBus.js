/**
 * Event bus sederhana untuk komunikasi antar sistem secara terisolasi.
 */
export class EventBus {
  constructor() {
    this.listeners = new Map();
  }

  /**
   * Mendaftarkan pendengar untuk sebuah nama event.
   * @param {string} eventName
   * @param {Function} handler
   * @returns {Function} Fungsi untuk membatalkan pendaftaran.
   */
  on(eventName, handler) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }
    this.listeners.get(eventName).add(handler);

    return () => this.off(eventName, handler);
  }

  /**
   * Mendaftarkan pendengar yang hanya dijalankan satu kali.
   * @param {string} eventName
   * @param {Function} handler
   */
  once(eventName, handler) {
    const wrapper = (payload) => {
      this.off(eventName, wrapper);
      handler(payload);
    };
    this.on(eventName, wrapper);
  }

  /**
   * Menghapus pendengar dari sebuah event.
   * @param {string} eventName
   * @param {Function} handler
   */
  off(eventName, handler) {
    const handlers = this.listeners.get(eventName);
    if (!handlers) return;
    handlers.delete(handler);
    if (handlers.size === 0) {
      this.listeners.delete(eventName);
    }
  }

  /**
   * Memicu event beserta data opsional ke seluruh pendengar terdaftar.
   * @param {string} eventName
   * @param {*} payload
   */
  emit(eventName, payload) {
    const handlers = this.listeners.get(eventName);
    if (!handlers) return;
    for (const handler of handlers) {
      handler(payload);
    }
  }

  /**
   * Menghapus seluruh pendengar yang terdaftar.
   */
  clear() {
    this.listeners.clear();
  }
}