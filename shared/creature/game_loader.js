      /* =======================================================================
         Loader makhluk proyek: membaca content/creatures/ untuk golem dan goblin.
         Berkas ini disisipkan ke game oleh tools/build.py.
         ======================================================================= */
      const ProjectCreatures = (() => {
        const SLOTS = { golem: 'golemModel', goblin: 'goblinModel', slime: 'slimeModel' };
        window.__valoriaGround = getTerrainHeight;
        const loaded = {};
        const waiting = [];
        const effectTickers = new Map();
        const compiledById = new Map();
        const origins = new Map();   // posisi dunia makhluk yang sedang dianimasikan, per jenis

        /** Menyesuaikan efek studio (dibuat di titik nol berlantai datar) dengan dunia game. */
        function adaptEffects(code) {
          return code
            .replace(/spawnAttackEffect\(model\.position\.x,\s*model\.position\.z \+ 1\.35\)/g,
              'spawnAttackEffect(__at.x + __at.fx * 1.35, __at.z + __at.fz * 1.35)')
            .replace(/ring\.position\.set\(x, 0\.05, z\)/g, 'ring.position.set(x, __ground(x, z) + 0.05, z)')
            .replace(/0\.16,(\s*)z \+/g, '__ground(x, z) + 0.16,$1z +')
            .replace(/\(Math\.random\(\) - 0\.5\) \* spread,/g, '__at.x + (Math.random() - 0.5) * spread,')
            .replace(/originY \+ \(Math\.random\(\)/g, '__at.y + originY + (Math.random()')
            .replace(/0\.35 \+ Math\.random\(\) \* 0\.25/g, '__at.z + 0.35 + Math.random() * 0.25')
            .replace(/if \(e\.mesh\.position\.y < 0\.08\) \{(\s*)e\.mesh\.position\.y = 0\.08;/g,
              'const floor = __ground(e.mesh.position.x, e.mesh.position.z) + 0.08;$1if (e.mesh.position.y < floor) {$1e.mesh.position.y = floor;');
        }

        /**
         * Menyusun fungsi animasi legacy satu kali per jenis makhluk, sehingga semua musuh
         * sejenis berbagi daftar efek yang sama dan seluruhnya dibersihkan.
         */
        function compileLegacy(data, scene) {
          if (!data.legacy || !data.anim || !data.anim.trim()) return null;
          if (compiledById.has(data.id)) return compiledById.get(data.id);
          const names = [...data.anim.matchAll(/function\s+([\w$]+)\s*\(/g)].map(m => m[1]);
          const name = names.find(n => n.startsWith('update') && n !== 'updateEffects') || names[names.length - 1];
          const code = adaptEffects(data.anim).replace(/(?:const|let|var)\s+effects\s*=\s*\[\s*\]\s*;?/, 'const effects = __fx;');
          const at = { x: 0, y: 0, z: 0, fx: 0, fz: 1 };
          origins.set(data.id, at);
          const compiled = new Function('THREE', 'scene', '__fx', 'currentType', '__at', '__ground',
            code + '\nreturn { run: ' + name + ', tick: typeof updateEffects === "function" ? updateEffects : null };')(THREE, scene, [], data.id, at, getTerrainHeight);
          compiledById.set(data.id, compiled.run);
          if (compiled.tick) effectTickers.set(data.id, compiled.tick);
          return compiled.run;
        }

        /** Menyusun fungsi animasi dari data studio untuk satu model. */
        function makeAnimator(data, built, scene) {
          const legacyFn = compileLegacy(data, scene);
          const clips = {};
          if (!data.legacy) {
            Object.entries(data.anims || {}).forEach(([clip, src]) => {
              clips[clip] = new Function('p', 'model', 'animTime', 'elapsed', 'state', 'ctx', 'const t = animTime;\n' + src);
            });
          }
          const model = built.model;
          const worldPos = new THREE.Vector3(), worldDir = new THREE.Vector3();
          let last = null;
          return (clip, time, elapsed, state) => {
            const dt = last === null ? 0 : Math.min(0.05, Math.max(0, elapsed - last));
            last = elapsed;
            model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); model.scale.set(1, 1, 1);
            built.rest.forEach(([n, p, r, s]) => { n.position.copy(p); n.rotation.copy(r); n.scale.copy(s); });
            const at = origins.get(data.id);
            if (at) {
              model.getWorldPosition(worldPos);
              model.getWorldDirection(worldDir);
              at.x = worldPos.x; at.y = worldPos.y; at.z = worldPos.z; at.fx = worldDir.x; at.fz = worldDir.z;
            }
            if (legacyFn) legacyFn(model, clip, time, elapsed, state);
            else if (clips[clip]) clips[clip](model.userData.parts, model, time, elapsed, state, {});
            built.updates.forEach(f => f(dt, elapsed));
          };
        }

        /** Mengganti model musuh bawaan dengan model proyek. Model bawaan dipertahankan bila gagal. */
        function apply(enemy, scene) {
          const data = loaded[enemy.def.id];
          const slot = SLOTS[enemy.def.id];
          if (!data || !slot) return;
          try {
            const errors = [];
            const built = buildCreature(data, errors);
            if (errors.length) throw new Error(errors.join('; '));
            built.holder.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
            built.model.userData.scene = scene;
            const animate = makeAnimator(data, built, scene);
            animate('idle', 0, 0, {});
            built.model.userData.projectAnimate = animate;

            const flash = [];
            built.model.traverse(n => {
              if (!flash.length && n.isMesh && n.material && n.material.emissive) flash.push(n.material);
            });
            /* Pembungkus menjaga skala studio dari efek lompat bawaan pada enemy.body. */
            const wrapper = new THREE.Group();
            wrapper.add(built.holder);
            enemy.mesh.remove(enemy.body);
            enemy.mesh.add(wrapper);
            enemy.body = wrapper;
            enemy.flashMats = flash;
            enemy[slot] = built.model;
          } catch (error) {
            console.warn('Makhluk proyek "' + enemy.def.id + '" gagal dipakai:', error.message);
          }
        }

        /** Menjalankan animasi proyek; mengembalikan false bila model memakai animasi bawaan. */
        function animate(model, clip, time, elapsed, state) {
          const fn = model.userData.projectAnimate;
          if (!fn) return false;
          try { fn(clip, time, elapsed, state); }
          catch (error) {
            console.warn('Animasi makhluk proyek gagal:', error.message);
            model.userData.projectAnimate = () => {};
          }
          return true;
        }

        const originalGolem = updateGolemAnimation;
        updateGolemAnimation = function (model, clip, time, elapsed, state) {
          if (!animate(model, clip, time, elapsed, state)) originalGolem.apply(this, arguments);
        };
        const originalGoblin = updateGoblinAnimation;
        updateGoblinAnimation = function (model, clip, time, elapsed, state) {
          if (!animate(model, clip, time, elapsed, state)) originalGoblin.apply(this, arguments);
        };

        const originalCreate = EnemyManager.prototype._createEnemy;
        EnemyManager.prototype._createEnemy = function () {
          const enemy = originalCreate.apply(this, arguments);
          waiting.push({ enemy, scene: this.scene });
          return enemy;
        };

        /* Slime tidak memiliki animasi model di game bawaan, sehingga digerakkan di sini. */
        const originalUpdate = EnemyManager.prototype.update;
        EnemyManager.prototype.update = function (dt, player, elapsedTime) {
          const result = originalUpdate.apply(this, arguments);
          for (const e of this.enemies) {
            if (!e.slimeModel || !e.alive) continue;
            e.body.position.set(0, 0, 0);
            e.body.scale.set(1, 1, 1);
            const moving = Math.hypot(e.x - e.targetX, e.z - e.targetZ) >= 0.7;
            const clip = e.flashTimer > 0 ? 'hit' : e.telegraphTimer > 0 ? 'attack' : moving ? 'walk' : 'idle';
            if (clip !== e.slimeClip) { e.slimeClip = clip; e.slimeTime = 0; e.slimeState = {}; }
            e.slimeTime += dt;
            animate(e.slimeModel, clip, e.slimeTime, elapsedTime + e.phase, e.slimeState);
          }
          return result;
        };

        let lastTick = performance.now();
        (function tickEffects(now) {
          const dt = Math.min(0.05, Math.max(0, ((now || lastTick) - lastTick) / 1000));
          lastTick = now || lastTick;
          effectTickers.forEach(tick => tick(dt));
          requestAnimationFrame(tickEffects);
        })();

        /* -------------------- Hewan proyek (kuda, domba, ayam, dll.) -------------------- */
        const animals = [];
        const WILD_PER_TYPE = 3;
        const isAnimal = id => loaded[id] && !SLOTS[id];
        const animalIds = () => Object.keys(loaded).filter(isAnimal);
        const pick = (min, max) => min + Math.random() * (max - min);

        /** Memunculkan satu hewan pada posisi tertentu. */
        function createAnimal(id, x, z) {
          const game = window.valoriaGame;
          const errors = [];
          const built = buildCreature(loaded[id], errors);
          if (errors.length) throw new Error(errors.join('; '));
          built.holder.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
          const root = new THREE.Group();
          root.add(built.holder);
          root.position.set(x, getTerrainHeight(x, z), z);
          root.rotation.y = pick(0, Math.PI * 2);
          game.world.scene.add(root);
          const animal = {
            id, root, built, x, z, homeX: x, homeZ: z, tx: x, tz: z, def: { radius: 0.7 },
            mode: 'idle', wait: pick(1, 4), time: 0, clock: pick(0, 10), state: {},
            animate: makeAnimator(loaded[id], built, game.world.scene)
          };
          animals.push(animal);
          return animal;
        }

        /** Menggerakkan hewan: diam, merumput, atau berjalan di sekitar titik asal. */
        function stepAnimal(a, dt) {
          const game = window.valoriaGame;
          let mode = a.mode;
          if (mode === 'walk') {
            const dx = a.tx - a.x, dz = a.tz - a.z, dist = Math.hypot(dx, dz);
            a.wait -= dt;
            if (dist < 0.4 || a.wait <= 0) {
              mode = Math.random() < 0.5 ? 'eat' : 'idle';
              a.wait = pick(2, 6);
            } else {
              a.x += dx / dist * 1.3 * dt;
              a.z += dz / dist * 1.3 * dt;
              if (game.enemyMgr) game.enemyMgr._resolveObstacles(a);
              a.root.rotation.y = Math.atan2(dx, dz);
            }
          } else {
            a.wait -= dt;
            if (a.wait <= 0) {
              mode = 'walk';
              a.tx = a.homeX + pick(-6, 6);
              a.tz = a.homeZ + pick(-6, 6);
              a.wait = 8;
            }
          }
          if (mode !== a.mode) { a.mode = mode; a.time = 0; a.state = {}; }
          a.time += dt;
          a.clock += dt;
          a.root.position.set(a.x, getTerrainHeight(a.x, a.z), a.z);
          try { a.animate(a.mode, a.time, a.clock, a.state); }
          catch (error) {
            console.warn('Animasi hewan "' + a.id + '" gagal:', error.message);
            a.animate = () => {};
          }
        }

        /** Memanggil hewan di depan pemain. Dipakai oleh panel dan konsol. */
        function summon(id, count) {
          const game = window.valoriaGame;
          if (!isAnimal(id)) {
            console.warn('Hewan "' + id + '" tidak ada. Tersedia:', animalIds());
            return 0;
          }
          const p = game.player.position, yaw = game.player.facingYaw || 0;
          const total = Math.max(1, Math.min(10, Number(count) || 1));
          let made = 0;
          for (let i = 0; i < total; i++) {
            const side = (i - (total - 1) / 2) * 1.8;
            try {
              createAnimal(id, p.x + Math.sin(yaw) * 3.5 + Math.cos(yaw) * side,
                p.z + Math.cos(yaw) * 3.5 - Math.sin(yaw) * side);
              made++;
            } catch (error) { console.warn('Gagal memanggil "' + id + '":', error.message); break; }
          }
          return made;
        }

        function clearAnimals() {
          animals.splice(0).forEach(a => a.root.parent && a.root.parent.remove(a.root));
        }

        /** Menempatkan hewan liar di luar kota saat permainan dimulai. */
        function spawnWild() {
          animalIds().filter(id => loaded[id].cat !== 'monster').forEach((id, k) => {
            for (let i = 0; i < WILD_PER_TYPE; i++) {
              const angle = k * 2.1 + i * 0.35 + 0.8;
              const radius = 68 + i * 4;
              try { createAnimal(id, Math.cos(angle) * radius, Math.sin(angle) * radius); }
              catch (error) { console.warn('Hewan "' + id + '" gagal dibuat:', error.message); break; }
            }
          });
        }

        /** Panel kecil untuk memanggil hewan. */
        function buildPanel() {
          const panel = document.createElement('div');
          panel.id = 'animal-panel';
          panel.style.cssText = 'display:flex;flex-direction:column;gap:6px;align-items:flex-start;font:12px system-ui,sans-serif';
          const list = document.createElement('div');
          list.style.cssText = 'display:none;flex-direction:column;gap:6px';
          const button = (label, parent, action) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = label;
            b.style.cssText = 'background:#1f2937;color:#fde68a;border:1px solid #92702a;border-radius:8px;padding:6px 12px;cursor:pointer';
            ['pointerdown', 'mousedown', 'mouseup', 'touchstart'].forEach(ev => b.addEventListener(ev, e => e.stopPropagation()));
            b.addEventListener('click', e => { e.stopPropagation(); action(); b.blur(); });
            parent.appendChild(b);
            return b;
          };
          button('Hewan', panel, () => { list.style.display = list.style.display === 'none' ? 'flex' : 'none'; });
          animalIds().forEach(id => button('Panggil ' + (loaded[id].name || id), list, () => summon(id, 1)));
          button('Hapus semua hewan', list, clearAnimals);
          panel.appendChild(list);
          const host = document.getElementById('settings-map-animal-controls');
          if (!host) { console.warn('Kontrol Hewan tidak dapat dipasang: panel Settings Map & Hewan tidak ditemukan.'); return; }
          host.appendChild(panel);
        }

        function startAnimals() {
          if (!animalIds().length || !window.valoriaGame) return;
          spawnWild();
          buildPanel();
          window.valoria = { spawn: summon, despawn: clearAnimals, list: animalIds };
          let last = performance.now();
          (function loop(now) {
            const t = now || last;
            const dt = Math.min(0.05, Math.max(0, (t - last) / 1000));
            last = t;
            if (window.valoriaGame.state === 'playing') {
              const p = window.valoriaGame.player.position;
              animals.forEach(a => {
                a.root.visible = Math.hypot(a.x - p.x, a.z - p.z) < 90;
                if (a.root.visible) stepAnimal(a, dt);
              });
            }
            requestAnimationFrame(loop);
          })();
        }

        /** Memuat berkas makhluk yang terdaftar di manifest lalu menerapkannya. */
        async function init() {
          try {
            const res = await fetch('./content/manifest.json', { cache: 'no-store' });
            if (!res.ok) return;
            const ids = (await res.json()).creatures || [];
            for (const id of ids.filter(x => /^[a-z0-9_-]{1,40}$/.test(x))) {
              const file = await fetch('./content/creatures/' + id + '.creature.json', { cache: 'no-store' });
              if (file.ok) loaded[id] = await file.json();
            }
            waiting.forEach(w => apply(w.enemy, w.scene));
            startAnimals();
          } catch (error) {
            console.info('Makhluk proyek tidak dimuat:', error.message);
          }
        }
        window.addEventListener('load', () => setTimeout(init, 0));
        return { apply, loaded };
      })();

