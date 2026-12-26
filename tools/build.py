#!/usr/bin/env python3
"""Gabungkan potongan jadi dist/*.html. Pakai --check untuk membandingkan dengan legacy/."""
import hashlib, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def main():
    check, bad = "--check" in sys.argv, 0
    manifests = sorted(ROOT.glob("apps/*/parts.json"))
    if not manifests:
        sys.exit("Belum ada potongan. Jalankan split.py dulu.")
    (ROOT / "dist").mkdir(exist_ok=True)
    for m in manifests:
        cfg = json.loads(m.read_text())
        folder = m.parent / "parts"
        extra = {p.name for p in folder.iterdir()} - set(cfg["parts"])
        if extra:
            sys.exit(f"{folder}: file tidak terdaftar di parts.json: {sorted(extra)}")
        data = b"".join((folder / p).read_bytes() for p in cfg["parts"])
        (ROOT / "dist" / cfg["output"]).write_bytes(data)
        status = "dibuat"
        if check:
            asli = (ROOT / "legacy" / cfg["output"]).read_bytes()
            same = hashlib.sha256(data).digest() == hashlib.sha256(asli).digest()
            status, bad = ("IDENTIK" if same else "BEDA"), bad + (not same)
        print(f"{cfg['output']}: {status}")
    sys.exit(1 if bad else 0)

if __name__ == "__main__":
    main()
