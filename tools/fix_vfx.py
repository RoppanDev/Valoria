#!/usr/bin/env python3
"""Perbaikan: game menjalankan hook onUpdate/onDispose karakter, sehingga efek senjata berakhir."""
import sys
from pathlib import Path

PART = Path(__file__).resolve().parent.parent / "apps/game/parts/021_const_charimport.txt"

TICK_OLD = "BP.updateEffects(dt);"
TICK_NEW = """/* Jalankan hook per frame milik karakter dan senjata (VFX, kain, rambut). */
          const ud=m.userData;ud.animName=anim;ud.clock=(ud.clock||0)+dt;
          const hookFrame={time:ud.clock,dt,anim,cloth:data.cloth||{},reset:fresh&&anim==='death'};
          (ud.onUpdate||[]).forEach(fn=>{try{fn(hookFrame);}catch(e){if(!fn.failed){fn.failed=true;console.warn('Hook karakter gagal:',e);}}});
          BP.updateEffects(dt);"""
DISPOSE_OLD = "BP&&BP.clearEffects();"
DISPOSE_NEW = "(cur.model.userData.onDispose||[]).forEach(f=>{try{f();}catch(e){console.warn(e);}}); BP&&BP.clearEffects();"

def main():
    text = PART.read_bytes().decode("utf-8")
    if "hookFrame" in text:
        print("Sudah terpasang.")
        return
    if text.count(TICK_OLD) != 1 or text.count(DISPOSE_OLD) != 1:
        sys.exit("Kode tidak sesuai dugaan, tidak ada yang diubah.")
    text = text.replace(DISPOSE_OLD, DISPOSE_NEW).replace(TICK_OLD, TICK_NEW)
    PART.write_bytes(text.encode("utf-8"))
    print("Perbaikan VFX terpasang.")

if __name__ == "__main__":
    main()
