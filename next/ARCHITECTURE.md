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
- `src/core/systemLoader.js`: Pengelola siklus hidup (`register`, `initAll`, `updateAll`, `disposeAll`) dan penggantian sistem bertahap.
- `src/core/chunkStreamQueue.js`: Antrean pembuatan chunk berdasarkan ring dan jarak pemain dengan budget per frame.
- `src/systems/`: Kumpulan fitur terpisah per folder.
- `src/systems/liveEditor/`: Overlay editor aset development-only; buka/tutup dengan `F8`.
- `vite.config.js`: Endpoint simpan lokal untuk sumber sistem aset yang diizinkan.

## Live Editor Aset (Development)
- Sistem visual `bushes`, `grass`, `creatures`, `player`, `world`, `sky`, `environment`, dan `rain` bisa dipilih dari overlay.
- `config.json` diedit sebagai JSON. `recipe.js` harus berisi skrip yang mengembalikan `{ apply(root, THREE, config, helpers) {} }`.
- Editor memvalidasi config dan recipe, membuat sistem pengganti sebelum menukar sistem aktif, lalu membersihkan sistem lama. Bila persiapan gagal, sistem lama tetap terpasang.
- Menerapkan perubahan membangun ulang sistem yang dipilih; state sementara sistem tersebut (misalnya posisi pemain atau HP monster) dapat kembali ke nilai awal.
- Recipe yang menambah geometry, material, atau texture wajib mendaftarkannya dengan `helpers.trackResource(resource)` agar dibersihkan saat sistem diganti.
- Draft disimpan sementara di `localStorage`; tombol Copy dan Download juga tersedia. Apply menyimpan `config.json` dan `recipe.js` lewat endpoint same-origin Vite yang hanya menerima sistem dalam allowlist dan hanya saat server terikat ke loopback.
- Recipe memakai `new Function`, sehingga hanya gunakan kode tepercaya saat development. Editor dan endpoint simpan tidak diaktifkan untuk build produksi.
- Semak dibuat sebagai billboard 2D bertekstur dengan shading prosedural dan `InstancedMesh`; bukan kumpulan model semak 3D.

## Daftar Sistem Aktif
- `fps` (`src/systems/fps/`): Menampilkan metrik performa melalui `stats.js`. Mendukung event `fps:toggle`.

## Startup Bertahap
- Loading overlay tetap tampil selama inisialisasi, pembuatan ring chunk rumput terdekat, dan pre-kompilasi shader.
- Chunk rumput diproses paling banyak dua per frame dengan budget 4 ms; ring terdekat diprioritaskan sebelum ring luar.
- Pembuatan varian semak dan tekstur prosedural Excalibur memberi jeda antar blok agar browser dapat menggambar loading overlay.
- Sebelum overlay ditutup, shader scene dan mesh VFX Excalibur yang tersembunyi diprekompilasi lewat `renderer.compileAsync()` bila tersedia.