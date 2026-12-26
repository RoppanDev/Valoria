#!/usr/bin/env python3
"""Pecah legacy/*.html jadi potongan di apps/<nama>/parts/. Isi tidak diubah sama sekali."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APPS = {
    "game": "valoria_survivor.html",
    "studio-map": "valoria_map_studio.html",
    "studio-character": "valoria_character_studio.html",
    "studio-creature": "Valoria_Creature_Studio.html",
}
BIG = 50_000      # baris sepanjang ini = data, dipisah sendiri
MIN_LINES = 80    # potongan tidak dibuat lebih kecil dari ini

def is_banner(lines, i):
    t = lines[i].strip()
    if re.match(rb"(//|/\*)\s*={5,}", t):
        # hanya garis pembuka banner, bukan garis penutupnya
        prev = lines[i - 1].strip() if i else b""
        return not re.match(rb"(//|/\*)?\s*[A-Z0-9]", prev) or not prev.startswith((b"//", b"/*"))
    return t.startswith((b"<style", b"<script", b"<body"))

def slug(chunk):
    for line in chunk[:6]:
        if len(line) > 300:
            continue
        words = re.findall(r"[A-Za-z0-9]+", line.decode("utf-8", "ignore"))
        if words:
            return "_".join(words[:5]).lower()[:40]
    return "bagian"

def cut(lines):
    parts, start = [], 0
    for i, line in enumerate(lines):
        if len(line) > BIG:
            if i > start:
                parts.append((lines[start:i], False))
            parts.append(([line], True))
            start = i + 1
        elif i - start >= MIN_LINES and is_banner(lines, i):
            parts.append((lines[start:i], False))
            start = i
    if start < len(lines):
        parts.append((lines[start:], False))
    return parts

def main():
    for app, name in APPS.items():
        src, out = ROOT / "legacy" / name, ROOT / "apps" / app / "parts"
        if not src.exists():
            sys.exit(f"Tidak ketemu: {src}")
        if out.exists():
            sys.exit(f"{out} sudah ada. Dibatalkan supaya editanmu tidak tertimpa.")
    for app, name in APPS.items():
        data = (ROOT / "legacy" / name).read_bytes()
        out = ROOT / "apps" / app / "parts"
        out.mkdir(parents=True)
        files = []
        for n, (chunk, big) in enumerate(cut(data.splitlines(keepends=True)), 1):
            fname = f"{n:03d}_DATA_jangan_dibuka.txt" if big else f"{n:03d}_{slug(chunk)}.txt"
            (out / fname).write_bytes(b"".join(chunk))
            files.append(fname)
        (out.parent / "parts.json").write_text(json.dumps({"output": name, "parts": files}, indent=2) + "\n")
        print(f"{app}: {len(files)} potongan")

if __name__ == "__main__":
    main()
