/* Busur Valoria: bentuk, model 3D, dan animasi panah. Dipakai Studio Karakter dan game. */
window.ValoriaBow = (function () {
  var DEF = { id: 'bow_hunter', name: 'Busur Pemburu', length: 1.05, curve: 0.22, thick: 0.024, recurve: 0, wood: '#6b4226', grip: '#2f1d10', string: '#e5e7eb', arrow: '#c29b61', tip: '#d1d5db', fletch: '#f8fafc', arrowLen: 0.62 };
  var EXAMPLES = [
    DEF,
    Object.assign({}, DEF, { id: 'bow_elf', name: 'Busur Panjang Elf', length: 1.45, curve: 0.2, thick: 0.02, recurve: 0.09, wood: '#d9c9a0', grip: '#2f6b4f', string: '#a7f3d0', fletch: '#34d399', arrowLen: 0.76 }),
    Object.assign({}, DEF, { id: 'bow_horn', name: 'Busur Tanduk', length: 0.88, curve: 0.27, thick: 0.034, recurve: 0.16, wood: '#3b2a24', grip: '#8b1e1e', tip: '#f59e0b', fletch: '#dc2626', arrowLen: 0.56 })
  ];
  var bows = {};
  function setBows(list) {
    bows = {};
    (Array.isArray(list) && list.length ? list : EXAMPLES).forEach(function (b) {
      if (b && b.id) bows[b.id] = Object.assign({}, DEF, b);
    });
  }
  setBows();

  function register(BP) {
    var C = BP && BP.BLUEPRINT_CATALOG;
    if (!C || !C.weapons) return;
    Object.keys(bows).forEach(function (id) {
      C.weapons[id] = Object.assign({}, C.weapons.unarmed || {}, { id: id, label: bows[id].name, name: bows[id].name, cycle: 0.7, isBow: true });
    });
  }

  function makeMesh(s) {
    var g = new THREE.Group(); g.name = 'valoriaBow';
    var mat = function (c) { return new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: 0.75, metalness: 0.08 }); };
    var mesh = function (geo, m, parent, x, y, z, rx) {
      var o = new THREE.Mesh(geo, m); o.name = 'bowPart'; o.position.set(x, y, z); o.rotation.x = rx || 0; o.castShadow = true; parent.add(o); return o;
    };
    var h = s.length / 2, d = s.curve;
    var pts = [[-h, -d + s.recurve], [-h * 0.82, -d * 0.72], [-h * 0.45, -d * 0.2], [0, 0], [h * 0.45, -d * 0.2], [h * 0.82, -d * 0.72], [h, -d + s.recurve]]
      .map(function (p) { return new THREE.Vector3(0, p[0], p[1]); });
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, s.thick, 6, false), mat(s.wood), g, 0, 0, 0);
    mesh(new THREE.CylinderGeometry(s.thick * 1.35, s.thick * 1.35, 0.15, 8), mat(s.grip), g, 0, 0, 0);
    var endZ = -d + s.recurve;
    var sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -h, endZ, 0, 0.075, endZ, 0, h, endZ]), 3));
    var str = new THREE.Line(sg, new THREE.LineBasicMaterial({ color: new THREE.Color(s.string) }));
    str.name = 'bowString'; str.frustumCulled = false; g.add(str);
    var arrow = new THREE.Group(); arrow.name = 'bowArrow'; arrow.position.y = 0.075; g.add(arrow);
    var L = s.arrowLen;
    mesh(new THREE.CylinderGeometry(0.009, 0.009, L, 6), mat(s.arrow), arrow, 0.015, 0, endZ + L / 2, Math.PI / 2);
    mesh(new THREE.ConeGeometry(0.025, 0.085, 5), mat(s.tip), arrow, 0.015, 0, endZ + L + 0.035, Math.PI / 2);
    mesh(new THREE.BoxGeometry(0.052, 0.008, 0.11), mat(s.fletch), arrow, 0.015, 0, endZ + 0.07);
    mesh(new THREE.BoxGeometry(0.008, 0.052, 0.11), mat(s.fletch), arrow, 0.015, 0, endZ + 0.07);
    arrow.visible = false;
    g.userData = { str: str, arrow: arrow, endZ: endZ };
    return g;
  }

  var qModel = new THREE.Quaternion(), qParent = new THREE.Quaternion(), qTilt = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);

  function animate(model, anim, time) {
    var u = model.userData, bow = u.bow, p = u.parts;
    if (!bow) return;
    var shooting = anim === 'attack', draw = 0, arrowOn = false;
    if (shooting) {
      var D = 0.875, ph = (time % D) / D;
      var raise = Math.min(1, ph / 0.2);
      if (ph < 0.64) { draw = Math.sin(Math.max(0, ph - 0.12) / 0.52 * Math.PI / 2); arrowOn = true; }
      else if (ph < 0.72) draw = 1 - (ph - 0.64) / 0.08;
      /* tangan kanan memegang busur, tangan kiri menarik tali */
      if (p.torso) p.torso.rotation.set(0, 0.35 * raise, 0);
      if (p.head) p.head.rotation.set(0, -0.3 * raise, 0);
      if (p.armR) p.armR.rotation.set(-1.52 * raise, -0.3 * raise, 0);
      if (p.forearmR) p.forearmR.rotation.set(-0.05, 0, 0);
      var mix = function (a, b) { return (a + (b - a) * draw) * raise; };
      if (p.armL) p.armL.rotation.set(mix(-1.54, -1.29), mix(-0.09, -0.96), mix(-1.03, -0.6));
      if (p.forearmL) p.forearmL.rotation.set(mix(0, -0.41), 0, 0);
    }
    /* busur selalu tegak menghadap arah badan, apa pun sudut lengannya */
    model.updateMatrixWorld(true);
    model.getWorldQuaternion(qModel);
    bow.parent.getWorldQuaternion(qParent);
    bow.quaternion.copy(qParent.invert()).multiply(qModel);
    if (!shooting) bow.quaternion.multiply(qTilt.setFromAxisAngle(X, 0.45));
    var k = bow.userData, pos = k.str.geometry.attributes.position, z = k.endZ - 0.3 * draw;
    pos.setZ(1, z); pos.needsUpdate = true;
    k.arrow.visible = arrowOn;
    k.arrow.position.z = -0.3 * draw;
  }

  function install(BP, list) {
    if (list) setBows(list);
    register(BP);
    if (!BP || BP.__bow) return;
    BP.__bow = true;
    var build = BP.buildValoriaCharacter, upd = BP.updateCharacterAnimation, trail = BP.updateTrail;
    BP.buildValoriaCharacter = function (lo) {
      register(BP);
      var L = lo || {}, spec = bows[L.weapon];
      /* busur dipakai dua tangan, jadi perisai disimpan */
      var m = build(spec ? Object.assign({}, L, { shield: 'none' }) : lo);
      if (spec && m.userData.parts.forearmR) {
        var bow = makeMesh(spec);
        bow.position.set(0, -0.265, 0.015);
        m.userData.parts.forearmR.add(bow);
        m.userData.bow = bow;
        m.userData.weaponType = 'bow';
        animate(m, 'idle', 0);
      }
      return m;
    };
    BP.updateCharacterAnimation = function (m, anim, t, el, st) {
      upd(m, anim, t, el, st);
      animate(m, anim, t);
    };
    if (trail) BP.updateTrail = function (m, on) {
      var args = Array.prototype.slice.call(arguments);
      if (m && m.userData && m.userData.bow) args[1] = false;
      return trail.apply(BP, args);
    };
  }

  return { install: install, setBows: setBows, DEF: DEF, examples: EXAMPLES, get: function (id) { return bows[id]; } };
})();
