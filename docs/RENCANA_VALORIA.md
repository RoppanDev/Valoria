# Rencana Ekosistem Valoria

## Kondisi sekarang (hasil baca 4 file)
| File | Isi | Hubungan ke game |
|---|---|---|
| valoria_character_studio.html | ±6.100 baris, export JSON `valoria:1` (berisi kode) | Tersambung, tapi manual (import file) |
| Valoria_Creature_Studio.html | ±3.200 baris, simpan di localStorage, export .js / .json | Tidak ada importer. Golem & goblin di game adalah salinan kode |
| valoria_map_studio.html | ±6.000 baris, project `valoria_map_studio_v3` (.vmap.json), localStorage + IndexedDB | Game belum membaca file map sama sekali |
| valoria_survivor.html | ±8.800 baris, ±1,5 MB (±900 KB satu baris data mesh `window.__VB`) | Membaca karakter dan aset `valoriaAsset:1` |

Catatan:
- Skrip utama Map Studio dan game dibungkus satu `(function(){ 'use strict'; ... })()`. Memotongnya langsung jadi banyak `<script>` atau ES Module akan merusak scope.
- Kode karakter tersalin di beberapa tempat (`DEFAULT_STUDIO_CHARACTER` di game, `charpkg` di Creature Studio).
- Map Studio punya dua `function findInteractable`. Jangan diubah saat pemecahan.
- Semua memakai three.js r128. Jangan di-upgrade selama migrasi.
- Game membaca aset dari "Asset Studio" yang tidak ada di 4 file ini.

## Struktur folder
```
valoria/
  legacy/                 4 file asli, TIDAK PERNAH diedit
  apps/
    game/parts/           potongan bernomor: 010_head.html, 020_css.css, 030_....js
    studio-map/parts/
    studio-character/parts/
    studio-creature/parts/
  shared/                 runtime yang dipakai studio DAN game (diisi bertahap)
    character/  creature/  map/  io/
  content/                HASIL studio, DIBACA game
    characters/*.character.json
    creatures/*.creature.json
    maps/*.vmap.json
    assets/*.asset.json
    manifest.json         daftar isi, dibuat otomatis oleh server
  assets/                 data besar (mesh survivor)
  dist/                   hasil build (yang dibuka di browser)
  tools/                  split.py, build.py, server.mjs
  docs/
  .github/copilot-instructions.md
```

## Alur "Simpan", bukan "Export"
Studio -> tombol Simpan -> server lokal -> content/ -> game membaca manifest.json -> git commit -> GitHub.

- Browser tidak bisa menulis bebas ke folder. Pakai server Node kecil (`tools/server.mjs`).
- Alternatif tanpa server: File System Access API (`showDirectoryPicker`), hanya Chrome/Edge desktop.
- GitHub Pages hanya statis: di sana game bisa membaca content/, studio tidak bisa menyimpan. Tombol download tetap dipertahankan sebagai cadangan.
- Server: hanya `127.0.0.1`, hanya boleh menulis ke content/, tolak nama berisi `..` atau `/`, tolak JSON tidak valid, simpan cadangan file lama.
- File content berisi kode yang dijalankan (`new Function`). Muat hanya file buatan sendiri.
- Progress pemain tetap di localStorage, terpisah dari content.

## Kontrak data (ditetapkan sebelum menyambung)
| Jenis | Penanda format | Catatan |
|---|---|---|
| Karakter | `valoria: 1` | format yang sudah ada |
| Makhluk | isi satu `S.creatures[id]`, tambah `valoriaCreature: 1` | satu file per makhluk |
| Map | `format: 'valoria_map_studio_v3'` | format yang sudah ada |
| Aset | `valoriaAsset: 1` | format yang sudah dibaca game |

Agar "matang saat masuk game": preview studio dan game harus memakai runtime yang sama di `shared/`. Studio menyimpan data, game tidak lagi menyalin kode.

## Tahapan (satu tahap selesai dan lolos tes, baru lanjut)
0. **Amankan.** Buat repo, taruh 4 file di legacy/, commit, `git tag asli`. Tulis checklist: apa saja yang harus jalan di tiap file.
1. **Pecah mekanis (pakai skrip, bukan Copilot).** split.py memotong di batas banner menjadi parts/. build.py menggabungkan lagi. Lulus jika hasil build sama persis byte per byte dengan asli (SHA-256). Potongan ini belum file mandiri, hanya supaya mudah dibaca dan diedit.
2. **Keluarkan data besar** (`window.__VB`, `DEFAULT_STUDIO_CHARACTER`, `charpkg`) ke assets/ dan content/. Wajib pakai skrip.
3. **Server + tombol Simpan** di tiap studio, satu studio per commit. Urutan: karakter, makhluk, map.
4. **Game membaca content/**:
   a. karakter (paling mudah, importer sudah ada)
   b. makhluk (pindahkan runtime ke shared/creature, ganti golem/goblin hardcode satu per satu)
   c. map (paling berat: runtime pembangun map harus dipindah ke shared/map, lalu dunia bawaan game diganti; sediakan fallback ke dunia lama)
   d. aset
5. **Rapikan jadi ES Module**, satu modul per commit. Hati-hati: `onclick=` inline dan `window.valoriaGame` butuh ekspor global.
6. **Publish** dist/ + content/ + assets/ ke GitHub Pages. Cek lisensi model "Survivor" sebelum repo dibuat publik.

## Checklist tes tiap commit
- [ ] Terbuka tanpa error di console
- [ ] Studio: buat/ubah, simpan, muat ulang, data masih ada
- [ ] Game: jalan, serang, tangkis, toko, ganti armor, tani
- [ ] `git diff --stat` hanya berisi file yang memang diminta
