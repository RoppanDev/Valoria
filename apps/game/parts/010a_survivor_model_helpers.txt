        /* =====================================================================
           KIT TUBUH — karakter "Survivor" (GLB) yang sudah dikecilkan & di-embed.
           Skeleton Mixamo (79 tulang) di-drive oleh pivot rig lama (bahu, siku, pinggul, lutut, kepala),
           sehingga seluruh animasi gameplay, perisai, senjata & armor tetap kompatibel.
           ===================================================================== */
        _kit() {
          if (this._kitData) return this._kitData;
          const D = window.__VB, M = D.meta;
          const dec = (s) => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; };
          const raw = dec(D.bin); let o = 0;
          const take = (n) => { const r = raw.slice(o, o + n); o += n; return r; };
          const V = M.V, S = M.sizes;
          const pos = new Float32Array(take(S.pos));
          const n8 = new Int8Array(take(S.nor));
          const uv16 = new Uint16Array(take(S.uv));
          const jt8 = new Uint8Array(take(S.jt));
          const wt8 = new Uint8Array(take(S.wt));
          const bi = new Uint16Array(take(S.bi)).subarray(0, M.nb);
          const li = new Uint16Array(take(S.li)).subarray(0, M.nl);
          const nor = new Float32Array(V * 3), uv = new Float32Array(V * 2), wt = new Float32Array(V * 4), ji = new Uint16Array(V * 4);
          for (let i = 0; i < V * 3; i++) nor[i] = n8[i] / 127;
          for (let i = 0; i < V * 2; i++) uv[i] = uv16[i] / 65535;
          for (let i = 0; i < V * 4; i++) { wt[i] = wt8[i] / 255; ji[i] = jt8[i]; }
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
          geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
          geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
          geo.setAttribute('skinIndex', new THREE.BufferAttribute(ji, 4));
          geo.setAttribute('skinWeight', new THREE.BufferAttribute(wt, 4));
          geo.setIndex(new THREE.BufferAttribute(bi, 1));

          const img = new Image();
          const tex = new THREE.Texture(img);
          tex.flipY = false; tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
          img.onload = () => { tex.needsUpdate = true; };
          img.src = 'data:image/jpeg;base64,' + D.tex;
          const skinMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0 });
          skinMat.skinning = true;

          const bones = M.bones, idx = {};
          bones.forEach((b, i) => { idx[b.n] = i; });
          const bw = (n) => new THREE.Vector3(...bones[idx[n]].x);

          // Bobot per-grup tulang untuk setiap vertex (dipakai membentuk "cangkang" pakaian/armor)
          const mkSet = (pred) => { const s = new Uint8Array(bones.length); bones.forEach((b, i) => { if (pred(b.n)) s[i] = 1; }); return s; };
          const gsum = (set) => { const out = new Float32Array(V); for (let v = 0; v < V; v++) { let a = 0; for (let k = 0; k < 4; k++) if (set[ji[v * 4 + k]]) a += wt[v * 4 + k]; out[v] = a; } return out; };
          const G = {
            torso: gsum(mkSet((n) => /^(Spine|Hips|Neck|LeftShoulder|RightShoulder)/.test(n))),
            armL: gsum(mkSet((n) => n === 'LeftArm')), armR: gsum(mkSet((n) => n === 'RightArm')),
            legs: gsum(mkSet((n) => /^(Hips|LeftUpLeg|RightUpLeg|LeftLeg|RightLeg)$/.test(n))),
            low: gsum(mkSet((n) => /^(LeftUpLeg|RightUpLeg|LeftLeg|RightLeg|LeftFoot|RightFoot|LeftToe|RightToe)/.test(n)))
          };
          const armAxis = (side) => { const a = bw(side + 'Arm'), e = bw(side + 'ForeArm'); return { o: a, d: e.clone().sub(a).normalize() }; };
          const AX = { L: armAxis('Left'), R: armAxis('Right') };
          const kit = { M, geo, tex, skinMat, idx, bones, bw, G, li, V, pos, nor, wt, ji, AX, _shells: new Map() };

          /** Cangkang pakaian dari mesh badan: pilih segitiga per grup bobot, potong bersih dengan bidang, gembungkan sepanjang normal. */
          kit.shell = (key, region, k) => {
            const ck = key + '|' + k;
            if (kit._shells.has(ck)) return kit._shells.get(ck);
            const P = [], N = [], W = [], J = [], remap = new Map(), edge = new Map();
            const vtx = (v) => {
              if (remap.has(v)) return remap.get(v);
              const id = P.length / 3; remap.set(v, id);
              P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); N.push(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]);
              for (let c = 0; c < 4; c++) { W.push(wt[v * 4 + c]); J.push(ji[v * 4 + c]); }
              return id;
            };
            const dist = (id, pl) => P[id * 3] * pl[0] + P[id * 3 + 1] * pl[1] + P[id * 3 + 2] * pl[2] - pl[3];
            const mid = (ia, ib, da, db, pi) => {
              const lo = Math.min(ia, ib), hi = Math.max(ia, ib), ek = pi + ':' + lo + ':' + hi;
              if (edge.has(ek)) return edge.get(ek);
              const dl = lo === ia ? da : db, dh = lo === ia ? db : da, t = dl / (dl - dh), id = P.length / 3;
              for (let c = 0; c < 3; c++) { P.push(P[lo * 3 + c] + (P[hi * 3 + c] - P[lo * 3 + c]) * t); N.push(N[lo * 3 + c] + (N[hi * 3 + c] - N[lo * 3 + c]) * t); }
              const src = t < 0.5 ? lo : hi;
              for (let c = 0; c < 4; c++) { W.push(W[src * 4 + c]); J.push(J[src * 4 + c]); }
              edge.set(ek, id); return id;
            };
            let tris = [];
            for (let t = 0; t < bi.length; t += 3) {
              const a = bi[t], b = bi[t + 1], c = bi[t + 2];
              if (region.test(a, b, c)) tris.push(vtx(a), vtx(b), vtx(c));
            }
            (region.planes || []).forEach((pl, pi) => {
              const out = [];
              for (let t = 0; t < tris.length; t += 3) {
                const ids = [tris[t], tris[t + 1], tris[t + 2]], d = ids.map((i) => dist(i, pl));
                const poly = [];
                for (let e = 0; e < 3; e++) {
                  const i0 = ids[e], i1 = ids[(e + 1) % 3], d0 = d[e], d1 = d[(e + 1) % 3];
                  if (d0 <= 0) poly.push(i0);
                  if ((d0 < 0 && d1 > 0) || (d0 > 0 && d1 < 0)) poly.push(mid(i0, i1, d0, d1, pi));
                }
                for (let q = 1; q + 1 < poly.length; q++) out.push(poly[0], poly[q], poly[q + 1]);
              }
              tris = out;
            });
            const n = P.length / 3, PP = new Float32Array(n * 3);
            for (let i = 0; i < n * 3; i++) PP[i] = P[i] + N[i] * k;
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.BufferAttribute(PP, 3));
            g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3));
            g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(J), 4));
            g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(W), 4));
            g.setIndex(tris);
            kit._shells.set(ck, g);
            return g;
          };
          const avg = (arr) => (a, b, c) => (arr[a] + arr[b] + arr[c]) / 3;
          // grup tanpa leher agar leher tetap terbuka
          G.trunk = gsum(mkSet((n) => /^(Spine|Hips|LeftShoulder|RightShoulder)/.test(n)));
          const Y0 = (y) => [0, -1, 0, -y], Y1 = (y) => [0, 1, 0, y];
          // Daerah pakaian: { test, planes[nx,ny,nz,d] (bagian dengan n·p <= d dipertahankan) }
          kit.R = {
            torso: (y0) => ({ test: (a, b, c) => avg(G.trunk)(a, b, c) > 0.45, planes: [Y0(y0), [0, 1, 0.55, 1.53]] }),
            sleeve: (side, len) => { const g = side === 'L' ? G.armL : G.armR, ax = AX[side]; return { test: (a, b, c) => avg(g)(a, b, c) > 0.35, planes: [[ax.d.x, ax.d.y, ax.d.z, ax.d.dot(ax.o) + len]] }; },
            legs: (y0, y1) => ({ test: (a, b, c) => avg(G.legs)(a, b, c) > 0.45, planes: [Y0(y0), Y1(y1)] }),
            low: (y0, y1) => ({ test: (a, b, c) => avg(G.low)(a, b, c) > 0.45, planes: [Y0(y0), Y1(y1)] })
          };

          // Profil penampang badan (y, setengah-lebar, z depan, z belakang) — dasar bentuk armor
          kit.prof = (y) => {
            const T = [[0.90, 0.205, 0.115, -0.150], [1.0, 0.19, 0.11, -0.135], [1.04, 0.172, 0.108, -0.126], [1.12, 0.160, 0.112, -0.119], [1.2, 0.158, 0.111, -0.125],
              [1.28, 0.170, 0.107, -0.145], [1.36, 0.180, 0.103, -0.168], [1.44, 0.190, 0.095, -0.176], [1.50, 0.205, 0.075, -0.170], [1.56, 0.19, 0.03, -0.15]];
            if (y <= T[0][0]) return { hw: T[0][1], zf: T[0][2], zb: T[0][3] };
            for (let i = 1; i < T.length; i++) if (y <= T[i][0]) {
              const t = (y - T[i - 1][0]) / (T[i][0] - T[i - 1][0]);
              return { hw: T[i - 1][1] + (T[i][1] - T[i - 1][1]) * t, zf: T[i - 1][2] + (T[i][2] - T[i - 1][2]) * t, zb: T[i - 1][3] + (T[i][3] - T[i - 1][3]) * t };
            }
            const L = T[T.length - 1]; return { hw: L[1], zf: L[2], zb: L[3] };
          };
          this._kitData = kit;
          return kit;
        },

        /** Loft elips mengikuti profil badan: ys = daftar tinggi, pad = tebal, flare = pelebaran per ring. */
        _loft(ys, pad, mat, opt = {}) {
          const kit = this._kit(), seg = opt.seg || 12, rows = ys.length;
          const P = [], I = [];
          for (let r = 0; r < rows; r++) {
            const y = ys[r], pr = kit.prof(opt.profY ? opt.profY(y) : y);
            const f = opt.flare ? opt.flare(y) : 0, e = (opt.padFn ? opt.padFn(y) : pad) + f;
            const hw = pr.hw + e, zc = (pr.zf + pr.zb) / 2, hd = (pr.zf - pr.zb) / 2 + e;
            for (let s = 0; s < seg; s++) { const a = (s / seg) * Math.PI * 2; P.push(Math.sin(a) * hw, y, zc + Math.cos(a) * hd); }
          }
          for (let r = 0; r < rows - 1; r++) for (let s = 0; s < seg; s++) {
            const a = r * seg + s, b = r * seg + (s + 1) % seg, c = (r + 1) * seg + s, d = (r + 1) * seg + (s + 1) % seg;
            I.push(a, c, b, b, c, d);
          }
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
          g.setIndex(I); g.computeVertexNormals();
          return this.makeMesh(g, mat);
        },

        /** Mesh cangkang berkulit (skinned) yang berbagi skeleton dengan badan. */
        _skinShell(rig, key, test, k, mat) {
          const kit = this._kit();
          const m = new THREE.SkinnedMesh(kit.shell(key, test, k), mat);
          m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
          m.bind(rig.skeleton, new THREE.Matrix4());
          return m;
        },

        _skMat(color, o = {}) {
          const k = 'sk' + color + '_' + (o.roughness ?? 0.86) + '_' + (o.metalness ?? 0.04);
          if (this._matCache.has(k)) return this._matCache.get(k);
          const m = new THREE.MeshStandardMaterial({ color, flatShading: false, roughness: o.roughness ?? 0.86, metalness: o.metalness ?? 0.04, side: THREE.FrontSide });
          m.skinning = true;
          this._matCache.set(k, m);
          return m;
        },

        _collar(mat) {
          const c = this.makeMesh(new THREE.CylinderGeometry(0.066, 0.094, 0.055, 10), mat);
          c.scale.z = 1.15; c.position.set(0, 1.525, -0.038); return c;
        },

        _dsMat(m) {
          this._dsCache = this._dsCache || new Map();
          if (!this._dsCache.has(m.uuid)) { const c = m.clone(); c.side = THREE.DoubleSide; this._dsCache.set(m.uuid, c); }
          return this._dsCache.get(m.uuid);
        },

        /** Panel kain menggantung (titik gantung di tengah-atas), melengkung mengikuti badan. dir: -1 = tepi ke belakang (panel depan), +1 = tepi ke depan (panel belakang). */
        _cloth(w, h, mat, o = {}) {
          const sx = 4, sy = 6, bot = o.bot ?? 1.1, bend = o.bend ?? 0.035, dir = o.dir ?? -1;
          const P = [], I = [];
          for (let r = 0; r <= sy; r++) { const t = r / sy, ww = w * (1 + (bot - 1) * t); for (let c = 0; c <= sx; c++) { const u = (c / sx) * 2 - 1; P.push(u * ww / 2, -h * t, dir * bend * u * u * (0.6 + 0.8 * t)); } }
          for (let r = 0; r < sy; r++) for (let c = 0; c < sx; c++) { const a = r * (sx + 1) + c, b = a + 1, d = a + sx + 1, e = d + 1; I.push(a, d, b, b, d, e); }
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
          return this.makeMesh(g, this._dsMat(mat));
        },

        /**
         * Karakter pemain: badan GLB "Survivor" (tinggi ~1.88m, menghadap +Z) + pivot articulated
         * (bahu, siku, pinggul, lutut, kepala) + slot modular (torso, headgear, cape, skirt).
         */
