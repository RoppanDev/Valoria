/* =======================================================================
         6. EnemyAI & Spawner (Dioptimalkan: Anti-Stacking & AI Sleep)
         ======================================================================= */
      class EnemyManager {
        constructor(scene, overlayEl) {
          this.scene = scene;
          this.overlayEl = overlayEl;
          this.enemies = [];
          this.obstacles = [];
          this.sleepDistance = 48;
          this.minSpawnSpacing = 4.5;
          this._spawnAllInitial();
        }

        /**
         * Memeriksa apakah kandidat titik spawn memiliki jarak aman dari monster lain.
         * @param {number} x - Koordinat X kandidat.
         * @param {number} z - Koordinat Z kandidat.
         * @param {number} minSpacing - Jarak minimal antar monster.
         * @returns {boolean}
         */
        _isSpawnPointClear(x, z, minSpacing) {
          for (let i = 0; i < this.enemies.length; i++) {
            const other = this.enemies[i];
            if (distXZ(x, z, other.homeX, other.homeZ) < minSpacing) {
              return false;
            }
          }
          return true;
        }

        /**
         * Mencari titik spawn yang valid, berada di luar desa, dan tidak menumpuk.
         * @param {Function} rand - Fungsi generator angka acak ter-seed.
         * @param {number} preferredAngle - Sudut referensi penyebaran monster.
         * @returns {{x: number, z: number}}
         */
        _findSpawnPoint(rand, preferredAngle) {
          const minR = CONFIG.world.monsterMinSpawnRadius;
          const maxR = CONFIG.world.monsterMaxSpawnRadius;
          const limit = CONFIG.world.playBoundary - 5;

          for (let attempt = 0; attempt < 60; attempt++) {
            const angle = preferredAngle + (rand() - 0.5) * 1.4;
            const radius = minR + rand() * (maxR - minR);
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;
            const edge = Math.max(Math.abs(x), Math.abs(z));
            if (edge < 61 || (edge >= 50 && edge <= 58)) continue;
            if (Math.abs(x) > limit || Math.abs(z) > limit) continue;
            if (!this._isSpawnPointClear(x, z, this.minSpawnSpacing)) continue;
            return { x, z };
          }

          // Fallback tersebar berdasarkan preferredAngle agar tidak menumpuk di satu titik
          const fallbackRadius = Math.max(66, Math.min(limit, minR + (maxR - minR) * 0.45));
          const fx = clamp(Math.cos(preferredAngle) * fallbackRadius, -limit, limit);
          const fz = clamp(Math.sin(preferredAngle) * fallbackRadius, -limit, limit);
          return { x: fx, z: fz };
        }

        _spawnAllInitial() {
          const rand = createSeededRandom(777);
          const types = ['slime', 'goblin', 'golem'];
          let idCounter = 1;
          types.forEach((type) => {
            const def = CONFIG.monsters[type];
            for (let i = 0; i < def.count; i++) {
              const angle = (i / def.count) * Math.PI * 2 + (type === 'goblin' ? 0.45 : type === 'golem' ? 1.1 : 0);
              const pt = this._findSpawnPoint(rand, angle);
              this.enemies.push(this._createEnemy(idCounter++, def, pt.x, pt.z, rand));
            }
          });
        }

        _createEnemy(id, def, x, z, rand) {
          const built = LowPolyFactory.createMonsterMesh(def.id);
          if (built.golemModel) built.golemModel.userData.scene = this.scene;
          const y = getTerrainHeight(x, z);
          built.root.position.set(x, y, z);
          this.scene.add(built.root);

          const hpWrap = document.createElement('div');
          hpWrap.className = 'enemy-hp-wrap';
          hpWrap.style.display = 'none';
          const label = document.createElement('div'); label.className = 'enemy-hp-label'; label.textContent = def.name;
          const bar = document.createElement('div'); bar.className = 'enemy-hp-bar';
          const fill = document.createElement('div'); fill.className = 'enemy-hp-fill'; fill.style.width = '100%';
          bar.appendChild(fill); hpWrap.appendChild(label); hpWrap.appendChild(bar);
          this.overlayEl.appendChild(hpWrap);

          return {
            id, def, mesh: built.root, body: built.body, flashMats: built.flashMats, golemModel: built.golemModel || null, goblinModel: built.goblinModel || null,
            golemAnimName: 'idle', golemAnimTime: 0, golemAttackTimer: 0, golemHitTimer: 0, deathAnimTimer: 0, golemAnimState: { attackImpactTriggered: false },
            goblinAnimName: 'idle', goblinAnimTime: 0, goblinAttackTimer: 0, goblinHitTimer: 0, goblinDeathTimer: 0, goblinAnimState: { attackImpactTriggered: false, hitEffectTriggered: false },
            hpWrap, hpFill: fill, hp: def.hp, maxHp: def.hp, alive: true, respawnTimer: 0, sleeping: false,
            x, y, z, homeX: x, homeZ: z, targetX: x, targetZ: z, idleWait: rand() * 2.5,
            attackCooldown: 0.4, telegraphTimer: 0, flashTimer: 0, stunTimer: 0, knockVx: 0, knockVz: 0, knockTimer: 0, phase: rand() * Math.PI * 2
          };
        }

        applyPlayerAttack(attack, onHitCallback, onKillCallback) {
          let hits = 0;
          for (let i = 0; i < this.enemies.length; i++) {
            const e = this.enemies[i];
            if (!e.alive) continue;
            const dx = e.x - attack.origin.x, dz = e.z - attack.origin.z;
            const dist = Math.hypot(dx, dz);
            if (dist > attack.range + e.def.radius) continue;
            const dot = (dx / (dist || 1)) * attack.dirX + (dz / (dist || 1)) * attack.dirZ;
            if (dot < (attack.cleave ? attack.cleaveArc : -0.1) && dist > 1.25) continue;
            if (!attack.cleave && hits > 0) continue;

            hits++;
            e.sleeping = false;
            const riposte = e.stunTimer > 0;
            const crit = riposte || (attack.critBonus > 0 && Math.random() < 0.10);
            let damage = Math.round(attack.damage * (riposte ? 2 : crit ? (1 + attack.critBonus) : 1));
            if (e.def.id === 'golem' && attack.golemArmorPierce) damage = Math.round(damage * (1 + attack.golemArmorPierce));
            e.hp = Math.max(0, e.hp - damage);
            if (riposte) {
              e.stunTimer = 0;
              e.knockTimer = 0;
              if (window.__valoriaGame) {
                window.__valoriaGame.hitStopTimer = 0.05;
                window.__valoriaGame.cameraShake = 0.12;
              }
            }
            e.flashTimer = 0.14;
            if (e.golemModel) {
              e.golemHitTimer = 0.4;
              spawnGolemHitEffect(this.scene, e.x, e.y, e.z);
            }
            if (e.goblinModel) {
              e.goblinHitTimer = 0.36;
              e.goblinAnimState.hitEffectTriggered = false;
            }
            e.flashMats.forEach((m) => { m.emissive.setHex(0xffffff); m.emissiveIntensity = 0.65; });
            e.knockVx = (dx / (dist || 1)) * 7.2;
            e.knockVz = (dz / (dist || 1)) * 7.2;
            e.knockTimer = CONFIG.ai.knockbackDuration;
            if (onHitCallback) onHitCallback(e, damage, attack.isBuffed, crit);

            if (e.hp <= 0) {
              e.alive = false;
              e.deathAnimTimer = e.golemModel ? 0.9 : 0;
              e.goblinDeathTimer = e.goblinModel ? 0.65 : 0;
              e.mesh.visible = Boolean(e.golemModel || e.goblinModel);
              e.hpWrap.style.display = 'none';
              e.respawnTimer = e.def.respawnTime;
              const goldReward = e.def.goldMin + Math.floor(Math.random() * (e.def.goldMax - e.def.goldMin + 1));
              SoundEngine.enemyDie();
              if (onKillCallback) onKillCallback(e, goldReward);
            }
          }
          if (hits > 0) SoundEngine.hit();
        }

        getAliveCount() {
          let c = 0;
          for (let i = 0; i < this.enemies.length; i++) if (this.enemies[i].alive) c++;
          return c;
        }

        getNearestAlive(px, pz) {
          let best = null, bestDist = Infinity;
          for (let i = 0; i < this.enemies.length; i++) {
            const e = this.enemies[i];
            if (!e.alive) continue;
            const d = distXZ(px, pz, e.x, e.z);
            if (d < bestDist) { bestDist = d; best = e; }
          }
          return best;
        }

        update(dt, player, elapsedTime, onPlayerHitCallback) {
          const px = player.position.x, pz = player.position.z;
          const playerInVillage = distXZ(px, pz, 0, 0) < CONFIG.ai.leashVillageRadius;
          const sleepDist = this.sleepDistance;
          const activeEnemies = [];

          for (let i = 0; i < this.enemies.length; i++) {
            const e = this.enemies[i];
            if (!e.alive) {
              if (e.golemModel && e.deathAnimTimer > 0) {
                e.deathAnimTimer = Math.max(0, e.deathAnimTimer - dt);
                updateGolemAnimation(e.golemModel, 'death', 0.9 - e.deathAnimTimer, elapsedTime + e.phase, e.golemAnimState);
                if (e.deathAnimTimer <= 0) e.mesh.visible = false;
              }
              if (e.goblinModel && e.goblinDeathTimer > 0) {
                e.goblinDeathTimer = Math.max(0, e.goblinDeathTimer - dt);
                updateGoblinAnimation(e.goblinModel, 'death', 0.65 - e.goblinDeathTimer, elapsedTime + e.phase, e.goblinAnimState, this.scene);
                if (e.goblinDeathTimer <= 0) e.mesh.visible = false;
              }
              e.respawnTimer -= dt;
              if (e.respawnTimer <= 0) {
                e.alive = true;
                e.sleeping = false;
                e.hp = e.maxHp;
                e.x = e.homeX;
                e.z = e.homeZ;
                e.y = getTerrainHeight(e.x, e.z);
                e.mesh.position.set(e.x, e.y, e.z);
                e.mesh.visible = true;
                if (e.golemModel) {
                  e.golemModel.rotation.set(0, 0, 0);
                  e.golemModel.position.set(0, 0, 0);
                  e.golemAnimName = 'idle';
                  e.golemAnimTime = 0;
                }
                if (e.goblinModel) {
                  e.goblinModel.rotation.set(0, 0, 0);
                  e.goblinModel.position.set(0, 0, 0);
                  e.goblinAnimName = 'idle';
                  e.goblinAnimTime = 0;
                  e.goblinAttackTimer = 0;
                  e.goblinHitTimer = 0;
                  e.goblinDeathTimer = 0;
                  e.goblinAnimState.attackImpactTriggered = false;
                  e.goblinAnimState.hitEffectTriggered = false;
                }
              }
              continue;
            }

            if (e.flashTimer > 0) {
              e.flashTimer -= dt;
              if (e.flashTimer <= 0) e.flashMats.forEach((m) => { m.emissive.setHex(0x000000); m.emissiveIntensity = 0; });
            }
            if (e.attackCooldown > 0) e.attackCooldown -= dt;

            // AI Sleep: lewati kalkulasi berat jika monster berada jauh dari pemain
            const dPlayer = distXZ(e.x, e.z, px, pz);
            if (dPlayer > sleepDist && e.knockTimer <= 0 && e.stunTimer <= 0 && e.telegraphTimer <= 0) {
              e.sleeping = true;
              continue;
            }
            e.sleeping = false;
            activeEnemies.push(e);

            if (e.knockTimer > 0) {
              e.knockTimer -= dt;
              e.x += e.knockVx * dt;
              e.z += e.knockVz * dt;
            } else if (e.stunTimer > 0) {
              e.stunTimer -= dt;
              e.body.rotation.z = Math.sin(elapsedTime * 26) * 0.16;
              e.body.position.y *= 0.85;
            } else {
              e.body.rotation.z = 0;
              const eFromVillage = distXZ(e.x, e.z, 0, 0);
              const shouldChase = !playerInVillage && player.hp > 0 && dPlayer < CONFIG.ai.chaseDistance && eFromVillage > CONFIG.ai.leashVillageRadius;

              if (shouldChase) {
                const dx = px - e.x, dz = pz - e.z, d = Math.hypot(dx, dz) || 1;
                e.mesh.rotation.y = Math.atan2(dx, dz);
                if (d > CONFIG.ai.attackDistance) {
                  e.x += (dx / d) * e.def.speed * dt;
                  e.z += (dz / d) * e.def.speed * dt;
                } else if (e.attackCooldown <= 0) {
                  if (e.telegraphTimer <= 0) {
                    e.telegraphTimer = 0.52;
                    if (e.golemModel) { e.golemAttackTimer = 1.35; e.golemAnimState.attackImpactTriggered = false; }
                    if (e.goblinModel) { e.goblinAttackTimer = 0.95; e.goblinAnimState.attackImpactTriggered = false; }
                  }
                  e.telegraphTimer -= dt;
                  e.body.position.z = 0.12 + Math.sin(elapsedTime * 34) * 0.025;
                  e.flashMats.forEach((m) => { m.emissive.setHex(0xff2418); m.emissiveIntensity = 0.85; });
                  if (e.telegraphTimer > 0) { e.mesh.position.y = e.y; continue; }
                  e.telegraphTimer = 0;
                  e.body.position.z = 0;
                  e.flashMats.forEach((m) => { m.emissive.setHex(0x000000); m.emissiveIntensity = 0; });
                  e.attackCooldown = e.def.attackCooldown;
                  const result = player.takeDamage(e.def.atk, e.x, e.z);
                  if (result.type === 'parry') {
                    e.stunTimer = CONFIG.player.parryStunDuration;
                    e.flashTimer = 0.25;
                    e.flashMats.forEach((m) => { m.emissive.setHex(0x4cf0ff); m.emissiveIntensity = 0.72; });
                    e.knockVx = -(dx / d) * 8.4;
                    e.knockVz = -(dz / d) * 8.4;
                    e.knockTimer = 0.22;
                  } else if (result.type === 'block') {
                    e.knockVx = -(dx / d) * 4.2;
                    e.knockVz = -(dz / d) * 4.2;
                    e.knockTimer = 0.14;
                  }
                  if (result.type !== 'ignored' && onPlayerHitCallback) onPlayerHitCallback(result, e);
                }
              } else {
                e.idleWait -= dt;
                const dTarget = distXZ(e.x, e.z, e.targetX, e.targetZ);
                if (e.idleWait <= 0 && dTarget < 0.7) {
                  const a = Math.random() * Math.PI * 2, r = Math.random() * CONFIG.ai.patrolRadius;
                  e.targetX = e.homeX + Math.cos(a) * r;
                  e.targetZ = e.homeZ + Math.sin(a) * r;
                  e.idleWait = 1.6 + Math.random() * 2.2;
                }
                if (dTarget >= 0.7) {
                  const dx = e.targetX - e.x, dz = e.targetZ - e.z;
                  e.mesh.rotation.y = Math.atan2(dx, dz);
                  e.x += (dx / dTarget) * (e.def.speed * 0.45) * dt;
                  e.z += (dz / dTarget) * (e.def.speed * 0.45) * dt;
                }
              }
            }

            if (distXZ(e.x, e.z, 0, 0) < CONFIG.ai.leashVillageRadius) {
              const ang = Math.atan2(e.z, e.x);
              e.x = Math.cos(ang) * CONFIG.ai.leashVillageRadius;
              e.z = Math.sin(ang) * CONFIG.ai.leashVillageRadius;
            }
            e.x = clamp(e.x, -CONFIG.world.playBoundary, CONFIG.world.playBoundary);
            e.z = clamp(e.z, -CONFIG.world.playBoundary, CONFIG.world.playBoundary);
            e.y = getTerrainHeight(e.x, e.z);
            this._resolveObstacles(e);
            e.y = getTerrainHeight(e.x, e.z);
            e.mesh.position.set(e.x, e.y, e.z);

            if (e.def.id === 'slime') {
              const hop = Math.abs(Math.sin(elapsedTime * 3.8 + e.phase));
              e.body.position.y = hop * 0.46;
              e.body.scale.set(1.06 - hop * 0.14, 0.88 + hop * 0.24, 1.06 - hop * 0.14);
            } else if (e.def.id === 'goblin') {
              e.body.position.y = Math.abs(Math.sin(elapsedTime * 7.2 + e.phase)) * 0.08;
            } else {
              e.body.position.y = Math.abs(Math.sin(elapsedTime * 2.8 + e.phase)) * 0.06;
            }

            if (e.golemModel) {
              e.golemAttackTimer = Math.max(0, e.golemAttackTimer - dt);
              e.golemHitTimer = Math.max(0, e.golemHitTimer - dt);
              let n = 'idle';
              const chase = dPlayer < CONFIG.ai.chaseDistance && distXZ(e.x, e.z, 0, 0) > CONFIG.ai.leashVillageRadius && !playerInVillage;
              const patrol = distXZ(e.x, e.z, e.targetX, e.targetZ) >= 0.7;
              if (e.golemHitTimer > 0) n = 'hit';
              else if (e.golemAttackTimer > 0) n = 'attack';
              else if (chase || patrol) n = 'walk';
              if (n !== e.golemAnimName) {
                e.golemAnimName = n;
                if (n !== 'attack') e.golemAnimTime = 0;
              }
              if (n === 'attack') e.golemAnimTime += dt;
              updateGolemAnimation(e.golemModel, n, e.golemAnimTime, elapsedTime + e.phase, e.golemAnimState);
            }
            if (e.goblinModel) {
              e.goblinAttackTimer = Math.max(0, e.goblinAttackTimer - dt);
              e.goblinHitTimer = Math.max(0, e.goblinHitTimer - dt);
              let gn = 'idle';
              const gchase = dPlayer < CONFIG.ai.chaseDistance && distXZ(e.x, e.z, 0, 0) > CONFIG.ai.leashVillageRadius && !playerInVillage;
              const gpatrol = distXZ(e.x, e.z, e.targetX, e.targetZ) >= 0.7;
              if (e.goblinHitTimer > 0) gn = 'hit';
              else if (e.goblinAttackTimer > 0) gn = 'attack';
              else if (gchase || gpatrol) gn = 'walk';
              if (gn !== e.goblinAnimName) {
                e.goblinAnimName = gn;
                e.goblinAnimTime = 0;
              }
              if (gn === 'attack' || gn === 'hit') e.goblinAnimTime += dt;
              updateGoblinAnimation(e.goblinModel, gn, e.goblinAnimTime, elapsedTime + e.phase, e.goblinAnimState, this.scene);
            }
          }

          this._separateEnemies(activeEnemies);
          for (let i = 0; i < activeEnemies.length; i++) {
            const e = activeEnemies[i];
            this._resolveObstacles(e);
            e.y = getTerrainHeight(e.x, e.z);
            e.mesh.position.set(e.x, e.y, e.z);
          }
        }

        _resolveObstacles(e) {
          const r = e.def.radius || 0.5;
          for (const obs of this.obstacles) {
            if (obs.minX !== undefined) {
              const cx = clamp(e.x, obs.minX, obs.maxX), cz = clamp(e.z, obs.minZ, obs.maxZ);
              let dx = e.x - cx, dz = e.z - cz, d = Math.hypot(dx, dz);
              if (d < r) {
                if (d < 0.0001) { dx = 1; dz = 0; d = 1; }
                e.x += dx / d * (r - d);
                e.z += dz / d * (r - d);
              }
            } else {
              const dx = e.x - obs.x, dz = e.z - obs.z, d = Math.hypot(dx, dz), min = r + obs.r;
              if (d < min && d > 0.0001) {
                e.x += dx / d * (min - d);
                e.z += dz / d * (min - d);
              }
            }
          }
        }

        _separateEnemies(list) {
          const targetList = list || this.enemies;
          for (let i = 0; i < targetList.length; i++) {
            const a = targetList[i];
            if (!a.alive) continue;
            for (let j = i + 1; j < targetList.length; j++) {
              const b = targetList[j];
              if (!b.alive) continue;
              let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = (a.def.radius + b.def.radius) * 0.82;
              if (d < min) {
                if (d < 0.001) { dx = 0.01; d = 0.01; }
                const push = (min - d) * 0.5 / d;
                a.x -= dx * push;
                a.z -= dz * push;
                b.x += dx * push;
                b.z += dz * push;
              }
            }
          }
        }

        updateOverlayBars(camera) {
          const w = window.innerWidth, h = window.innerHeight;
          const v = new THREE.Vector3();
          for (let i = 0; i < this.enemies.length; i++) {
            const e = this.enemies[i];
            if (!e.alive || e.sleeping) { e.hpWrap.style.display = 'none'; continue; }
            const dCam = distXZ(camera.position.x, camera.position.z, e.x, e.z);
            if (dCam > 34 || e.hp >= e.maxHp) { e.hpWrap.style.display = 'none'; continue; }
            v.set(e.x, e.y + (e.def.id === 'golem' ? 3.2 : e.def.id === 'goblin' ? 1.72 : 1.9), e.z);
            v.project(camera);
            if (v.z > 1 || v.z < -1) { e.hpWrap.style.display = 'none'; continue; }
            e.hpWrap.style.display = 'flex';
            e.hpWrap.style.left = `${(v.x * 0.5 + 0.5) * w}px`;
            e.hpWrap.style.top = `${(-v.y * 0.5 + 0.5) * h}px`;
            e.hpFill.style.width = `${clamp((e.hp / e.maxHp) * 100, 0, 100)}%`;
          }
        }
      }