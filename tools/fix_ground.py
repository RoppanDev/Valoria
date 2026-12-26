#!/usr/bin/env python3
"""Perbaikan: VFX senjata mengikuti tinggi tanah game, bukan lantai datar studio (y = 0)."""
import sys
from pathlib import Path

PART = Path(__file__).resolve().parent.parent / "apps/game/parts/021_const_charimport.txt"

HELPER = r"""/* Menyesuaikan kode VFX dari studio (lantai datar) dengan medan game saat karakter dimuat. */
        function followTerrain(node){
          if(typeof node==='string'){
            const ground='(window.__valoriaGround?window.__valoriaGround(tmpModelPos.x,tmpModelPos.z):tmpModelPos.y)';
            return node
              .replace(/if \(pos\.y < 0\.45\) pos\.y = 0\.45;\s*model\.getWorldPosition\(tmpModelPos\);/g,
                'model.getWorldPosition(tmpModelPos);\nif (pos.y < '+ground+' + 0.45) pos.y = '+ground+' + 0.45;')
              .replace(/\(tmpModelPos\.y > 0\.7 \? tmpModelPos\.y : 0\.0\)/g, ground)
              .replace(/if \(impactPosScratch\.y < 0\.55\) impactPosScratch\.y = 0\.55;/g,
                'model.getWorldPosition(modelPosScratch);\nif (impactPosScratch.y < modelPosScratch.y + 0.55) impactPosScratch.y = modelPosScratch.y + 0.55;');
          }
          if(Array.isArray(node))return node.map(followTerrain);
          if(node&&typeof node==='object')return Object.fromEntries(Object.entries(node).map(([k,v])=>[k,followTerrain(v)]));
          return node;
        }
        """
ANCHOR = "function compile(d){"
CALL_OLD = "fn(bp,d.loadout,d.body,d.transforms); return {bp,fn};"
CALL_NEW = "if(d.studio)d.studio=followTerrain(d.studio);\n          " + CALL_OLD

def main():
    text = PART.read_bytes().decode("utf-8")
    if "followTerrain" in text:
        print("Sudah terpasang.")
        return
    if text.count(ANCHOR) != 1 or text.count(CALL_OLD) != 1:
        sys.exit("Kode tidak sesuai dugaan, tidak ada yang diubah.")
    text = text.replace(CALL_OLD, CALL_NEW).replace(ANCHOR, HELPER + ANCHOR)
    PART.write_bytes(text.encode("utf-8"))
    print("Perbaikan tinggi tanah terpasang.")

if __name__ == "__main__":
    main()
