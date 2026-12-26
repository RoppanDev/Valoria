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

        /**
         * Menyusun fungsi animasi legacy satu kali per jenis makhluk, sehingga semua musuh
         * sejenis berbagi daftar efek yang sama dan seluruhnya dibersihkan.
         */
        function compileLegacy(data, scene) {
          if (!data.legacy || !data.anim || !data.anim.trim()) return null;
          if (compiledById.has(data.id)) return compiledById.get(data.id);
          const names = [...data.anim.matchAll(/function\s+([\w$]+)\s*\(/g)].map(m => m[1]);
          const name = names.find(n => n.startsWith('update') && n !== 'updateEffects') || names[names.length - 1];
          const code = data.anim.replace(/(?:const|let|var)\s+effects\s*=\s*\[\s*\]\s*;?/, 'const effects = __fx;');
          const compiled = new Function('THREE', 'scene', '__fx', 'currentType',
            code + '\nreturn { run: ' + name + ', tick: typeof updateEffects === "function" ? updateEffects : null };')(THREE, scene, [], data.id);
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
          let last = null;
          return (clip, time, elapsed, state) => {
            const dt = last === null ? 0 : Math.min(0.05, Math.max(0, elapsed - last));
            last = elapsed;
            model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); model.scale.set(1, 1, 1);
            built.rest.forEach(([n, p, r, s]) => { n.position.copy(p); n.rotation.copy(r); n.scale.copy(s); });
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

        /** Memuat berkas makhluk yang terdaftar di manifest lalu menerapkannya. */
        async function init() {
          try {
            const res = await fetch('./content/manifest.json', { cache: 'no-store' });
            if (!res.ok) return;
            const ids = (await res.json()).creatures || [];
            for (const id of ids.filter(x => SLOTS[x])) {
              const file = await fetch('./content/creatures/' + id + '.creature.json', { cache: 'no-store' });
              if (file.ok) loaded[id] = await file.json();
            }
            waiting.forEach(w => apply(w.enemy, w.scene));
          } catch (error) {
            console.info('Makhluk proyek tidak dimuat:', error.message);
          }
        }
        window.addEventListener('load', () => setTimeout(init, 0));
        return { apply, loaded };
      })();

