import pathlib, sys

p = pathlib.Path("apps/game/parts/024_muat_map.txt")
s = p.read_text()

SKRIP = r'''<script>
(() => {
  const cari = (teks) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === teks);
  const selesai = new Set();
  const cek = setInterval(() => {
    const acuan = cari('Aset Dunia');
    if (!acuan) return;
    const wadah = acuan.parentElement;
    wadah.style.flexWrap = 'wrap';
    ['Muat Map', 'Map Asli', 'Hewan'].forEach((nama) => {
      const b = cari(nama);
      if (!b || selesai.has(nama)) return;
      const lama = b.parentElement;
      b.style.cssText = acuan.style.cssText;
      b.classList.add(...acuan.classList);
      b.style.setProperty('position', 'static', 'important');
      wadah.appendChild(b);
      if (lama !== document.body && lama !== wadah && !lama.querySelector('button')) lama.style.display = 'none';
      if (nama === 'Hewan') b.addEventListener('click', () => { const l = cari('LANJUTKAN') || cari('Lanjutkan'); if (l) l.click(); });
      selesai.add(nama);
    });
    if (selesai.size === 3) clearInterval(cek);
  }, 500);
})();
</script>
'''

if "const selesai = new Set()" in s: sys.exit("BATAL: sudah terpasang")
p.write_text(s + SKRIP)
print("TERPASANG")
