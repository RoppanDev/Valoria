#!/usr/bin/env python3
"""Gabungkan potongan jadi dist/*.html. Pakai --check untuk membandingkan dengan legacy/."""
import argparse, hashlib, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GAME = "valoria_survivor.html"
INSERT_BEFORE = "016_"   # runtime makhluk disisipkan setelah EnemyManager

def between(folder, prefix, start, end):
    """Ambil teks dari penanda start sampai sebelum penanda end pada satu potongan studio."""
    matches = sorted((ROOT / folder).glob(prefix + "*.txt"))
    if len(matches) != 1:
        sys.exit(f"Potongan {prefix} di {folder} tidak ditemukan.")
    text = matches[0].read_text(encoding="utf-8")
    a = text.find(start)
    b = text.find(end, a + len(start)) if end else len(text)
    if a < 0 or b < 0:
        sys.exit(f"Penanda '{start}' tidak ditemukan di {matches[0].name}.")
    return text[a:b]

def creature_runtime():
    """Pembangun makhluk diambil langsung dari studio, supaya game dan studio selalu sama."""
    studio = "apps/studio-creature/parts"
    code = (
        between(studio, "008_", "const matCache", None) + "\n"
        + between(studio, "009_", "function buildCreature(", "function disposeTree(") + "\n"
        + "const builtin = () => { throw new Error('model tidak bisa dibangun'); };\n"
    )
    loader = (ROOT / "shared/creature/game_loader.js").read_text(encoding="utf-8")
    return ("      /* DIBUAT OTOMATIS oleh tools/build.py */\n" + code + loader).encode("utf-8")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--output-dir", type=Path, default=ROOT / "dist")
    args = parser.parse_args()
    output_dir = args.output_dir
    if not output_dir.is_absolute():
        output_dir = ROOT / output_dir
    check, bad = args.check, 0
    manifests = sorted(ROOT.glob("apps/*/parts.json"))
    if not manifests:
        sys.exit("Belum ada potongan. Jalankan split.py dulu.")
    output_dir.mkdir(parents=True, exist_ok=True)
    for m in manifests:
        cfg = json.loads(m.read_text())
        folder = m.parent / "parts"
        actual = {p.relative_to(folder).as_posix() for p in folder.rglob("*") if p.is_file()}
        expected = set(cfg["parts"])
        extra, missing = actual - expected, expected - actual
        if extra:
            sys.exit(f"{folder}: file tidak terdaftar di parts.json: {sorted(extra)}")
        if missing:
            sys.exit(f"{folder}: file di parts.json tidak ditemukan: {sorted(missing)}")
        is_game = cfg["output"] == GAME
        anchors = [p for p in cfg["parts"] if Path(p).name.startswith(INSERT_BEFORE)]
        if is_game and len(anchors) != 1:
            sys.exit("Posisi sisip runtime makhluk harus muncul tepat satu kali di game.")
        chunks, inserted = [], False
        for p in cfg["parts"]:
            if is_game and p == anchors[0]:
                chunks.append(creature_runtime())
                inserted = True
            chunks.append((folder / p).read_bytes())
        if is_game and not inserted:
            sys.exit("Runtime makhluk tidak berhasil disisipkan di game.")
        data = b"".join(chunks)
        (output_dir / cfg["output"]).write_bytes(data)
        status = "dibuat"
        if check:
            asli = (ROOT / "legacy" / cfg["output"]).read_bytes()
            same = hashlib.sha256(data).digest() == hashlib.sha256(asli).digest()
            status, bad = ("IDENTIK" if same else "BEDA"), bad + (not same)
        print(f"{cfg['output']}: {status}")
    sys.exit(1 if bad else 0)

if __name__ == "__main__":
    main()
