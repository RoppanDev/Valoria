# Arsitektur Valoria v2 (`next/`)

Dokumen ini menjelaskan struktur dan aturan pengembangan untuk kerangka baru Valoria v2 berbasis **Three.js 0.187.0** dan **Vite 8.4.6**.

## Prinsip Utama
1. **1 Fitur = 1 Folder**: Setiap sistem berada di dalam `src/systems/<nama-fitur>/`.
2. **Data di JSON, Logika di Kode**: Semua konstanta, angka penyeimbang, parameter visual, dan pengaturan disimpan di file `.json` (misalnya `config.json`).
3. **Kontrak Sistem Seragam**: Setiap sistem wajib mengembalikan objek dengan properti dan metode:
   - `name`: string unik
   - `init(game)`: inisialisasi resource, mesh, dan listener event
   - `update(dt)`: pembaruan logika per frame (`dt` dalam detik)
   - `dispose()`: pembersihan geometry, material, DOM, dan listener event
4. **Komunikasi Lewat Event**: Antar sistem tidak boleh saling mengimpor logika internal. Gunakan `game.events.emit(...)` dan `game.events.on(...)`.
5. **Tanpa Aset Eksternal**: Seluruh geometri, tekstur, dan audio dibuat secara prosedural atau dipindahkan dari logika repo lama.

## Struktur Direktori
- `index.html`: Entry point aplikasi dan wadah canvas (`#app`) serta UI (`#ui-layer`).
- `src/main.js`: Inisialisasi renderer, scene, camera, game loop, dan pendaftaran sistem.
- `src/core/eventBus.js`: Sistem event bus ringan untuk komunikasi antar modul.
- `src/core/systemLoader.js`: Pengelola siklus hidup (`register`, `initAll`, `updateAll`, `disposeAll`).
- `src/systems/`: Kumpulan fitur terpisah per folder.

## Daftar Sistem Aktif
- `fps` (`src/systems/fps/`): Menampilkan metrik performa melalui `stats.js`. Mendukung event `fps:toggle`.