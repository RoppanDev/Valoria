        createBarkTextures(species, maxAniso) {
          const w = 256, h = 256;
          const cCol = document.createElement('canvas'); cCol.width = w; cCol.height = h;
          const ctx = cCol.getContext('2d');
          const cBump = document.createElement('canvas'); cBump.width = w; cBump.height = h;
          const btx = cBump.getContext('2d');
          const rand = createSeededRandom(species === 'oak' ? 301 : species === 'pine' ? 602 : 903);

          if (species === 'oak') {
            ctx.fillStyle = '#5c4632'; ctx.fillRect(0, 0, w, h);
            btx.fillStyle = '#808080'; btx.fillRect(0, 0, w, h);
            for (let i = 0; i < 68; i++) {
              const x0 = rand() * w, width = 4 + rand() * 10, dark = rand() > 0.42;
              const shade = dark ? Math.floor(42 + rand() * 26) : Math.floor(94 + rand() * 32);
              const gCol = dark ? `rgba(${shade}, ${Math.floor(shade * 0.78)}, ${Math.floor(shade * 0.56)}, 0.72)` : `rgba(${shade}, ${Math.floor(shade * 0.80)}, ${Math.floor(shade * 0.60)}, 0.55)`;
              const bVal = dark ? Math.floor(25 + rand() * 45) : Math.floor(165 + rand() * 70);
              for (const ox of [0, -w, w]) {
                ctx.strokeStyle = gCol; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0 + ox, -10);
                for (let y = 0; y <= h + 20; y += 32) ctx.lineTo(x0 + ox + Math.sin(y * 0.04 + i) * 7, y);
                ctx.stroke();
                btx.strokeStyle = `rgb(${bVal},${bVal},${bVal})`; btx.lineWidth = width * 0.85; btx.beginPath(); btx.moveTo(x0 + ox, -10);
                for (let y = 0; y <= h + 20; y += 32) btx.lineTo(x0 + ox + Math.sin(y * 0.04 + i) * 7, y);
                btx.stroke();
              }
            }
          } else if (species === 'pine') {
            ctx.fillStyle = '#5e3c29'; ctx.fillRect(0, 0, w, h);
            btx.fillStyle = '#505050'; btx.fillRect(0, 0, w, h);
            for (let i = 0; i < 150; i++) {
              const px = rand() * w, py = rand() * h, pw = 14 + rand() * 26, ph = 20 + rand() * 38;
              const r = Math.floor(86 + rand() * 44), g = Math.floor(54 + rand() * 28), b = Math.floor(38 + rand() * 18), bv = Math.floor(110 + rand() * 115);
              for (const ox of [0, -w, w]) {
                ctx.fillStyle = `rgb(${r},${g},${b})`; ctx.strokeStyle = 'rgba(28, 16, 10, 0.68)'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.ellipse(px + ox, py, pw * 0.5, ph * 0.5, (rand() - 0.5) * 0.14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                btx.fillStyle = `rgb(${bv},${bv},${bv})`; btx.strokeStyle = '#1d1d1d'; btx.lineWidth = 2;
                btx.beginPath(); btx.ellipse(px + ox, py, pw * 0.48, ph * 0.48, 0, 0, Math.PI * 2); btx.fill(); btx.stroke();
              }
            }
          } else {
            ctx.fillStyle = '#ddd7cb'; ctx.fillRect(0, 0, w, h);
            btx.fillStyle = '#c8c8c8'; btx.fillRect(0, 0, w, h);
            for (let i = 0; i < 110; i++) {
              const lx = rand() * w, ly = rand() * h, lw = 12 + rand() * 44, lh = 2 + rand() * 4.5, isDarkPatch = rand() > 0.85;
              for (const ox of [0, -w, w]) {
                ctx.fillStyle = isDarkPatch ? 'rgba(46, 40, 34, 0.85)' : 'rgba(62, 54, 46, 0.72)';
                ctx.beginPath(); ctx.ellipse(lx + ox, ly, lw * 0.5, isDarkPatch ? lh * 1.6 : lh * 0.5, 0, 0, Math.PI * 2); ctx.fill();
                btx.fillStyle = '#404040'; btx.fillRect(lx + ox - lw * 0.45, ly - lh * 0.5, lw * 0.9, lh);
              }
            }
          }

          const map = new THREE.CanvasTexture(cCol);
          map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.RepeatWrapping; map.encoding = THREE.sRGBEncoding; map.anisotropy = maxAniso;
          const bumpMap = new THREE.CanvasTexture(cBump);
          bumpMap.wrapS = THREE.RepeatWrapping; bumpMap.wrapT = THREE.RepeatWrapping; bumpMap.anisotropy = maxAniso;
          return { map, bumpMap };
        },

        _drawOakLeaf(ctx, x, y, angle, size, fillHex, veinHex) {
          ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(size, size); ctx.fillStyle = fillHex;
          ctx.beginPath(); ctx.moveTo(0, 18); ctx.bezierCurveTo(-11, 12, -16, 4, -10, -2); ctx.bezierCurveTo(-20, -6, -18, -17, -10, -19);
          ctx.bezierCurveTo(-17, -25, -13, -36, -6, -37); ctx.bezierCurveTo(-9, -46, -4, -54, 0, -56); ctx.bezierCurveTo(4, -54, 9, -46, 6, -37);
          ctx.bezierCurveTo(13, -36, 17, -25, 10, -19); ctx.bezierCurveTo(18, -17, 20, -6, 10, -2); ctx.bezierCurveTo(16, 4, 11, 12, 0, 18);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = veinHex; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(0, -48); ctx.stroke();
          ctx.restore();
        },

        _drawBirchLeaf(ctx, x, y, angle, size, fillHex, veinHex) {
          ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(size, size); ctx.fillStyle = fillHex;
          ctx.beginPath(); ctx.moveTo(0, 16); ctx.bezierCurveTo(-18, 6, -22, -16, -9, -32); ctx.quadraticCurveTo(-4, -40, 0, -48);
          ctx.quadraticCurveTo(4, -40, 9, -32); ctx.bezierCurveTo(22, -16, 18, 6, 0, 16); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = veinHex; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(0, -42); ctx.stroke();
          ctx.restore();
        },

        createLeafTexture(species, maxAniso) {
          const size = 512;
          const canvas = document.createElement('canvas'); canvas.width = size; canvas.height = size;
          const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, size, size);
          const rand = createSeededRandom(species === 'oak' ? 1111 : species === 'pine' ? 2222 : 3333);

          if (species === 'oak') {
            const twigPts = [[[256, 488], [250, 355], [244, 195], [254, 108]], [[252, 365], [166, 290], [108, 224]], [[252, 350], [344, 286], [404, 218]]];
            ctx.strokeStyle = '#3f2e1f'; ctx.lineCap = 'round';
            twigPts.forEach((pts, idx) => { ctx.lineWidth = idx === 0 ? 11 : 6.5; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); });
            const shades = [['#27521e', '#2d5c22', '#346926'], ['#3d7a29', '#48882e', '#529534'], ['#61a639', '#70b33e', '#7dc044']];
            const centers = [[256, 365], [186, 345], [326, 345], [134, 270], [378, 270], [210, 265], [302, 265], [256, 215], [156, 178], [356, 178], [256, 108]];
            for (let layer = 0; layer < 3; layer++) {
              for (let i = 0; i < 20; i++) {
                const c = centers[i % centers.length], lx = c[0] + (rand() - 0.5) * 92, ly = c[1] + (rand() - 0.5) * 78;
                const ang = Math.atan2(ly - 440, lx - 256) + Math.PI * 0.5 + (rand() - 0.5) * 1.1;
                this._drawOakLeaf(ctx, lx, ly, ang, 1.35 + rand() * 0.4, shades[layer][Math.floor(rand() * 3)], 'rgba(28, 52, 18, 0.48)');
              }
            }
          } else if (species === 'pine') {
            const drawNeedles = (x0, y0, x1, y1, lenMax, density, colArr) => {
              const dx = x1 - x0, dy = y1 - y0, angBase = Math.atan2(dy, dx);
              for (let i = 0; i < density; i++) {
                const t = i / Math.max(1, density - 1), bx = x0 + dx * t, by = y0 + dy * t, tipScale = 1 - t * 0.48;
                for (const side of [-1, 1]) {
                  const nAng = angBase + side * (0.58 + (rand() - 0.5) * 0.34), nLen = lenMax * tipScale * (0.72 + rand() * 0.48);
                  ctx.strokeStyle = colArr[Math.floor(rand() * colArr.length)]; ctx.lineWidth = 4.2 + rand() * 1.8; ctx.lineCap = 'round';
                  ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(nAng) * nLen, by + Math.sin(nAng) * nLen); ctx.stroke();
                }
              }
            };
            const shoots = [[256, 488, 256, 36], [256, 420, 92, 290], [256, 420, 420, 290], [256, 355, 74, 210], [256, 355, 438, 210], [256, 286, 102, 146], [256, 286, 410, 146], [256, 222, 134, 96], [256, 222, 378, 96]];
            shoots.forEach((s) => drawNeedles(s[0], s[1], s[2], s[3], 48, 20, ['#173620', '#1d4426', '#214d2b']));
            shoots.forEach((s) => drawNeedles(s[0], s[1], s[2], s[3], 40, 22, ['#285b30', '#316b36', '#3a783b']));
            shoots.forEach((s) => drawNeedles(s[0] + (s[2] - s[0]) * 0.35, s[1] + (s[3] - s[1]) * 0.35, s[2], s[3], 32, 14, ['#478a42', '#559c4a', '#63aa52']));
          } else {
            const twigs = [[[256, 490], [248, 330], [260, 180], [254, 92]], [[250, 360], [164, 260], [104, 170]], [[252, 345], [344, 250], [408, 168]]];
            ctx.strokeStyle = '#4a3d33'; ctx.lineCap = 'round';
            twigs.forEach((pts, idx) => { ctx.lineWidth = idx === 0 ? 7.5 : 4.2; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); });
            const pal = [['#3b7426', '#46822b'], ['#5b9b34', '#69ab3b'], ['#89ca4c', '#9cd458']];
            const spots = [[256, 360], [186, 315], [326, 315], [128, 226], [384, 226], [256, 184], [164, 150], [348, 150], [256, 90]];
            for (let layer = 0; layer < 3; layer++) {
              for (let i = 0; i < 22; i++) {
                const sp = spots[i % spots.length], lx = sp[0] + (rand() - 0.5) * 96, ly = sp[1] + (rand() - 0.5) * 86;
                const ang = Math.atan2(ly - 420, lx - 256) + Math.PI * 0.5 + (rand() - 0.5) * 1.25;
                this._drawBirchLeaf(ctx, lx, ly, ang, 1.05 + rand() * 0.35, pal[layer][Math.floor(rand() * 2)], 'rgba(42, 68, 22, 0.42)');
              }
            }
          }

          const tex = new THREE.CanvasTexture(canvas);
          tex.encoding = THREE.sRGBEncoding; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = maxAniso;
          return tex;
        },

        buildOakGeometries() {
          const rand = createSeededRandom(4100);
          const trunkParts = [], leafParts = [];
          trunkParts.push(this.buildBranchGeometry([new THREE.Vector3(0, -0.55, 0), new THREE.Vector3(0.03, 0.12, -0.02), new THREE.Vector3(0.08, 0.95, 0.04), new THREE.Vector3(0.04, 1.85, 0.08), new THREE.Vector3(-0.08, 2.75, 0.03), new THREE.Vector3(-0.02, 3.65, -0.05)], [0.64, 0.46, 0.35, 0.30, 0.24, 0.14], 8, { flareAmp: 0.28, flareLobes: 5, uTile: 2.0, vTile: 0.65, seed: 2.1 }));
          const crownCenters = [{ pos: new THREE.Vector3(0, 4.95, 0), r: 1.85, count: 9 }];
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2 + 0.25 + (rand() - 0.5) * 0.32, ca = Math.cos(a), sa = Math.sin(a), startY = 1.98 + (i % 2) * 0.44, len = 1.55 + rand() * 0.55;
            const tipX = ca * len, tipY = startY + 1.25 + rand() * 0.42, tipZ = sa * len;
            trunkParts.push(this.buildBranchGeometry([new THREE.Vector3(ca * 0.08, startY, sa * 0.08), new THREE.Vector3(ca * len * 0.58, startY + 0.65, sa * len * 0.58), new THREE.Vector3(tipX, tipY, tipZ)], [0.19, 0.125, 0.065], 6, { rootAoHeight: 0.01 }));
            crownCenters.push({ pos: new THREE.Vector3(tipX, tipY + 0.28, tipZ), r: 1.48, count: 8 });
          }
          const mainCenter = new THREE.Vector3(0, 4.15, 0), q = new THREE.Quaternion(), euler = new THREE.Euler(), upRef = new THREE.Vector3();
          crownCenters.forEach((cc, ci) => {
            for (let k = 0; k < cc.count; k++) {
              const phi = (k / cc.count) * Math.PI * 2 + ci * 0.9, elev = -0.15 + (k % 3) * 0.38, rad = cc.r * (0.28 + rand() * 0.34);
              const px = cc.pos.x + Math.cos(phi) * Math.cos(elev) * rad, py = cc.pos.y + Math.sin(elev) * rad * 0.65, pz = cc.pos.z + Math.sin(phi) * Math.cos(elev) * rad;
              upRef.set(px - mainCenter.x, py - mainCenter.y + 0.9, pz - mainCenter.z).normalize();
              euler.set(0.32 + (rand() - 0.5) * 0.85, Math.atan2(upRef.x, upRef.z) + (rand() - 0.5) * 1.1, (rand() - 0.5) * 0.95);
              q.setFromEuler(euler);
              const cardSize = (1.68 + rand() * 0.65) * (cc.r / 1.55);
              leafParts.push(this.buildLeafCard({ position: new THREE.Vector3(px, py, pz), quaternion: q.clone(), width: cardSize, height: cardSize, crownCenter: mainCenter, aoRadius: 2.65 }));
            }
          });
          return { trunk: this.mergeGeometries(trunkParts), leaves: this.mergeGeometries(leafParts) };
        },

        buildPineGeometries() {
          const rand = createSeededRandom(5200);
          const trunkParts = [], leafParts = [];
          trunkParts.push(this.buildBranchGeometry([new THREE.Vector3(0, -0.55, 0), new THREE.Vector3(0, 2.2, 0), new THREE.Vector3(0, 5.2, 0), new THREE.Vector3(0, 8.2, 0)], [0.46, 0.27, 0.16, 0.04], 7, { flareAmp: 0.22, flareLobes: 4 }));
          const tiers = [
            { y: 2.05, count: 7, len: 2.38, width: 1.72, pitch: 1.38 },
            { y: 3.15, count: 6, len: 2.05, width: 1.52, pitch: 1.32 },
            { y: 4.25, count: 6, len: 1.72, width: 1.32, pitch: 1.24 },
            { y: 5.35, count: 5, len: 1.35, width: 1.10, pitch: 1.12 },
            { y: 6.45, count: 4, len: 0.95, width: 0.85, pitch: 0.92 }
          ];
          const pineCenter = new THREE.Vector3(0, 4.9, 0), qYaw = new THREE.Quaternion(), qPitch = new THREE.Quaternion(), qFinal = new THREE.Quaternion();
          tiers.forEach((tier, ti) => {
            for (let k = 0; k < tier.count; k++) {
              const yaw = (k / tier.count) * Math.PI * 2 + ti * 0.68;
              qYaw.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
              qPitch.setFromAxisAngle(new THREE.Vector3(1, 0, 0), tier.pitch + (rand() - 0.5) * 0.14);
              qFinal.copy(qYaw).multiply(qPitch);
              leafParts.push(this.buildLeafCard({ position: new THREE.Vector3(Math.sin(yaw) * 0.08, tier.y, Math.cos(yaw) * 0.08), quaternion: qFinal.clone(), width: tier.width, height: tier.len, pivotY: 0.04, crownCenter: pineCenter, aoRadius: 2.9, skyBias: 0.62 }));
            }
          });
          return { trunk: this.mergeGeometries(trunkParts), leaves: this.mergeGeometries(leafParts) };
        },

        buildBirchGeometries() {
          const rand = createSeededRandom(6300);
          const trunkParts = [], leafParts = [];
          trunkParts.push(this.buildBranchGeometry([new THREE.Vector3(0, -0.55, 0), new THREE.Vector3(0.08, 1.8, 0.04), new THREE.Vector3(0.06, 3.8, -0.06), new THREE.Vector3(-0.14, 6.0, 0.04)], [0.34, 0.18, 0.12, 0.035], 7, { flareAmp: 0.2, flareLobes: 4, rootTint: 0x3b352c }));
          const crownCenters = [{ pos: new THREE.Vector3(-0.12, 5.95, 0.02), r: 1.25, count: 8 }, { pos: new THREE.Vector3(0.04, 4.95, -0.06), r: 1.38, count: 9 }];
          const mainCenter = new THREE.Vector3(0, 4.95, 0), q = new THREE.Quaternion(), euler = new THREE.Euler();
          crownCenters.forEach((cc, ci) => {
            for (let k = 0; k < cc.count; k++) {
              const phi = (k / cc.count) * Math.PI * 2 + ci * 1.1, elev = -0.22 + (k % 3) * 0.42, rad = cc.r * (0.24 + rand() * 0.42);
              const px = cc.pos.x + Math.cos(phi) * Math.cos(elev) * rad, py = cc.pos.y + Math.sin(elev) * rad * 0.85, pz = cc.pos.z + Math.sin(phi) * Math.cos(elev) * rad;
              euler.set(0.35 + (rand() - 0.5) * 0.9, phi + Math.PI * 0.5, (rand() - 0.5) * 0.9);
              q.setFromEuler(euler);
              leafParts.push(this.buildLeafCard({ position: new THREE.Vector3(px, py, pz), quaternion: q.clone(), width: 1.65, height: 1.75, crownCenter: mainCenter, aoRadius: 2.35 }));
            }
          });
          return { trunk: this.mergeGeometries(trunkParts), leaves: this.mergeGeometries(leafParts) };
        },

        createAllAssets(renderer) {
          const maxAniso = renderer && renderer.capabilities ? Math.min(4, renderer.capabilities.getMaxAnisotropy()) : 1;
          const textures = [], geoms = [], mats = [];

          const makeSpecies = (species, built, bumpScale) => {
            const barkTex = this.createBarkTextures(species, maxAniso);
            const leafTex = this.createLeafTexture(species, maxAniso);
            textures.push(barkTex.map, barkTex.bumpMap, leafTex);
            geoms.push(built.trunk, built.leaves);
            const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex.map, bumpMap: barkTex.bumpMap, bumpScale, roughness: 0.94, metalness: 0.02, vertexColors: true, side: THREE.FrontSide });
            const leafMat = new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.36, roughness: 0.84, metalness: 0.0, vertexColors: true, side: THREE.DoubleSide });
            const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex, alphaTest: 0.36, side: THREE.DoubleSide });
            const wa = species === 'pine' ? 0.0045 : 0.006, wf = species === 'pine' ? 0.015 : 0.05;
            applyWind(trunkMat, wa, 0); applyWind(leafMat, wa, wf); applyWind(depthMat, wa, wf);
            mats.push(trunkMat, leafMat, depthMat);
            return { trunkGeom: built.trunk, leafGeom: built.leaves, trunkMat, leafMat, depthMat };
          };

          const speciesMap = {
            oak: makeSpecies('oak', this.buildOakGeometries(), 0.09),
            pine: makeSpecies('pine', this.buildPineGeometries(), 0.08),
            birch: makeSpecies('birch', this.buildBirchGeometries(), 0.04)
          };

          return {
            species: speciesMap,
            dispose() {
              textures.forEach((t) => t.dispose());
              geoms.forEach((g) => g.dispose());
              mats.forEach((m) => m.dispose());
            }
          };
        }
      };

