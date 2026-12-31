/* Karakter asli (content/characters/hero) untuk Test Walk di Studio Map. */
(function () {
  'use strict';
  var holder = null, model = null, BP = null, data = null, terakhir = 0, lalu = new THREE.Vector3(), arah = 0, waktu = 0, disembunyikan = [];
  fetch('/content/characters/hero.character.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
    data = d;
    BP = new Function(d.core + '\nreturn BP;')();
    var susun = new Function('return (' + d.build + ')')();
    Object.keys(d.anims).forEach(function (n) { BP.compiledAnims()[n] = new Function('p', 'model', 'animTime', 'elapsed', 'state', 'ctx', d.anims[n]); });
    model = susun(BP, d.loadout, d.body, d.transforms);
    holder = new THREE.Group(); holder.add(model); holder.visible = false;
  }).catch(function (e) { console.warn('Avatar gagal dimuat:', e.message); });

  window.ValoriaAvatar = {
    update: function (scene, camera, walk, dt, penanda) {
      if (!holder) return;
      if (!holder.visible) arah = walk.yaw + Math.PI;
      disembunyikan = (penanda || []).filter(Boolean);
      disembunyikan.forEach(function (m) { m.visible = false; });
      if (holder.parent !== scene) scene.add(holder);
      terakhir = performance.now(); waktu += dt;
      var p = walk.pos, dx = p.x - lalu.x, dz = p.z - lalu.z, laju = Math.hypot(dx, dz) / Math.max(dt, 0.001);
      lalu.copy(p);
      if (laju > 0.3) arah = Math.atan2(dx, dz);
      holder.visible = true; holder.position.copy(p); holder.rotation.y = arah;
      var anim = !walk.onGround ? 'jump' : laju > 6.5 ? 'run' : laju > 0.3 ? 'walk' : 'idle';
      model.userData.animName = anim.toUpperCase();
      try { BP.updateCharacterAnimation(model, anim, waktu, waktu, {}); } catch (e) {}
      model.rotation.y = 0;
      var cp = Math.cos(walk.pitch), x = Math.sin(walk.yaw), z = Math.cos(walk.yaw);
      camera.position.set(p.x + x * cp * 4.6, Math.max(p.y + 0.5, p.y + 1.6 + Math.sin(walk.pitch) * 4.6), p.z + z * cp * 4.6);
      camera.lookAt(p.x, p.y + 1.35, p.z);
    }
  };
  setInterval(function () { if (holder && performance.now() - terakhir > 250) { holder.visible = false; disembunyikan.forEach(function (m) { m.visible = true; }); disembunyikan = []; } }, 250);
})();
