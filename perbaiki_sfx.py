import re, pathlib, sys
# Matikan suara aksi karakter bawaan game. Suara karakter hanya dari file studio.
BARIS = "['swing','hit','hurt','block','parry','guardBreak','jump','land','equip'].forEach(n => { SoundEngine[n] = function () {}; }); // suara karakter hanya dari studio"
POLA = re.compile(r"(const SoundEngine = \{.*?\berror\(\) \{[^\n]*\}[ \t]*\r?\n([ \t]*)\};)", re.S)
ketemu = 0
for f in pathlib.Path('.').rglob('*'):
    if not f.is_file() or f.suffix not in ('.txt', '.js', '.html') or {'dist', 'node_modules', '.git'} & set(f.parts):
        continue
    s = f.read_bytes().decode('utf-8', 'ignore')
    if 'const SoundEngine = {' not in s:
        continue
    if BARIS in s:
        print('Sudah diperbaiki:', f); ketemu += 1; continue
    baru, n = POLA.subn(lambda m: m.group(1) + '\n' + m.group(2) + BARIS, s, count=1)
    if n:
        f.write_bytes(baru.encode('utf-8')); print('Beres:', f); ketemu += 1
    else:
        print('Gagal, tidak diubah:', f)
if not ketemu:
    sys.exit('Tidak ada file yang diubah.')
