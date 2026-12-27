import sys
if len(sys.argv)!=2: sys.exit('Pakai: python3 perbaiki_efek.py <file yang berisi followTerrain>')
f=sys.argv[1]
s=open(f,encoding='utf-8',newline='').read()
if 'd.core=followTerrain(d.core)' in s: sys.exit('Sudah diperbaiki, tidak ada yang diubah.')
def rep(a,b):
    global s
    if s.count(a)!=1: sys.exit('Gagal, tidak ada yang diubah. Teks tidak cocok: '+a)
    s=s.replace(a,b)
# celah antar baris bisa berupa baris baru asli ATAU teks "\n" (kode yang disimpan sebagai string di dalam core)
rep(r".replace(/if \(pos\.y < 0\.45\) pos\.y = 0\.45;\s*model\.getWorldPosition\(tmpModelPos\);/g,",
    r".replace(/if \(pos\.y < 0\.45\) pos\.y = 0\.45;(?:\s|\\+[rnt])*model\.getWorldPosition\(tmpModelPos\);/g,")
rep(r"'model.getWorldPosition(tmpModelPos);\nif (pos.y < '", r"'model.getWorldPosition(tmpModelPos); if (pos.y < '")
rep(r"'model.getWorldPosition(modelPosScratch);\nif (impactPosScratch.y", r"'model.getWorldPosition(modelPosScratch); if (impactPosScratch.y")
rep("const bp=new Function(d.core+", "d.core=followTerrain(d.core); const bp=new Function(d.core+")
open(f,'w',encoding='utf-8',newline='').write(s)
print('Beres:',f)
