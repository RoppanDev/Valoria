#!/usr/bin/env python3
"""Pindahkan isi legacy/valoria_map_studio.html ke potongan apps/studio-map/parts."""
import difflib, hashlib, json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
app = ROOT / "apps/studio-map"
names = json.loads((app / "parts.json").read_text())["parts"]
chunks = [(app / "parts" / n).read_bytes().splitlines(keepends=True) for n in names]
old = [line for c in chunks for line in c]
new = (ROOT / "legacy/valoria_map_studio.html").read_bytes()

BASE = "199744bdfd28f2aaae4733c828c7dbcb697ecd5c2d08751e6c006474059a2a1d"
if b"".join(old) == new:
    raise SystemExit("Sudah sama, tidak ada yang diubah.")
if hashlib.sha256(b"".join(old)).hexdigest() != BASE:
    raise SystemExit("DIBATALKAN: potongan di apps/studio-map sudah beda dari versi dasar. Tidak ada yang diubah.")

lines = new.splitlines(keepends=True)
ops = difflib.SequenceMatcher(None, old, lines, autojunk=False).get_opcodes()

def pindah(b):
    for tag, i1, i2, j1, j2 in ops:
        if i1 <= b < i2:
            return j1 + (b - i1) if tag == "equal" else j1
    return len(lines)

cuts, total = [0], 0
for c in chunks[:-1]:
    total += len(c)
    cuts.append(pindah(total))
cuts.append(len(lines))
for n, a, b in zip(names, cuts, cuts[1:]):
    (app / "parts" / n).write_bytes(b"".join(lines[a:b]))
assert b"".join((app / "parts" / n).read_bytes() for n in names) == new
print("Berhasil: potongan studio-map sudah diperbarui.")
