/* ===== Langit, siklus waktu, dan musim ===== */
(function () {
  'use strict';
  var MENIT_PER_HARI = 12;   // lama 1 hari game dalam menit nyata
  var HARI_PER_MUSIM = 2;    // lama 1 musim dalam hari game
  var KUNCI = 'valoria_langit_v1';

  // jam, zenit, tengah, cakrawala, warna cahaya, kuat cahaya, hemi, ambient, awan
  var WAKTU = [
    [0,    0x050b24, 0x0c1a40, 0x1d2c52, 0x8fb0ff, 0.34, 0.36, 0.17, 0x2a3558],
    [5,    0x101a44, 0x2b3566, 0x6b5a7e, 0x9fb0ee, 0.20, 0.38, 0.17, 0x4a4a70],
    [6.5,  0x3b5fa8, 0xe58fa0, 0xffc58a, 0xffb070, 0.70, 0.52, 0.20, 0xffc4ae],
    [9,    0x3a7fd0, 0x7fb8ea, 0xcfe8f8, 0xffecc6, 0.98, 0.66, 0.23, 0xf4f7fb],
    [12,   0x2f6fc8, 0x6fb0ea, 0xcbe2f5, 0xfff3dc, 1.06, 0.68, 0.24, 0xffffff],
    [16.5, 0x3a70bc, 0x8ab8e0, 0xe9dcc4, 0xffe0a8, 0.96, 0.64, 0.23, 0xfff2dd],
    [18,   0x39418c, 0xe0708a, 0xffab5e, 0xff8c4a, 0.66, 0.50, 0.21, 0xffa47c],
    [19.5, 0x17204f, 0x4b3f7c, 0x9a5f7c, 0x9f9ae0, 0.22, 0.40, 0.18, 0x6a5580],
    [21,   0x050b24, 0x0c1a40, 0x1d2c52, 0x8fb0ff, 0.34, 0.36, 0.17, 0x2a3558],
    [24,   0x050b24, 0x0c1a40, 0x1d2c52, 0x8fb0ff, 0.34, 0.36, 0.17, 0x2a3558]
  ];
  // tanah dan daun: pengali warna (r,g,b)
  var MUSIM = [
    { nama: 'Semi',   tanah: [1.00, 1.06, 0.98], daun: [1.05, 1.12, 0.95], kabut: 1.0,  hemi: 0x4b7a3a, partikel: [0xffb7cf, 5.0, 0.7, 1.0] },
    { nama: 'Panas',  tanah: [1.08, 1.02, 0.88], daun: [1.00, 1.00, 0.85], kabut: 0.8,  hemi: 0x6a6e32, partikel: [0xfff27a, 3.6, 0.0, 0.0] },
    { nama: 'Gugur',  tanah: [1.18, 0.94, 0.72], daun: [2.10, 0.85, 0.45], kabut: 1.15, hemi: 0x7a5530, partikel: [0xe8782a, 6.0, 1.1, 1.0] },
    { nama: 'Dingin', tanah: [1.55, 1.62, 1.95], daun: [1.45, 1.55, 1.90], kabut: 1.35, hemi: 0x9aa8bd, partikel: [0xffffff, 4.2, 1.3, 1.0] }
  ];

  var VS_LANGIT = 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
  var FS_LANGIT = [
    'uniform float uTime, uMalam, uSenja, uAwan, uAurora;',
    'uniform vec3 uSunDir, uZenith, uMid, uHorizon, uSun, uWarnaAwan;',
    'varying vec3 vDir;',
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }',
    'float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);',
    '  return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x), mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x), f.y); }',
    'void main(){',
    '  vec3 d = normalize(vDir), s = normalize(uSunDir);',
    '  float h = clamp(d.y, 0.0, 1.0);',
    '  vec3 c = mix(uHorizon, uMid, smoothstep(0.0, 0.30, h));',
    '  c = mix(c, uZenith, smoothstep(0.22, 0.90, h));',
    '  float m = max(dot(d, s), 0.0);',
    '  c += uSun * uSenja * pow(m, 5.0) * (1.0 - h) * 0.55;',
    '  c += uSun * (1.0 - uMalam) * pow(m, 60.0) * 0.35;',
    '  c = mix(c, vec3(1.0,0.97,0.86), smoothstep(0.9982, 0.9990, m) * step(-0.04, s.y));',
    '  float mb = dot(d, -s);',
    '  c += vec3(0.45,0.55,0.85) * pow(max(mb,0.0), 120.0) * 0.35 * uMalam;',
    '  float bulan = smoothstep(0.9989, 0.9993, mb) * uMalam;',
    '  c = mix(c, vec3(0.90,0.93,1.0) * (0.85 + 0.15*noise(d.xz*180.0)), bulan);',
    '  vec2 sp = d.xz / (abs(d.y) + 0.35) * 140.0;',
    '  float r = hash(floor(sp));',
    '  float bintang = step(0.985, r) * smoothstep(0.45, 0.05, length(fract(sp) - 0.5));',
    '  c += vec3(bintang) * uMalam * smoothstep(0.02, 0.2, d.y) * (0.65 + 0.35*sin(uTime*2.0 + r*90.0));',
    '  float pita = sin(d.x*7.0 + uTime*0.15 + noise(d.xz*3.0)*4.0);',
    '  c += vec3(0.15,0.85,0.55) * uAurora * uMalam * pow(max(pita,0.0), 3.0) * smoothstep(0.08,0.25,d.y) * (1.0 - smoothstep(0.35,0.7,d.y)) * 0.5;',
    '  if (uAwan > 0.5 && d.y > 0.02) {',
    '    vec2 p = d.xz / (d.y + 0.18) * 1.6 + vec2(uTime*0.012, uTime*0.004);',
    '    float n = noise(p)*0.57 + noise(p*2.3)*0.29 + noise(p*5.1)*0.14;',
    '    float a = smoothstep(0.50, 0.78, n) * smoothstep(0.02, 0.22, d.y);',
    '    vec3 awan = uWarnaAwan + uSun * pow(m, 6.0) * 0.25 * (1.0 - uMalam);',
    '    c = mix(c, awan, a * 0.85);',
    '  }',
    '  gl_FragColor = vec4(c, 1.0);',
    '}'
  ].join('\n');
  var VS_PARTIKEL = [
    'uniform float uTime, uUkuran, uJatuh; uniform vec3 uPusat; attribute float fase; varying float vKedip;',
    'void main(){',
    '  vec3 p = position;',
    '  p.x += sin(uTime*0.9 + fase)*0.8; p.z += cos(uTime*0.7 + fase*1.3)*0.8;',
    '  p.y = mod(p.y - uTime*uJatuh + sin(uTime*0.6 + fase)*0.4, 12.0);',
    '  p.xz = mod(p.xz - uPusat.xz + 20.0, 40.0) - 20.0 + uPusat.xz;',
    '  p.y += uPusat.y;',
    '  vKedip = 0.55 + 0.45*sin(uTime*2.5 + fase*7.0);',
    '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
    '  gl_PointSize = uUkuran * (16.0 / max(1.0, -mv.z));',
    '  gl_Position = projectionMatrix * mv;',
    '}'
  ].join('\n');
  var FS_PARTIKEL = [
    'uniform vec3 uWarna; uniform float uAlfa, uKunang; varying float vKedip;',
    'void main(){',
    '  float a = smoothstep(0.5, 0.15, length(gl_PointCoord - 0.5)) * uAlfa * mix(1.0, vKedip, uKunang);',
    '  if (a < 0.02) discard;',
    '  gl_FragColor = vec4(uWarna, a);',
    '}'
  ].join('\n');

  var simpan = {};
  try { simpan = JSON.parse(localStorage.getItem(KUNCI)) || {}; } catch (e) {}
  var st = {
    jam: typeof simpan.jam === 'number' ? simpan.jam : 9,
    hari: typeof simpan.hari === 'number' ? simpan.hari : 0,
    modeWaktu: simpan.modeWaktu || 'jalan',
    modeMusim: simpan.modeMusim || 'auto'
  };

  function mulai(game) {
    var w = game.world, scene = w.scene;
    var hp = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    var hemi, ambient;
    scene.children.forEach(function (o) { if (o.isHemisphereLight) hemi = o; if (o.isAmbientLight) ambient = o; });

    var a = new THREE.Color(), b = new THREE.Color();
    var u = {
      uTime: { value: 0 }, uMalam: { value: 0 }, uSenja: { value: 0 }, uAwan: { value: 1 }, uAurora: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uZenith: { value: new THREE.Color() }, uMid: { value: new THREE.Color() },
      uHorizon: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uWarnaAwan: { value: new THREE.Color() }
    };
    w.skyDome.material = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS_LANGIT, fragmentShader: FS_LANGIT, side: THREE.BackSide, depthWrite: false, fog: false });

    var jumlah = hp ? 160 : 350, pos = new Float32Array(jumlah * 3), fase = new Float32Array(jumlah);
    for (var i = 0; i < jumlah; i++) {
      pos[i * 3] = Math.random() * 40; pos[i * 3 + 1] = Math.random() * 12; pos[i * 3 + 2] = Math.random() * 40;
      fase[i] = Math.random() * 6.283;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('fase', new THREE.BufferAttribute(fase, 1));
    var up = { uTime: u.uTime, uUkuran: { value: 5 }, uJatuh: { value: 0.7 }, uPusat: { value: new THREE.Vector3() }, uWarna: { value: new THREE.Color() }, uAlfa: { value: 1 }, uKunang: { value: 0 } };
    var partikel = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: up, vertexShader: VS_PARTIKEL, fragmentShader: FS_PARTIKEL, transparent: true, depthWrite: false }));
    partikel.frustumCulled = false;
    scene.add(partikel);

    w.arahCahaya = new THREE.Vector3(36, 52, 28);

    /* Warna musim pada tanah dan daun. Warna asli disimpan agar bisa dikembalikan. */
    function warnai(musim) {
      function terapkan(mat, kali) {
        if (!mat || !mat.color) return;
        if (!mat.userData.warnaAsli) mat.userData.warnaAsli = mat.color.clone();
        var c = mat.userData.warnaAsli;
        mat.color.setRGB(c.r * kali[0], c.g * kali[1], c.b * kali[2]);
      }
      function daun(o) {
        if (!o.isMesh || Array.isArray(o.material) || !o.material.color) return;
        var c = o.material.userData.warnaAsli || o.material.color;
        var hijau = c.g > c.r * 1.1 && c.g > c.b * 1.1;
        if (hijau || (o.isInstancedMesh && o.material.map && o.material.alphaTest > 0)) terapkan(o.material, musim.daun);
      }
      w.chunks.forEach(function (ch) {
        var tanah = ch.group.children[0];
        if (tanah && tanah.isMesh && tanah.material.vertexColors) terapkan(tanah.material, musim.tanah);
        ch.group.traverse(function (o) { if (o !== tanah) daun(o); });
      });
      scene.traverse(function (o) { if (o.isInstancedMesh && o.userData.view) daun(o); });
    }

    var lama = performance.now(), musimAktif = -1, jedaWarna = 0, jedaSimpan = 0, info = null;
    function frame(now) {
      requestAnimationFrame(frame);
      var dt = Math.min(0.1, Math.max(0, (now - lama) / 1000)); lama = now;
      if (document.hidden) return;

      if (st.modeWaktu === 'jalan') {
        if (game.state === 'playing') {
          st.jam += dt * 24 / (MENIT_PER_HARI * 60);
          if (st.jam >= 24) { st.jam -= 24; st.hari++; }
        }
      } else st.jam = Number(st.modeWaktu);

      var idx = st.modeMusim === 'auto' ? Math.floor(st.hari / HARI_PER_MUSIM) % 4 : Number(st.modeMusim);
      var musim = MUSIM[idx] || MUSIM[0];

      var k = 0;
      while (k < WAKTU.length - 2 && st.jam >= WAKTU[k + 1][0]) k++;
      var x = WAKTU[k], y = WAKTU[k + 1], t = (st.jam - x[0]) / (y[0] - x[0]);
      function campur(tujuan, n) { tujuan.copy(a.setHex(x[n])).lerp(b.setHex(y[n]), t); }
      function angka(n) { return x[n] + (y[n] - x[n]) * t; }

      campur(u.uZenith.value, 1); campur(u.uMid.value, 2); campur(u.uHorizon.value, 3); campur(u.uSun.value, 4); campur(u.uWarnaAwan.value, 8);

      var sudut = (st.jam - 6) / 24 * Math.PI * 2, tinggi = Math.sin(sudut);
      u.uSunDir.value.set(Math.cos(sudut), tinggi, -0.35).normalize();
      u.uMalam.value = THREE.MathUtils.smoothstep(-tinggi, -0.08, 0.3);
      u.uSenja.value = Math.max(0, 1 - Math.abs(tinggi) / 0.35);
      u.uAurora.value = idx === 3 ? 1 : 0;
      u.uTime.value = (now / 1000) % 3600;
      var q = document.getElementById('setting-quality');
      u.uAwan.value = q && q.value === 'low' ? 0 : 1;

      // Siang memakai matahari, malam memakai bulan; kuatnya diredupkan saat pergantian.
      var s = tinggi >= 0 ? 1 : -1;
      w.arahCahaya.set(Math.cos(sudut) * s, Math.max(0.3, Math.abs(tinggi)), -0.35 * s).normalize().multiplyScalar(68);
      w.sunLight.color.copy(u.uSun.value);
      w.sunLight.intensity = angka(5) * (0.35 + 0.65 * Math.min(1, Math.abs(tinggi) * 5));
      if (hemi) { hemi.intensity = angka(6); hemi.color.copy(u.uMid.value).lerp(a.setHex(0xffffff), 0.45); hemi.groundColor.setHex(musim.hemi); }
      if (ambient) ambient.intensity = angka(7);
      if (w.rimLight) w.rimLight.intensity = 0.26 - 0.12 * u.uMalam.value;

      var fog = scene.fog;
      if (fog) {
        fog.color.copy(u.uHorizon.value);
        if (fog.kerapatanAsli === undefined) fog.kerapatanAsli = fog.density;
        fog.density = fog.kerapatanAsli * musim.kabut;
        w.renderer.setClearColor(fog.color, 1);
      }
      var awan = w.clouds.children[0];
      if (awan && awan.children[0]) awan.children[0].material.color.copy(u.uWarnaAwan.value);

      var p = musim.partikel, kunang = idx === 1;
      up.uWarna.value.setHex(p[0]); up.uUkuran.value = p[1] * w.renderer.getPixelRatio(); up.uJatuh.value = p[2];
      up.uKunang.value = kunang ? 1 : 0; up.uAlfa.value = kunang ? u.uMalam.value : p[3] * 0.9;
      partikel.visible = up.uAlfa.value > 0.02;
      up.uPusat.value.copy(game.player.position);

      // Dicek berkala karena map dari studio dimuat belakangan.
      jedaWarna -= dt;
      if (idx !== musimAktif || jedaWarna <= 0) { musimAktif = idx; jedaWarna = 3; warnai(musim); }

      jedaSimpan -= dt;
      if (jedaSimpan <= 0) {
        jedaSimpan = 5;
        try { localStorage.setItem(KUNCI, JSON.stringify(st)); } catch (e) {}
      }
      if (info) {
        var teks = String(Math.floor(st.jam)).padStart(2, '0') + ':' + String(Math.floor(st.jam % 1 * 60)).padStart(2, '0') + ' · Musim ' + musim.nama;
        if (info.textContent !== teks) info.textContent = teks;
      }
    }

    var panel = document.querySelector('section[data-panel="graphics"]');
    if (panel) {
      var pilih = function (label, kunci, opsi) {
        var baris = document.createElement('label'), teks = document.createElement('span'), sel = document.createElement('select');
        baris.className = 'setting-row';
        teks.textContent = label;
        sel.style.cssText = 'background:#1b2233;color:#fff;border:1px solid #6b7aa0;border-radius:6px;padding:6px 8px';
        opsi.forEach(function (o) { sel.add(new Option(o[1], o[0])); });
        sel.value = st[kunci];
        sel.addEventListener('change', function () {
          st[kunci] = sel.value;
          try { localStorage.setItem(KUNCI, JSON.stringify(st)); } catch (e) {}
        });
        baris.append(teks, sel);
        panel.appendChild(baris);
      };
      pilih('Waktu', 'modeWaktu', [['jalan', 'Berjalan'], ['6.5', 'Fajar'], ['12', 'Siang'], ['18', 'Senja'], ['0', 'Malam']]);
      pilih('Musim', 'modeMusim', [['auto', 'Otomatis'], ['0', 'Semi'], ['1', 'Panas'], ['2', 'Gugur'], ['3', 'Dingin']]);
      info = document.createElement('div');
      info.style.cssText = 'padding:6px 4px;opacity:.8';
      panel.appendChild(info);
    }
    requestAnimationFrame(frame);
  }

  (function tunggu() {
    var g = window.valoriaGame;
    if (g && g.world && g.world.skyDome && g.player) {
      try { mulai(g); } catch (e) { console.error('[Valoria Langit]', e); }
    } else setTimeout(tunggu, 200);
  })();
})();
