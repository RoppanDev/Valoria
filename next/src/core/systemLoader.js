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
    this.assetStats = { meshes: 0, triangles: 0 };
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

  compileAssetRecipe(source) {
    if (!import.meta.env.DEV) throw new Error('Editor recipe hanya tersedia saat development.');
    if (typeof source !== 'string' || source.length > 256 * 1024) {
      throw new Error('Recipe harus berupa teks dengan ukuran maksimal 256 KiB.');
    }

    const trackedResources = new Set();
    const helpers = Object.freeze({
      clamp: this.game.THREE.MathUtils.clamp,
      lerp: this.game.THREE.MathUtils.lerp,
      trackResource(resource) {
        if (!resource || typeof resource.dispose !== 'function') {
          throw new Error('trackResource hanya menerima resource Three.js yang memiliki dispose().');
        }
        trackedResources.add(resource);
        return resource;
      },
      disposeResources() {
        const errors = [];
        trackedResources.forEach((resource) => {
          try {
            resource.dispose();
          } catch (error) {
            errors.push(error);
          }
        });
        trackedResources.clear();
        if (errors.length) throw new AggregateError(errors, 'Gagal membersihkan resource recipe.');
      },
      seededRandom(seed) {
        let state = seed >>> 0;
        return () => {
          state = (state * 1664525 + 1013904223) >>> 0;
          return state / 4294967296;
        };
      },
    });
    const factory = new Function('THREE', 'helpers', `"use strict";\n${source}`);
    const recipe = factory(this.game.THREE, helpers);
    if (!recipe || typeof recipe.apply !== 'function') {
      throw new Error('recipe.js harus mengembalikan objek dengan fungsi apply(root, THREE, config, helpers).');
    }
    return { recipe, helpers };
  }

  validateAssetRoot(root) {
    let meshes = 0;
    let triangles = 0;
    root.traverse((object) => {
      if (!object.isMesh) return;
      const geometry = object.geometry;
      const positions = geometry?.attributes?.position;
      if (!positions || positions.count === 0) {
        throw new Error(`Mesh "${object.name || object.type}" tidak memiliki vertex posisi.`);
      }
      if (!geometry.attributes.normal) geometry.computeVertexNormals();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => {
        if (material?.vertexColors && !geometry.attributes.color) {
          material.vertexColors = false;
          material.needsUpdate = true;
        }
      });
      meshes += 1;
      const perInstance = geometry.index ? geometry.index.count / 3 : positions.count / 3;
      triangles += perInstance * (object.isInstancedMesh ? object.count : 1);
    });
    this.assetStats.meshes += meshes;
    this.assetStats.triangles += Math.round(triangles);
    return { meshes, triangles: Math.round(triangles) };
  }

  /**
   * Menginisialisasi sistem pengganti sebelum menukar sistem aktif.
   * Jika inisialisasi gagal, sistem lama tetap terdaftar dan berjalan.
   * @param {string} name
   * @param {{ name: string, init: Function, update: Function, dispose: Function }} replacement
   */
  async prepareReplacement(name, replacement) {
    const index = this.systems.findIndex((system) => system.name === name);
    if (index < 0) throw new Error(`Sistem "${name}" tidak ditemukan.`);
    if (!replacement || replacement.name !== name) {
      throw new Error(`Sistem pengganti harus bernama "${name}".`);
    }

    const scene = this.game.scene;
    const camera = this.game.camera;
    const previousBackground = scene.background;
    const previousFog = scene.fog;
    const previousCameraPosition = camera.position.clone();
    const previousCameraQuaternion = camera.quaternion.clone();
    const restoreSharedView = () => {
      scene.background = previousBackground;
      scene.fog = previousFog;
      camera.position.copy(previousCameraPosition);
      camera.quaternion.copy(previousCameraQuaternion);
      camera.updateMatrixWorld(true);
    };

    this.assetStats = { meshes: 0, triangles: 0 };
    try {
      await replacement.init(this.game);
    } catch (error) {
      try {
        replacement.dispose();
      } catch (disposeError) {
        restoreSharedView();
        throw new AggregateError([error, disposeError], `Sistem "${name}" gagal disiapkan dan dibersihkan.`);
      }
      restoreSharedView();
      throw error;
    }

    const previous = this.systems[index];
    let finished = false;
    return {
      commit: () => {
        if (finished) throw new Error(`Stage sistem "${name}" sudah diselesaikan.`);
        if (this.systems[index] !== previous) {
          finished = true;
          replacement.dispose();
          throw new Error(`Sistem "${name}" berubah sebelum stage diterapkan.`);
        }
        this.systems[index] = replacement;
        this.systemMap.set(name, replacement);
        finished = true;
        previous.dispose();
        this.game.events.emit('system:replaced', { name });
      },
      dispose: () => {
        if (finished) return;
        finished = true;
        try {
          replacement.dispose();
        } finally {
          restoreSharedView();
        }
      },
      stats: { ...this.assetStats },
    };
  }

  async replace(name, replacement) {
    const staged = await this.prepareReplacement(name, replacement);
    staged.commit();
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