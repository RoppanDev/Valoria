      /* =======================================================================
         3B. Pabrik Pohon Realistis Prosedural (Ek, Pinus, Birch) untuk Instancing
         ======================================================================= */
      const TreeFactory = {
        mergeGeometries(geoms) {
          const normalized = [];
          let totalVerts = 0;

          for (let i = 0; i < geoms.length; i++) {
            const src = geoms[i];
            if (!src || !src.attributes || !src.attributes.position) continue;
            const g = src.index ? src.toNonIndexed() : src.clone();
            if (!g.attributes.normal) g.computeVertexNormals();
            const count = g.attributes.position.count;
            if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
            if (!g.attributes.color) {
              const white = new Float32Array(count * 3);
              white.fill(1);
              g.setAttribute('color', new THREE.BufferAttribute(white, 3));
            }
            normalized.push(g);
            totalVerts += count;
          }

          const positions = new Float32Array(totalVerts * 3);
          const normals = new Float32Array(totalVerts * 3);
          const uvs = new Float32Array(totalVerts * 2);
          const colors = new Float32Array(totalVerts * 3);

          let offset3 = 0;
          let offset2 = 0;
          for (let i = 0; i < normalized.length; i++) {
            const g = normalized[i];
            positions.set(g.attributes.position.array, offset3);
            normals.set(g.attributes.normal.array, offset3);
            uvs.set(g.attributes.uv.array, offset2);
            colors.set(g.attributes.color.array, offset3);
            offset3 += g.attributes.position.count * 3;
            offset2 += g.attributes.position.count * 2;
            g.dispose();
          }

          const merged = new THREE.BufferGeometry();
          merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
          merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
          merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
          merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
          merged.computeBoundingSphere();
          return merged;
        },

        buildBranchGeometry(points, radii, radialSegs, opts = {}) {
          const rings = points.length;
          if (rings < 2) return new THREE.BufferGeometry();

          const uTile = opts.uTile ?? 1.5;
          const vTile = opts.vTile ?? 0.55;
          const flareAmp = opts.flareAmp ?? 0.0;
          const flareLobes = opts.flareLobes ?? 5;
          const rootAoHeight = opts.rootAoHeight ?? 0.55;
          const baseColor = new THREE.Color(opts.baseTint ?? 0xffffff);
          const rootColor = new THREE.Color(opts.rootTint ?? 0x625a4c);
          const tipColor = new THREE.Color(opts.tipTint ?? 0xd8d2c6);
          const seed = opts.seed ?? 1;

          const frames = [];
          const prevTan = new THREE.Vector3();
          const curTan = new THREE.Vector3();
          const q = new THREE.Quaternion();
          const tmpN = new THREE.Vector3();
          const tmpB = new THREE.Vector3();
          let cumLen = 0;

          for (let i = 0; i < rings; i++) {
            if (i === 0) {
              curTan.subVectors(points[1], points[0]).normalize();
              const ref = Math.abs(curTan.y) < 0.92 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
              tmpN.crossVectors(curTan, ref).normalize();
            } else {
              cumLen += points[i].distanceTo(points[i - 1]);
              if (i < rings - 1) {
                const a = new THREE.Vector3().subVectors(points[i], points[i - 1]).normalize();
                const b = new THREE.Vector3().subVectors(points[i + 1], points[i]).normalize();
                curTan.addVectors(a, b);
                if (curTan.lengthSq() < 0.0001) curTan.copy(a);
                curTan.normalize();
              } else {
                curTan.subVectors(points[i], points[i - 1]).normalize();
              }
              q.setFromUnitVectors(prevTan, curTan);
              tmpN.applyQuaternion(q);
              tmpN.addScaledVector(curTan, -tmpN.dot(curTan)).normalize();
            }
            tmpB.crossVectors(tmpN, curTan).normalize();
            prevTan.copy(curTan);
            frames.push({ p: points[i], n: tmpN.clone(), b: tmpB.clone(), r: radii[i], v: cumLen * vTile, t: i / (rings - 1) });
          }

          const ringVerts = [];
          const ringNorms = [];
          const ringUvs = [];
          const ringCols = [];
          const colTmp = new THREE.Color();

          for (let i = 0; i < rings; i++) {
            const f = frames[i];
            const vs = [];
            const ns = [];
            const us = [];
            const cs = [];
            const aoBase = clamp((f.p.y + 0.15) / Math.max(0.2, rootAoHeight), 0, 1);

            for (let s = 0; s <= radialSegs; s++) {
              const frac = s / radialSegs;
              const ang = frac * Math.PI * 2;
              const dir = new THREE.Vector3().addScaledVector(f.n, Math.cos(ang)).addScaledVector(f.b, Math.sin(ang));
              let rad = f.r;
              if (flareAmp > 0 && f.t < 0.35) {
                const flareWeight = Math.pow(1 - f.t / 0.35, 1.8);
                rad *= 1 + flareAmp * flareWeight * (0.55 + 0.45 * Math.sin(ang * flareLobes + seed));
              }
              rad *= 1 + Math.sin(ang * 3 + f.t * 9.0 + seed * 1.7) * 0.045;
              vs.push([f.p.x + dir.x * rad, f.p.y + dir.y * rad, f.p.z + dir.z * rad]);
              ns.push([dir.x, dir.y, dir.z]);
              us.push([frac * uTile, f.v]);
              colTmp.copy(baseColor).lerp(tipColor, f.t * 0.25).lerp(rootColor, (1 - aoBase) * 0.72);
              cs.push([colTmp.r, colTmp.g, colTmp.b]);
            }
            ringVerts.push(vs);
            ringNorms.push(ns);
            ringUvs.push(us);
            ringCols.push(cs);
          }

          const posArr = [];
          const normArr = [];
          const uvArr = [];
          const colArr = [];
          const pushV = (ri, si) => {
            posArr.push(ringVerts[ri][si][0], ringVerts[ri][si][1], ringVerts[ri][si][2]);
            normArr.push(ringNorms[ri][si][0], ringNorms[ri][si][1], ringNorms[ri][si][2]);
            uvArr.push(ringUvs[ri][si][0], ringUvs[ri][si][1]);
            colArr.push(ringCols[ri][si][0], ringCols[ri][si][1], ringCols[ri][si][2]);
          };

          for (let i = 0; i < rings - 1; i++) {
            for (let s = 0; s < radialSegs; s++) {
              pushV(i, s); pushV(i + 1, s); pushV(i, s + 1);
              pushV(i, s + 1); pushV(i + 1, s); pushV(i + 1, s + 1);
            }
          }

          const geom = new THREE.BufferGeometry();
          geom.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
          geom.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
          geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
          geom.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
          return geom;
        },

        buildLeafCard(opts) {
          const width = opts.width ?? 1.8;
          const height = opts.height ?? 1.9;
          const segX = opts.segX ?? 2;
          const segY = opts.segY ?? 2;
          const cup = opts.cup ?? 0.24;
          const droop = opts.droop ?? 0.28;
          const pivotY = opts.pivotY ?? 0.08;
          const crownCenter = opts.crownCenter || new THREE.Vector3(0, 3.8, 0);
          const aoMin = opts.aoMin ?? 0.50;
          const aoMax = opts.aoMax ?? 1.04;
          const aoRadius = opts.aoRadius ?? 2.0;
          const skyBias = opts.skyBias ?? 0.48;
          const baseShade = opts.baseShade ?? 1.0;

          const mat4 = new THREE.Matrix4().compose(opts.position || new THREE.Vector3(), opts.quaternion || new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
          const gridP = [];
          const gridUv = [];
          for (let iy = 0; iy <= segY; iy++) {
            const v = iy / segY;
            const rowP = [];
            const rowUv = [];
            for (let ix = 0; ix <= segX; ix++) {
              const u = ix / segX;
              const uCentered = (u - 0.5) * 2.0;
              rowP.push(new THREE.Vector3((u - 0.5) * width, (v - pivotY) * height, -(uCentered * uCentered) * cup - (v * v) * droop).applyMatrix4(mat4));
              rowUv.push([u, v]);
            }
            gridP.push(rowP);
            gridUv.push(rowUv);
          }

          const posArr = [];
          const normArr = [];
          const uvArr = [];
          const colArr = [];
          const tmpN = new THREE.Vector3();

          const pushV = (iy, ix) => {
            const p = gridP[iy][ix];
            posArr.push(p.x, p.y, p.z);
            uvArr.push(gridUv[iy][ix][0], gridUv[iy][ix][1]);
            tmpN.subVectors(p, crownCenter);
            const dist = tmpN.length();
            if (dist < 0.001) tmpN.set(0, 1, 0); else tmpN.divideScalar(dist);
            tmpN.y += skyBias;
            tmpN.normalize();
            normArr.push(tmpN.x, tmpN.y, tmpN.z);
            const radialAo = clamp(dist / Math.max(0.25, aoRadius), 0, 1);
            const verticalAo = clamp((p.y - (crownCenter.y - aoRadius * 0.9)) / (aoRadius * 1.85), 0, 1);
            const shade = clamp((aoMin + (aoMax - aoMin) * (radialAo * 0.56 + verticalAo * 0.44)) * baseShade, 0.36, 1.08);
            colArr.push(shade, Math.min(1.08, shade * 1.01), shade * 0.96);
          };

          for (let iy = 0; iy < segY; iy++) {
            for (let ix = 0; ix < segX; ix++) {
              pushV(iy, ix); pushV(iy, ix + 1); pushV(iy + 1, ix);
              pushV(iy, ix + 1); pushV(iy + 1, ix + 1); pushV(iy + 1, ix);
            }
          }

          const geom = new THREE.BufferGeometry();
          geom.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
          geom.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
          geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
          geom.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
          return geom;
        },

