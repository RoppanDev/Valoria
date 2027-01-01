/* Gaya serang per senjata. "tebas" memakai klip attack bawaan karakter; busur diurus bow.js. */
window.ValoriaAttack = (function () {
  var STYLES = { tebas: 'Tebas (kombo pedang)', tusuk: 'Tusuk cepat', hantam: 'Hantam dua tangan', sapu: 'Sapuan lebar' };
  /* urutan angka: badanX, badanY, lenganKananX, Y, Z, sikuKanan, arahBilah, lenganKiriX, Y, Z, sikuKiri, majuZ, turun, kakiKanan, kakiKiri */
  var P = {
    tusuk: {
      siap:  [0.05, -0.15, -0.35, 0, -0.18, -1.3, 3.22, -0.5, 0, 0.25, -1.0, 0, 0.03, 0.2, -0.2],
      awal:  [0.05, -0.65, 0.55, 0, -0.3, -2.0, 3.02, -1.0, 0, 0.2, -0.6, -0.1, 0.06, 0.35, -0.3],
      kena:  [0.22, 0.45, -1.5, 0.12, -0.05, -0.05, 3.12, 0.35, 0, 0.35, -0.8, 0.3, 0.09, 0.55, -0.6]
    },
    hantam: {
      siap:  [0.05, 0, -0.6, 0.25, -0.1, -1.1, 2.6, -0.45, -0.3, 0.12, -1.25, 0, 0.03, 0.15, -0.15],
      awal:  [-0.35, 0, -2.85, 0.2, -0.15, -0.8, 2.95, -2.7, -0.35, 0.12, -0.95, -0.08, 0, 0.25, -0.2],
      kena:  [0.6, 0, -0.85, 0.25, -0.05, -0.15, 3.1, -0.7, -0.35, 0.12, -0.3, 0.28, 0.17, 0.7, -0.55]
    },
    sapu: {
      siap:  [0.05, -0.2, -0.5, -0.2, -0.25, -0.8, 2.7, -0.4, 0, 0.3, -0.7, 0, 0.03, 0.15, -0.15],
      awal:  [0.08, -1.05, -1.4, -0.9, -0.3, -0.35, 3.32, -0.9, 0, 0.7, -0.6, -0.05, 0.06, 0.4, -0.3],
      kena:  [0.12, 1.05, -1.45, 0.85, -0.1, -0.15, 3.17, 0.2, 0, 0.8, -0.5, 0.2, 0.08, 0.45, -0.45]
    }
  };
  var map = {};
  /* Model sederhana untuk senjata game yang belum punya aset di studio. */
  var MODELS = {
    wooden: { label: 'Pedang Kayu', len: 0.62, w: 0.055, blade: 0x9a6b3f, guard: 0x5c3d22 },
    iron: { label: 'Pedang Besi', len: 0.48, w: 0.062, blade: 0xcfd8e3, guard: 0x4b5563 },
    heavy: { label: 'Kapak Heavy', len: 0.8, w: 0.045, blade: 0x6b4226, guard: 0x9ca3af, axe: true }
  };
  function buatModel(s) {
    var g = new THREE.Group(); g.name = 'valoriaBlade';
    var add = function (w, h, d, c, x, y, metal) {
      var o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: metal ? 0.35 : 0.8, metalness: metal ? 0.6 : 0.05 }));
      o.name = 'bladePart'; o.position.set(x, y, 0); o.castShadow = true; g.add(o); return o;
    };
    add(0.035, 0.17, 0.035, 0x2f1d10, 0, 0);
    if (s.axe) {
      add(s.w, s.len, s.w, s.blade, 0, 0.08 + s.len / 2);
      add(0.02, 0.26, 0.2, s.guard, 0, s.len - 0.04, true).position.z = 0.09;
      add(0.03, 0.12, 0.08, s.guard, 0, s.len - 0.04, true).position.z = -0.04;
    } else {
      add(0.05, 0.035, 0.18, s.guard, 0, 0.1, true);
      add(0.018, s.len, s.w, s.blade, 0, 0.115 + s.len / 2, s !== MODELS.wooden);
    }
    return g;
  }
  function daftar(BP) {
    var C = BP.BLUEPRINT_CATALOG.weapons;
    Object.keys(MODELS).forEach(function (id) {
      if (!C[id]) C[id] = Object.assign({}, C.unarmed || {}, { id: id, label: MODELS[id].label, name: MODELS[id].label, cycle: id === 'heavy' ? 0.85 : 0.6, isSimple: true });
    });
  }
  function tebak(id) { return /dagger|besi|spear|tombak/i.test(id) ? 'tusuk' : /axe|heavy|kapak|palu|hammer/i.test(id) ? 'hantam' : 'tebas'; }
  function setWeapons(list) {
    map = {};
    (list || []).forEach(function (w) {
      var s = STYLES[w.attackAnim] ? w.attackAnim : tebak(w.id);
      map[w.id] = s; if (w.studioWeapon) map[w.studioWeapon] = s;
    });
  }
  function halus(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function antara(a, b, x) { var k = halus(x); return a.map(function (v, i) { return v + (b[i] - v) * k; }); }

  function pose(m, style, time, cycle) {
    var s = P[style], D = cycle * 1.25, u = (time % D) / D, v;
    if (u < 0.34) v = antara(s.siap, s.awal, u / 0.34);
    else if (u < 0.52) v = antara(s.awal, s.kena, (u - 0.34) / 0.18);
    else if (u < 0.68) v = s.kena;
    else v = antara(s.kena, s.siap, (u - 0.68) / 0.32);
    var p = m.userData.parts, set = function (n, x, y, z) { if (p[n]) p[n].rotation.set(x, y, z); };
    set('torso', v[0], v[1], 0); set('head', -v[0] * 0.6, -v[1] * 0.7, 0);
    set('armR', v[2], v[3], v[4]); set('forearmR', v[5], 0, 0);
    /* arah bilah dihitung dari sudut lengan: pi/2 = lurus ke depan */
    set('weaponPivot', v[6] - 1.57 - v[2] - v[5] > 3.4 ? 3.4 : v[6] - 1.57 - v[2] - v[5], 0, 0);
    set('armL', v[7], v[8], v[9]); set('forearmL', v[10], 0, 0);
    set('legR', v[13], 0, 0); set('legL', v[14], 0, 0); set('shinR', 0.1, 0, 0); set('shinL', Math.max(0, -v[14]) * 0.8, 0, 0);
    m.position.set(0, -v[12], v[11]); m.rotation.set(0, 0, 0);
  }

  var api = { STYLES: STYLES, preview: null, setWeapons: setWeapons, tebak: tebak };
  api.install = function (BP) {
    if (!BP || BP.__serang) return;
    BP.__serang = true;
    daftar(BP);
    var build = BP.buildValoriaCharacter;
    BP.buildValoriaCharacter = function (lo) {
      daftar(BP);
      var m = build(lo), id = (lo || {}).weapon, p = m.userData.parts;
      if (BP.BLUEPRINT_CATALOG.weapons[id] && BP.BLUEPRINT_CATALOG.weapons[id].isSimple && p.forearmR) {
        if (!p.weaponPivot) {
          p.weaponPivot = new THREE.Group(); p.weaponPivot.position.set(0, -0.265, 0.015); p.weaponPivot.rotation.x = 1.32; p.forearmR.add(p.weaponPivot);
        }
        p.weaponPivot.add(buatModel(MODELS[id]));
      }
      return m;
    };
    var upd = BP.updateCharacterAnimation;
    BP.updateCharacterAnimation = function (m, anim, t, el, st) {
      var u = m.userData, id = (u.loadout || {}).weapon;
      var style = api.preview || u.attackStyle || map[id] || tebak(id || '');
      if (anim !== 'attack' || u.bow || !P[style]) return upd(m, anim, t, el, st);
      upd(m, 'idle', t, el, st);
      var w = BP.BLUEPRINT_CATALOG.weapons[id] || {};
      pose(m, style, t, w.cycle || 1);
    };
  };
  return api;
})();
