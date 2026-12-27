    (function () {
      'use strict';

      /* =======================================================================
         UTILITAS MATEMATIKA & KEAMANAN NUMERIK (ANTI-NaN / INFINITY)
         ======================================================================= */

      function safeNumber(value, fallback = 0) {
        return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
      }

      function clamp(value, min, max) {
        const v = safeNumber(value, min);
        return Math.min(Math.max(v, min), max);
      }

      function createSeededRandom(seed) {
        let state = seed >>> 0;
        return function () {
          state = (1664525 * state + 1013904223) >>> 0;
          return state / 4294967296;
        };
      }

      function distXZ(ax, az, bx, bz) {
        const dx = ax - bx;
        const dz = az - bz;
        return Math.sqrt(dx * dx + dz * dz);
      }

      /* =======================================================================
         2. Konfigurasi Tunggal Data Balancing, Peta, Armor Modular & Warna Palet
         ======================================================================= */
      const MOBILE = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900);
      function mergeStatic(root, skip) {
        const groups = []; root.traverse((o) => { if (o.children.length > 1) groups.push(o); });
        groups.forEach((g) => {
          const by = new Map();
          g.children.forEach((m) => {
            if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || m.children.length || !m.visible || m.name || skip.has(m) || Array.isArray(m.material) || m.material.transparent || m.customDepthMaterial || Object.keys(m.userData).length || m.geometry.morphAttributes.position) return;
            const k = m.material.uuid + Object.keys(m.geometry.attributes).sort().join();
            if (!by.has(k)) by.set(k, []); by.get(k).push(m);
          });
          by.forEach((list) => {
            if (list.length < 2) return;
            const geos = list.map((m) => { m.updateMatrix(); const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); q.applyMatrix4(m.matrix); return q; });
            const out = new THREE.BufferGeometry();
            Object.keys(geos[0].attributes).forEach((n) => {
              const first = geos[0].attributes[n], arr = new Float32Array(geos.reduce((t, q) => t + q.attributes[n].count * first.itemSize, 0));
              let at = 0; geos.forEach((q) => { const a = q.attributes[n]; for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) arr[at++] = c === 0 ? a.getX(i) : c === 1 ? a.getY(i) : c === 2 ? a.getZ(i) : a.getW(i); });
              out.setAttribute(n, new THREE.BufferAttribute(arr, first.itemSize));
            });
            const merged = new THREE.Mesh(out, list[0].material); g.add(merged); list.forEach((m) => g.remove(m)); geos.forEach((q) => q.dispose());
          });
        });
      }
      // Sumber koordinat tunggal peta Valoria (meter). Utara = -z, timur = +x.
      const MAP_CONFIG = Object.freeze({
        world: { size: 256, halfSize: 128, chunksPerSide: 8, chunkSize: 32, farPlane: 110, playBoundary: 116 },
        // Batas main & bukit tepi berbentuk KOTAK: max(|x|, |z|)
        terrain: { rollingStart: 66, rollingFull: 88, hillStart: 108, hillHeight: 22 },
        features: { carveMoat: false }, // diubah ke true di patch air & jembatan

        walls: { apothem: 46, thickness: 1.8, height: 8, towerRadius: 3.2, towerHeight: 14,
                 gate: { x: 0, z: 46, width: 6, height: 6.2 } },
        moat: { inner: 50.5, outer: 58.5, depth: 1.6, waterY: -0.45, bank: 1.5 },
        bridge: { clearWidth: 6, parapet: 0.35, z0: 46.9, z1: 50.2, z2: 58.8, z3: 61.8, deckY: 0.5, arch: 0.2 },
        keep: { x: 0, z: -35, width: 14, depth: 9 },
        courtyard: { halfWidth: 15, north: -42, south: -17, gateWidth: 5.2, gateHeight: 6, towerRadius: 2.4 },
        fountain: { x: 0, z: 4, poolRadius: 4.2, pavingRadius: 10 },
        npc: { bram: { x: -17, z: -4 }, lyra: { x: 17, z: -4 }, kael: { x: 15, z: 13, name: 'Kael' } },
        farmZone: { minX: 6.4, maxX: 26.8, minZ: 18, maxZ: 31.6 }, // zona hias, lahan tetap bebas
        chapel: { x: -28, z: -22 },
        roads: {
          south: { halfWidth: 2.8, z0: 13, z1: 116 },
          north: { halfWidth: 2.8, z0: -17, z1: -5 },
          eastWest: { z: 4, halfWidth: 2.3, reach: 40 },
          ring: { apothem: 68, halfWidth: 1.5 }
        },
        forest: { startApothem: 63, outerCount: 900, innerCount: 60 },

        // ---- Kompatibilitas renderer lama. Dihapus di patch tembok/kastil. ----
        castle: {
          center: { x: 0, z: 0 },
          wall: { west: -48, east: 48, north: -48, south: 48, height: 8, thickness: 1.8 },
          tower: { height: 16, radius: 4.2, positions: [[-48,-48],[48,-48],[-48,48],[48,48]] },
          gate: { x: 0, z: 48, width: 8, height: 6 },
          keep: { x: 0, z: 0, height: 22 },
          moat: { inner: 50, outer: 57, depth: 1.6, bridgeWidth: 8 }
        },
        village: {
          safeRadius: 43, plaza: { x: 0, z: 27 },
          shops: { bram: { x: -23, z: 25 }, lyra: { x: 23, z: 25 } },
          playerSpawn: { x: 0, z: 30 },
          fields: [{ x: -29, z: 9, width: 12, depth: 15 }, { x: 29, z: 9, width: 12, depth: 15 }],
          houses: [
            { x:-24,z:20,rot:0.9,roof:'roofDark' }, { x:-13,z:32,rot:0.4,roof:'roofRed' },
            { x:-33,z:12,rot:1.33,roof:'roofOrange' }, { x:-33,z:-10,rot:1.2,roof:'roofRed' },
            { x:33,z:-10,rot:-1.2,roof:'roofRed' }, { x:33,z:12,rot:-1.33,roof:'roofOrange' }
          ]
        },
        monsterFields: [{id:'slime',x:-90,z:0,radius:18},{id:'goblin',x:80,z:-56,radius:20},{id:'golem',x:78,z:74,radius:18}]
      });

