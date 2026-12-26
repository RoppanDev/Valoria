# Aturan kerja untuk Valoria

Baca docs/RENCANA_VALORIA.md. Balas dalam Bahasa Indonesia.

## Dilarang
- Mengubah, memindah, atau menghapus apa pun di legacy/ dan dist/.
- Membuka atau menulis ulang data besar di assets/ (base64, mesh).
- Menulis ulang satu file penuh. Ubah hanya bagian yang diminta.
- Rename, reformat, "bersih-bersih", optimasi, atau memperbaiki bug yang tidak diminta.
- Menghapus kode yang terlihat tidak terpakai atau duplikat. Laporkan saja.
- Meng-upgrade three.js (tetap r128) atau menambah library tanpa izin.
- Mengganti kode dengan komentar seperti "sisanya sama".
- Mengubah format data atau key localStorage yang sudah ada.

## Wajib
- Kerjakan SATU tugas per permintaan.
- Sebelum mengedit: sebutkan file yang akan diubah dan rencananya, lalu tunggu persetujuan.
- Saat memindahkan kode: pindahkan persis, tanpa mengubah isi atau urutan.
- apps/*/parts/ adalah potongan satu skrip yang digabung build.py. Jangan tambahkan import/export atau pembungkus di dalamnya.
- Setelah mengedit: jalankan `python tools/build.py`, sebutkan yang diubah dan cara mengetesnya.
- Kalau ragu atau kode tidak sesuai dugaan: berhenti dan tanya.

## Format prompt
Tugas: ...
File yang boleh diubah: ...
File yang hanya boleh dibaca: ...
Selesai jika: ...
