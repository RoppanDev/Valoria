      /* =======================================================================
         5. PlayerController — Gerak, Armor Modular, Lompat, Serang, Tangkis
         ======================================================================= */
      class PlayerController {
        constructor(scene, camera, obstacles) {
          this.scene = scene;
          this.camera = camera;
          this.obstacles = obstacles;

          this.rig = LowPolyFactory.createPlayerMesh();
          this.scene.add(this.rig.root);

          this.position = new THREE.Vector3(CONFIG.player.spawnPos.x, getTerrainHeight(CONFIG.player.spawnPos.x, CONFIG.player.spawnPos.z), CONFIG.player.spawnPos.z);
          this.facingYaw = Math.PI;
          this.velocityY = 0;
          this.isGrounded = true;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;

          this.camYaw = 0;
          this.camPitch = 0.36;
          this.camDistance = 8.4;
          this.camTargetDistance = 8.4;

          this.hp = CONFIG.player.initialHp;
          this.maxHp = CONFIG.player.initialHp;
          this.maxStamina = CONFIG.player.maxStamina;
          this.stamina = this.maxStamina;
          this.gold = CONFIG.player.initialGold;
          this.totalGoldEarned = CONFIG.player.initialGold;
          this.kills = 0;

          this.ownedWeapons = new Set(['wooden_sword']);
          this.weaponLevels = { wooden_sword: 0, iron_dagger: 0, knight_sword: 0, war_axe: 0 };
          this.equippedWeaponId = 'wooden_sword';
          this.armor = { helm: 'none', chest: 'none', legs: 'none', boots: 'none', cape: 'none' };
          this.studioParts = {};
          LowPolyFactory.applyModularArmor(this.rig, this.armor);
          this.shieldPurchases = 0;
          this.inv = { red_potion: 0, bread: 2, water: 2, whetstone: 0 };
          this.whetstoneTimer = 0;

          this.attackCooldownTimer = 0;
          this.swingAnimTimer = 0;
          this.swingDuration = 0.34;
          this.swingHitApplied = false;
          this.hurtInvulnTimer = 0;
          this.hurtFlashTimer = 0;
          this.walkCycle = 0;
          this.landingSquash = 0;
          this.blockBlend = 0;
          this.isBlocking = false;
          this.blockHoldTime = 0;
          this.guardBreakTimer = 0;
          this.parryPulseTimer = 0;
          this.blockImpactTimer = 0;
          this.isSprinting = false;
          this.sprintStaminaDepleted = false;
          this.sprintToggle = false;

          this._currentWeaponMesh = null;
          this.equipWeapon('wooden_sword', true);
          this._updateRigTransform();
        }

        get equippedWeapon() {
          return CONFIG.weapons.find((w) => w.id === this.equippedWeaponId) || CONFIG.weapons[0];
        }

        getDamageMultiplier() { return this.whetstoneTimer > 0 ? 1.2 : 1.0; }

        getEffectiveDamage() { return Math.round((this.equippedWeapon.damage + (this.weaponLevels[this.equippedWeaponId] || 0) * 4) * this.getDamageMultiplier()); }

        /** ID set lengkap yang sedang aktif, atau 'custom' jika slot-slotnya dicampur. */
        get equippedArmorId() {
          const set = CONFIG.armors.find((a) => CONFIG.armorSlots.every((sl) => a.parts[sl.id] === this.armor[sl.id]));
          return set ? set.id : 'custom';
        }

        /** Pakai set lengkap (semua slot sekaligus). */
        equipArmor(armorId) {
          const found = CONFIG.armors.find((a) => a.id === armorId);
          if (!found) return false;
          this.armor = { ...found.parts };
          LowPolyFactory.applyModularArmor(this.rig, this.armor);
          SoundEngine.equip();
          return true;
        }

        /** Ganti satu slot saja (helm / chest / legs / boots / cape). */
        equipArmorPiece(slot, style) {
          if (!CONFIG.armorSlots.some((s) => s.id === slot)) return false;
          if (!CONFIG.armorStyles.some((s) => s.id === style)) return false;
          this.armor[slot] = style;
          LowPolyFactory.applyArmorSlot(this.rig, slot, style);
          SoundEngine.equip();
          return true;
        }

        equipWeapon(weaponId, silent = false) {
          if (!this.ownedWeapons.has(weaponId)) return false;
          this.equippedWeaponId = weaponId;
          if (this._currentWeaponMesh) {
            LowPolyFactory.disposeWeaponInstance(this._currentWeaponMesh);
          }
          this._currentWeaponMesh = LowPolyFactory.createWeaponMesh(weaponId);
          this.rig.weaponMount.add(this._currentWeaponMesh);
          const weapon = this.equippedWeapon;
          if (this.rig.slashArc.material && this.rig.slashArc.material.uniforms) {
            this.rig.slashArc.material.uniforms.uColor.value.setHex(weapon.arcColor);
          }
          if (!silent) SoundEngine.equip();
          return true;
        }

        triggerJump() {
          this.jumpBufferTimer = CONFIG.player.jumpBufferTime;
          if (this.isGrounded || this.coyoteTimer > 0) this._executeJump();
        }

        _executeJump() {
          if (this.stamina < CONFIG.player.jumpStaminaCost) return;
          this.velocityY = CONFIG.player.jumpVelocity;
          this.isGrounded = false;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          this.stamina = Math.max(0, this.stamina - CONFIG.player.jumpStaminaCost);
          SoundEngine.jump();
        }

        triggerAttack() {
          if (this.hp <= 0 || this.attackCooldownTimer > 0 || this.guardBreakTimer > 0) return null;
          const weapon = this.equippedWeapon;
          this.isBlocking = false;
          this.blockHoldTime = 0;
          this.attackCooldownTimer = weapon.cooldown;
          this.swingDuration = clamp(weapon.cooldown * 0.72, 0.22, 0.42);
          this.swingAnimTimer = this.swingDuration;
          this.stamina = Math.max(0, this.stamina - (weapon.staminaCost || CONFIG.player.attackStaminaCost));
          this.swingHitApplied = false;
          SoundEngine.swing(weapon.id === 'iron_dagger' ? 1.35 : weapon.id === 'war_axe' ? 0.72 : 1.0);
          return { origin: this.position.clone(), dirX: Math.sin(this.facingYaw), dirZ: Math.cos(this.facingYaw), range: weapon.range, damage: this.getEffectiveDamage(), isBuffed: this.whetstoneTimer > 0, cleave: !!weapon.cleave, cleaveArc: weapon.cleaveArc || -0.1, critBonus: weapon.parryCritBonus || 0, golemArmorPierce: weapon.golemArmorPierce || 0 };
        }

        takeDamage(amount, attackerX, attackerZ) {
          if (this.hp <= 0 || this.hurtInvulnTimer > 0) return { type: 'ignored', amount: 0 };
          const rawIncoming = Math.max(1, Math.round(safeNumber(amount, 1)));
          const armorDefense = window.CharImport && window.CharImport.getDefense ? window.CharImport.getDefense(this) : 0;
          const armorReduction = Math.min(0.40, Math.max(0, armorDefense) * 0.004);
          const incoming = Math.max(1, Math.round(rawIncoming * (1 - armorReduction)));
          let isFrontal = true;
          if (typeof attackerX === 'number' && typeof attackerZ === 'number') {
            const toAx = attackerX - this.position.x, toAz = attackerZ - this.position.z;
            const len = Math.hypot(toAx, toAz);
            if (len > 0.001) {
              const dot = (toAx / len) * Math.sin(this.facingYaw) + (toAz / len) * Math.cos(this.facingYaw);
              isFrontal = dot >= CONFIG.player.blockArcDot;
            }
          }

          if (this.isBlocking && this.guardBreakTimer <= 0 && isFrontal) {
            if (this.blockHoldTime <= CONFIG.player.parryWindow) {
              this.stamina = Math.min(this.maxStamina, this.stamina + CONFIG.player.parryStaminaRefund);
              this.parryPulseTimer = 0.42;
              this.hurtInvulnTimer = 0.35;
              SoundEngine.parry();
              return { type: 'parry', amount: 0 };
            }
            const perisai = window.ValoriaEquipment && window.ValoriaEquipment.getShield(this.equippedShieldId);
            const reduction = Math.min(0.95, (perisai ? perisai.blockReduction / 100 : CONFIG.player.blockDamageReduction) + this.shieldPurchases * CONFIG.player.blockShieldBonusPerTier);
            const chip = Math.max(1, Math.round(incoming * (1 - reduction)));
            const staminaCost = clamp(Math.round(incoming * CONFIG.player.blockStaminaCostMult), CONFIG.player.blockStaminaMinCost, CONFIG.player.blockStaminaMaxCost);
            this.stamina = Math.max(0, this.stamina - staminaCost);
            this.hp = Math.max(0, this.hp - chip);
            this.blockImpactTimer = 0.22;
            if (this.stamina <= 0.1) {
              this.guardBreakTimer = CONFIG.player.guardBreakDuration;
              this.isBlocking = false;
              this.blockHoldTime = 0;
              this.hurtInvulnTimer = 0.35;
              SoundEngine.guardBreak();
              return { type: 'guard_break', amount: chip };
            }
            this.hurtInvulnTimer = 0.24;
            SoundEngine.block();
            return { type: 'block', amount: chip };
          }

          this.hp = Math.max(0, this.hp - incoming);
          this.hurtInvulnTimer = CONFIG.player.hurtInvulnDuration;
          this.hurtFlashTimer = 0.24;
          SoundEngine.hurt();
          return { type: 'hit', amount: incoming };
        }

        resetToVillageSpawn() {
          this.position.set(CONFIG.player.spawnPos.x, getTerrainHeight(CONFIG.player.spawnPos.x, CONFIG.player.spawnPos.z), CONFIG.player.spawnPos.z);
          this.facingYaw = Math.PI;
          this.velocityY = 0;
          this.isGrounded = true;
          this.hp = this.maxHp;
          this.stamina = this.maxStamina;
          this.hurtInvulnTimer = 0.8;
          this.attackCooldownTimer = 0;
          this.isBlocking = false;
          this.blockHoldTime = 0;
          this.guardBreakTimer = 0;
          this.blockBlend = 0;
          this.sprintToggle = false;
          this.isSprinting = false;
          this.sprintStaminaDepleted = false;
          this._updateRigTransform();
        }

