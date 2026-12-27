        update(dt, input, elapsedTime) {
          this.attackCooldownTimer = Math.max(0, this.attackCooldownTimer - dt);
          this.swingAnimTimer = Math.max(0, this.swingAnimTimer - dt);
          this.hurtInvulnTimer = Math.max(0, this.hurtInvulnTimer - dt);
          this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dt);
          this.whetstoneTimer = Math.max(0, this.whetstoneTimer - dt);
          this.landingSquash = Math.max(0, this.landingSquash - dt * 5.2);
          this.guardBreakTimer = Math.max(0, this.guardBreakTimer - dt);
          this.parryPulseTimer = Math.max(0, this.parryPulseTimer - dt);
          this.blockImpactTimer = Math.max(0, this.blockImpactTimer - dt);

          const canBlock = this.hp > 0 && this.guardBreakTimer <= 0 && this.swingAnimTimer <= 0 && this.stamina >= 4;
          if (input.block && canBlock) {
            if (!this.isBlocking) this.blockHoldTime = 0;
            this.isBlocking = true;
            this.blockHoldTime += dt;
            if (this.sprintToggle) this.sprintToggle = false;
          } else {
            this.isBlocking = false;
            this.blockHoldTime = 0;
          }
          this.blockBlend += ((this.isBlocking ? 1 : 0) - this.blockBlend) * clamp(dt * 16, 0, 1);

          let moveX = safeNumber(input.moveX, 0);
          let moveZ = safeNumber(input.moveZ, 0);
          const inputMag = Math.hypot(moveX, moveZ);
          if (inputMag > 1) { moveX /= inputMag; moveZ /= inputMag; }
          const moving = inputMag > 0.04;

          if (this.stamina <= 0.5) { this.sprintStaminaDepleted = true; if (this.sprintToggle) this.sprintToggle = false; }
          else if (this.stamina >= 20) this.sprintStaminaDepleted = false;

          const wantsSprint = Boolean(input.sprint || this.sprintToggle) && !this.isBlocking && this.guardBreakTimer <= 0;
          this.isSprinting = moving && wantsSprint && !this.sprintStaminaDepleted && this.stamina > 0.5;
          if (this.isSprinting) {
            this.stamina = Math.max(0, this.stamina - CONFIG.player.sprintStaminaPerSec * dt);
          } else if (this.guardBreakTimer <= 0) {
            const regenRate = this.isBlocking ? CONFIG.player.staminaRegenPerSec * CONFIG.player.blockStaminaRegenMult : CONFIG.player.staminaRegenPerSec;
            this.stamina = Math.min(this.maxStamina, this.stamina + regenRate * dt);
          }

          let speed = CONFIG.player.moveSpeed * (this.isSprinting ? CONFIG.player.sprintMultiplier : 1);
          if (this.isBlocking) speed *= CONFIG.player.blockMoveMultiplier;
          else if (this.guardBreakTimer > 0) speed *= 0.35;

          const fwdX = -Math.sin(this.camYaw), fwdZ = -Math.cos(this.camYaw);
          const rightX = Math.cos(this.camYaw), rightZ = -Math.sin(this.camYaw);
          const worldDX = fwdX * (-moveZ) + rightX * moveX;
          const worldDZ = fwdZ * (-moveZ) + rightZ * moveX;

          if (moving) {
            const targetX = this.position.x + worldDX * speed * dt;
            const targetZ = this.position.z + worldDZ * speed * dt;
            const resolved = this._resolveObstacles(targetX, targetZ);
            this.position.x = clamp(resolved.x, -CONFIG.world.playBoundary, CONFIG.world.playBoundary);
            this.position.z = clamp(resolved.z, -CONFIG.world.playBoundary, CONFIG.world.playBoundary);
            const targetYaw = Math.atan2(worldDX, worldDZ);
            let diff = targetYaw - this.facingYaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            this.facingYaw += diff * clamp(dt * 12.5, 0, 1);
          }

          if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
          if (this.isGrounded) this.coyoteTimer = CONFIG.player.coyoteTime;
          else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
          if (this.jumpBufferTimer > 0 && (this.isGrounded || this.coyoteTimer > 0)) this._executeJump();

          const groundY = getTerrainHeight(this.position.x, this.position.z);
          if (!this.isGrounded || this.position.y > groundY + 0.01) {
            this.velocityY -= CONFIG.player.gravity * dt;
            this.position.y += this.velocityY * dt;
            if (this.position.y <= groundY) {
              this.position.y = groundY;
              if (this.velocityY < -4.2) { this.landingSquash = 1.0; SoundEngine.land(); }
              this.velocityY = 0; this.isGrounded = true;
            }
          } else { this.position.y = groundY; this.velocityY = 0; this.isGrounded = true; }

          this._animateRig(dt, moving, elapsedTime);
          this._updateRigTransform();
          this._updateCamera(dt);
        }

        _resolveObstacles(nx, nz) {
          let x = nx, z = nz;
          const pr = CONFIG.player.bodyRadius;
          for (let i = 0; i < this.obstacles.length; i++) {
            const obs = this.obstacles[i];
            if (obs.minX !== undefined) {
              const cx = clamp(x, obs.minX, obs.maxX), cz = clamp(z, obs.minZ, obs.maxZ);
              let dx = x - cx, dz = z - cz, dist = Math.hypot(dx, dz);
              if (dist < pr) { if (dist < 0.0001) { dx = 1; dz = 0; dist = 1; } x += dx / dist * (pr - dist); z += dz / dist * (pr - dist); }
            } else {
              const dx = x - obs.x, dz = z - obs.z, minDist = pr + obs.r, distSq = dx * dx + dz * dz;
              if (distSq < minDist * minDist && distSq > 0.0001) { const dist = Math.sqrt(distSq); x += (dx / dist) * (minDist - dist); z += (dz / dist) * (minDist - dist); }
            }
          }
          return { x, z };
        }

        _animateRig(dt, moving, elapsedTime) {
          const r = this.rig;
          const runFreq = this.isSprinting ? 14.5 : 10.2;
          const swingAmp = this.isSprinting ? 0.78 : 0.56;

          if (moving && this.isGrounded) {
            this.walkCycle += dt * runFreq;
            const s = Math.sin(this.walkCycle);
            const c = Math.cos(this.walkCycle);
            r.leftLeg.rotation.x = s * swingAmp;
            r.rightLeg.rotation.x = -s * swingAmp;
            // Tekuk lutut alami saat kaki terayun ke belakang
            r.leftKnee.rotation.x = Math.max(0, -c) * 0.68;
            r.rightKnee.rotation.x = Math.max(0, c) * 0.68;
            r.leftArm.rotation.x = -s * (swingAmp * 0.72);
            r.leftElbow.rotation.x = -0.25 - Math.max(0, s) * 0.25;
            r.bodyPivot.position.y = Math.abs(c) * (this.isSprinting ? 0.08 : 0.05);
            r.bodyPivot.rotation.x = this.isSprinting ? 0.16 : 0.06;
            r.capePivot.rotation.x = 0.28 + Math.abs(s) * 0.18 + (this.isSprinting ? 0.25 : 0);
          } else {
            r.leftLeg.rotation.x *= 0.82;
            r.rightLeg.rotation.x *= 0.82;
            r.leftKnee.rotation.x *= 0.8;
            r.rightKnee.rotation.x *= 0.8;
            r.leftArm.rotation.x *= 0.82;
            r.leftElbow.rotation.x += (-0.18 - r.leftElbow.rotation.x) * 0.18;
            r.bodyPivot.position.y = 0;
            r.bodyPivot.rotation.x *= 0.84;
            r.capePivot.rotation.x = 0.09 + Math.sin(elapsedTime * 2.1) * 0.04;
          }

          if (this.landingSquash > 0.01) {
            const sq = this.landingSquash * 0.14;
            r.bodyPivot.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6);
          } else {
            r.bodyPivot.scale.set(1, 1, 1);
          }

          // ---- Lengan kiri & perisai ----
          // Idle/jalan: perisai dibawa di sisi badan, muka miring ~50° dari depan ke arah luar.
          // Tangkis: siku ditekuk, lengan naik jadi "guard" di depan dada kiri, muka perisai madep depan.
          const bb = this.blockBlend;
          if (bb > 0.01) {
            const recoil = this.blockImpactTimer > 0 ? Math.sin((this.blockImpactTimer / 0.22) * Math.PI) * 0.24 : 0;
            r.leftArm.rotation.x = r.leftArm.rotation.x * (1 - bb) + (-0.45 + recoil) * bb;
            r.leftArm.rotation.y *= 0.8;
            r.leftArm.rotation.z = -0.30 * bb;
            r.leftElbow.rotation.x = r.leftElbow.rotation.x * (1 - bb) + (-1.8) * bb;
          } else {
            r.leftArm.rotation.y *= 0.8;
            r.leftArm.rotation.z *= 0.8;
          }

          // Orientasi perisai ditentukan di ruang badan (bukan ruang lengan): muka +x lokal diputar
          // ke arah (sin a, 0, cos a), tinggi tetap tegak. Rotasi lokal = inverse(rotasi lengan*siku) * target.
          {
            const T = this._shieldTmp || (this._shieldTmp = {
              m: new THREE.Matrix4(), q: new THREE.Quaternion(), qp: new THREE.Quaternion(),
              n: new THREE.Vector3(), u: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3()
            });
            const a = 0.873 * (1 - bb) + 0.175 * bb; // 50° (idle) -> 10° (tangkis)
            T.n.set(Math.sin(a), 0, Math.cos(a));
            T.z.set(-Math.cos(a), 0, Math.sin(a));
            T.m.makeBasis(T.n, T.u, T.z);
            T.q.setFromRotationMatrix(T.m);
            LowPolyFactory.armChainQ(r, T.qp).conjugate();
            r.shieldGroup.quaternion.copy(T.qp).multiply(T.q);
            // Saat tangkis pelat sedikit turun supaya tidak menutupi pandangan ke depan
            r.shieldPlate.position.y = 0.10 * (1 - bb);
          }

          if (r.shieldAura && r.shieldAura.material.uniforms) {
            const auraU = r.shieldAura.material.uniforms;
            const auraActive = this.blockBlend > 0.04 || this.parryPulseTimer > 0 || this.blockImpactTimer > 0;
            r.shieldAura.visible = auraActive;
            if (auraActive) {
              if (this.parryPulseTimer > 0) { auraU.uColor.value.setHex(0x6cf2ff); auraU.uOpacity.value = clamp(this.parryPulseTimer * 2.6, 0, 1); auraU.uPulse.value = 1 - (this.parryPulseTimer / 0.42); }
              else if (this.blockImpactTimer > 0) { auraU.uColor.value.setHex(0xffffff); auraU.uOpacity.value = 0.85; auraU.uPulse.value = 1 - (this.blockImpactTimer / 0.22); }
              else if (this.blockHoldTime <= CONFIG.player.parryWindow && this.isBlocking) { auraU.uColor.value.setHex(0x7beeff); auraU.uOpacity.value = this.blockBlend * 0.72; auraU.uPulse.value = 0.15; }
              else { auraU.uColor.value.setHex(0xffd26a); auraU.uOpacity.value = this.blockBlend * 0.42; auraU.uPulse.value = 0.0; }
            }
          }

          const sw = this._sw || (this._sw = { tw: 0, ln: 0, lz: 0 });
          let tw = 0, ln = 0, lz = 0;
          if (this.swingAnimTimer > 0) {
            const p = 1 - this.swingAnimTimer / this.swingDuration;
            const L = (a, b, t) => a + (b - a) * t, eo = (t) => 1 - (1 - t) * (1 - t), ei = (t) => t * t;
            let ax, az, el;
            if (p < 0.3) { const t = eo(p / 0.3); ax = L(0.08, -2.5, t); az = L(0, -0.5, t); el = L(-0.22, -1.5, t); tw = L(0, 0.5, t); ln = L(0, -0.1, t); lz = L(0, -0.08, t); }
            else if (p < 0.52) { const t = ei((p - 0.3) / 0.22); ax = L(-2.5, 0.45, t); az = L(-0.5, 0.55, t); el = L(-1.5, -0.2, t); tw = L(0.5, -0.55, t); ln = L(-0.1, 0.26, t); lz = L(-0.08, 0.3, t); }
            else { const t = eo((p - 0.52) / 0.48); ax = L(0.45, 0.08, t); az = L(0.55, 0, t); el = L(-0.2, -0.22, t); tw = L(-0.55, 0, t); ln = L(0.26, 0, t); lz = L(0.3, 0, t); }
            r.rightArm.rotation.x = ax; r.rightArm.rotation.z = az; r.rightElbow.rotation.x = el;
            const sp = clamp((p - 0.26) / 0.34, 0, 1);
            r.slashArc.visible = sp > 0 && sp < 1;
            if (r.slashArc.material.uniforms) { r.slashArc.material.uniforms.uProgress.value = sp; r.slashArc.material.uniforms.uOpacity.value = Math.sin(sp * Math.PI) * 0.95; }
            r.slashArc.rotation.z = -Math.PI * 0.5 + (sp - 0.5) * 0.9;
          } else {
            r.rightArm.rotation.x = moving ? Math.sin(this.walkCycle) * (swingAmp * 0.65) : 0.08 + Math.sin(elapsedTime * 2) * 0.04;
            r.rightArm.rotation.z = 0;
            r.rightElbow.rotation.x = -0.22;
            r.slashArc.visible = false;
          }
          const kk = clamp(dt * 18, 0, 1);
          sw.tw += (tw - sw.tw) * kk; sw.ln += (ln - sw.ln) * kk; sw.lz += (lz - sw.lz) * kk;
          r.bodyPivot.rotation.y = sw.tw;
          r.bodyPivot.rotation.x += sw.ln;
          r.bodyPivot.position.z = sw.lz;

          LowPolyFactory.syncRig(r);
          r.buffRing.visible = this.whetstoneTimer > 0;
          if (r.buffRing.visible) {
            r.buffRing.rotation.z = elapsedTime * 2.2;
            r.buffRing.material.opacity = 0.45 + Math.sin(elapsedTime * 6) * 0.22;
          }
          if (r.contactShadow) {
            const airH = Math.max(0, this.position.y - getTerrainHeight(this.position.x, this.position.z));
            r.contactShadow.position.y = -airH + 0.04;
            r.contactShadow.scale.setScalar(clamp(0.66 - airH * 0.08, 0.25, 0.66));
          }
        }

        _updateRigTransform() {
          this.rig.root.position.copy(this.position);
          this.rig.root.rotation.y = this.facingYaw;
        }

        _updateCamera(dt) {
          const insideHouse = !!this.insideHouse;
          const targetDistance = insideHouse ? 2.65 : this.camTargetDistance;
          this.camDistance += (targetDistance - this.camDistance) * clamp(dt * (insideHouse ? 13 : 9), 0, 1);
          const cp = Math.cos(this.camPitch), sp = Math.sin(this.camPitch);
          const desiredX = this.position.x + Math.sin(this.camYaw) * cp * this.camDistance;
          const desiredZ = this.position.z + Math.cos(this.camYaw) * cp * this.camDistance;
          const terrainAtCam = getTerrainHeight(desiredX, desiredZ);
          const desiredY = insideHouse
            ? this.position.y + 1.65 + sp * Math.min(this.camDistance, 1.0)
            : Math.max(terrainAtCam + 1.25, this.position.y + 1.6 + sp * this.camDistance);
          this.camera.position.set(desiredX, desiredY, desiredZ);
          this.camera.lookAt(this.position.x, this.position.y + (insideHouse ? 1.52 : 1.48), this.position.z);
        }
      }

