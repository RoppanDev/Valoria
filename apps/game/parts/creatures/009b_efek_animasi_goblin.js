      function spawnGoblinSlashEffect(targetModel) {
      function buildCrescentGeo(outerR, maxWidth, arcAngle, segments) {
        const positions = [];
        const indices = [];
        for (let i = 0; i <= segments; i++) {
          const u = i / segments;
          const a = -arcAngle / 2 + u * arcAngle;
          // Meruncing tajam di kedua ujung dengan bagian paling tebal di sisi depan bilah (u ~ 0.66)
          const taper = Math.sin(Math.pow(u, 1.65) * Math.PI);
          const rOut = outerR;
          const rIn = outerR - maxWidth * taper;
          const sx = Math.sin(a);
          const cz = Math.cos(a);
          positions.push(sx * rIn, 0, cz * rIn);
          positions.push(sx * rOut, 0, cz * rOut);
          if (i < segments) {
            const idx = i * 2;
            indices.push(idx, idx + 1, idx + 2, idx + 1, idx + 3, idx + 2);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setIndex(indices);
        return geo;
      }

      const slashGroup = new THREE.Group();

      // Lapisan 1: Tepi luar putih bersih tajam (sweep edge)
      const edgeGeo = buildCrescentGeo(1.06, 0.085, Math.PI * 0.74, 24);
      const edgeMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        depthWrite: false
      });
      const edgeMesh = new THREE.Mesh(edgeGeo, edgeMat);

      // Lapisan 2: Jejak bayangan bilah tipis transparan di belakang tepi tajam
      const trailGeo = buildCrescentGeo(1.03, 0.24, Math.PI * 0.74, 24);
      const trailMat = new THREE.MeshBasicMaterial({
        color: 0xcce8ff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.34,
        depthWrite: false
      });
      const trailMesh = new THREE.Mesh(trailGeo, trailMat);
      trailMesh.position.y = -0.005;

      slashGroup.add(trailMesh, edgeMesh);
      slashGroup.position.set(0, 0.86, 0.06);
      const startRotY = -0.24;
      // Miring kanan-atas ke kiri-bawah agar sejajar dengan bidang tebasan pedang
      slashGroup.rotation.set(0.08, startRotY, -0.22);

      const parent = targetModel || scene;
      parent.add(slashGroup);

      effects.push({
        mesh: slashGroup,
        type: 'sweep',
        startRotY,
        materials: [
          { mat: edgeMat, baseOpacity: 0.92 },
          { mat: trailMat, baseOpacity: 0.34 }
        ],
        life: 0,
        maxLife: 0.22,
        disposeOnEnd: true
      });
    }
      
function spawnHitEffect(sceneRef, targetModel) {
  if (!sceneRef || !targetModel) return;
  const world = targetModel.getWorldPosition(new THREE.Vector3());
  const originY = 0.95, spread = 0.35;
  for (let i = 0; i < 10; i++) {
    const isSpark = i % 2 === 0;
    const geo = new THREE.OctahedronGeometry(isSpark ? 0.065 : 0.085, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: isSpark ? 0xff7b54 : 0xa3a7ac,
      emissive: isSpark ? 0xff3b3b : 0x000000,
      emissiveIntensity: isSpark ? 1.4 : 0,
      roughness: 0.6, flatShading: true
    });
    const p = new THREE.Mesh(geo, mat);
    p.position.set(world.x + (Math.random() - 0.5) * spread,
      world.y + originY + (Math.random() - 0.5) * 0.4,
      world.z + 0.35 + Math.random() * 0.25);
    const angle = Math.random() * Math.PI * 2, speed = 1.6 + Math.random() * 2.4;
    sceneRef.add(p);
    effects.push({ mesh:p, type:'particle', vx:Math.cos(angle)*speed,
      vy:1.5+Math.random()*2.5, vz:Math.sin(angle)*speed+1,
      rotSpeed:6+Math.random()*6, life:0, maxLife:0.42+Math.random()*0.2, disposeOnEnd:true });
  }
}

      function updateEffects(dt) {
      for (let i = effects.length - 1; i >= 0; i--) {
        const e = effects[i];
        e.life += dt;
        const progress = Math.min(1, e.life / e.maxLife);

        if (e.type === 'ring') {
          const s = 1 + progress * 6.5;
          e.mesh.scale.set(s, s, 1);
          e.mesh.material.opacity = 1 - progress;
        } else if (e.type === 'sweep') {
          // Geser tipis mengikuti laju bilah & memudar cepat tanpa melebar berlebihan
          const fadeIn = Math.min(1, progress / 0.14);
          const fadeOut = Math.pow(Math.max(0, 1 - progress), 1.5);
          const alpha = fadeIn * fadeOut;
          const s = 0.92 + Math.sin(progress * Math.PI * 0.5) * 0.14;
          e.mesh.scale.set(s, 1, s);
          e.mesh.rotation.y = e.startRotY + progress * 0.44;
          for (let m = 0; m < e.materials.length; m++) {
            e.materials[m].mat.opacity = e.materials[m].baseOpacity * alpha;
          }
        } else if (e.type === 'particle') {
          e.vy -= 12 * dt;
          e.mesh.position.x += e.vx * dt;
          e.mesh.position.y += e.vy * dt;
          e.mesh.position.z += e.vz * dt;
          e.mesh.rotation.x += e.rotSpeed * dt;
          e.mesh.rotation.y += e.rotSpeed * dt;
          const s = Math.max(0.01, 1 - progress);
          e.mesh.scale.set(s, s, s);
          if (e.mesh.position.y < 0.08) {
            e.mesh.position.y = 0.08;
            e.vy *= -0.35;
          }
        }

        if (e.life >= e.maxLife) {
          if (e.mesh.parent) e.mesh.parent.remove(e.mesh);
          if (e.disposeOnEnd) {
            e.mesh.traverse((child) => {
              if (child.geometry) child.geometry.dispose();
              if (child.material) {
                if (Array.isArray(child.material)) {
                  child.material.forEach((m) => m.dispose());
                } else {
                  child.material.dispose();
                }
              }
            });
          }
          effects.splice(i, 1);
        }
      }
    }
      function updateGoblinAnimation(model, animName, animTime, elapsed, state, sceneRef) {
      const p = model.userData.parts;
      if (!p) return;

      const lerp = (a, b, t) => a + (b - a) * t;
      const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
      const easeInOutQuad = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

      function applyPose(pose) {
        model.position.y = pose.modelY;
        model.position.z = pose.modelZ;
        p.torso.rotation.set(pose.torso[0], pose.torso[1], pose.torso[2]);
        p.head.rotation.set(pose.head[0], pose.head[1], pose.head[2]);
        p.armR.rotation.set(pose.armR[0], pose.armR[1], pose.armR[2]);
        p.armL.rotation.set(pose.armL[0], pose.armL[1], pose.armL[2]);
        if (p.forearmR) p.forearmR.rotation.set(pose.forearmR[0], pose.forearmR[1], pose.forearmR[2]);
        if (p.forearmL) p.forearmL.rotation.set(pose.forearmL[0], pose.forearmL[1], pose.forearmL[2]);
        if (p.sword) p.sword.rotation.set(pose.swordX, 0, 0);
        p.legL.rotation.x = pose.legL;
        p.legR.rotation.x = pose.legR;
      }

      function lerpPose(a, b, t) {
        const l3 = (va, vb) => [lerp(va[0], vb[0], t), lerp(va[1], vb[1], t), lerp(va[2], vb[2], t)];
        return {
          modelY: lerp(a.modelY, b.modelY, t),
          modelZ: lerp(a.modelZ, b.modelZ, t),
          torso: l3(a.torso, b.torso),
          head: l3(a.head, b.head),
          armR: l3(a.armR, b.armR),
          armL: l3(a.armL, b.armL),
          forearmR: l3(a.forearmR, b.forearmR),
          forearmL: l3(a.forearmL, b.forearmL),
          swordX: lerp(a.swordX, b.swordX, t),
          legL: lerp(a.legL, b.legL, t),
          legR: lerp(a.legR, b.legR, t)
        };
      }

      if (animName !== 'hit' && state) state.hitEffectTriggered = false;
      // Reset transformasi dasar
      p.skinMat.emissive.setHex(0x000000);
      model.rotation.x = 0;
      model.position.set(0, 0, 0);
      p.torso.position.set(0, 0.72, 0);
      p.torso.rotation.set(0, 0, 0);
      p.head.position.set(0, 0.52, 0.04);
      p.head.rotation.set(0, 0, 0);
      p.armR.rotation.set(0, 0, 0);
      p.armL.rotation.set(0, 0, 0);
      if (p.forearmR) p.forearmR.rotation.set(0, 0, 0);
      if (p.forearmL) p.forearmL.rotation.set(0, 0, 0);
      if (p.sword) p.sword.rotation.set(Math.PI / 2 - 0.25, 0, 0);
      p.legR.rotation.set(0, 0, 0);
      p.legL.rotation.set(0, 0, 0);

      if (animName === 'idle') {
        const breathe = Math.sin(elapsed * 3.2);
        p.torso.position.y = 0.72 + breathe * 0.025;
        p.torso.rotation.set(0.08 + breathe * 0.02, -0.18, 0);
        p.head.rotation.set(-0.06, 0.18 + Math.sin(elapsed * 1.4) * 0.1, 0);
        p.armR.rotation.set(-0.18 + breathe * 0.04, -0.15, -0.16);
        if (p.forearmR) p.forearmR.rotation.set(-0.55 + breathe * 0.04, 0, 0.1);
        p.armL.rotation.set(-0.12 - breathe * 0.04, 0.15, 0.22);
        if (p.forearmL) p.forearmL.rotation.set(-0.48, 0, -0.1);
        p.legL.rotation.x = -0.12;
        p.legR.rotation.x = 0.12;
      } else if (animName === 'walk') {
        const t = elapsed * 8.5;
        const swing = Math.sin(t);
        model.position.y = Math.abs(Math.sin(t)) * 0.07;
        p.torso.rotation.set(0.24, swing * 0.16, swing * 0.04);
        p.head.rotation.set(-0.2, -swing * 0.12, 0);
        p.legR.rotation.x = swing * 0.65;
        p.legL.rotation.x = -swing * 0.65;
        p.armR.rotation.set(-0.15 - swing * 0.35, -0.1, -0.22);
        if (p.forearmR) p.forearmR.rotation.set(-0.62, 0, 0.08);
        p.armL.rotation.set(-0.1 + swing * 0.6, 0, 0.18);
        if (p.forearmL) p.forearmL.rotation.set(-0.55, 0, 0);
      } else if (animName === 'attack') {
        const guardPose = {
          modelY: 0, modelZ: 0,
          torso: [0.08, -0.18, 0],
          head: [-0.06, 0.18, 0],
          armR: [-0.18, -0.15, -0.16],
          forearmR: [-0.55, 0, 0.1],
          swordX: 1.32,
          armL: [-0.12, 0.15, 0.22],
          forearmL: [-0.48, 0, -0.1],
          legL: -0.12, legR: 0.12
        };
        const windupPose = {
          modelY: -0.03, modelZ: -0.06,
          torso: [-0.08, -0.58, -0.08],
          head: [0.06, 0.52, 0.06],
          armR: [-0.25, -0.78, -1.18],
          forearmR: [-0.22, 0, 0.25],
          swordX: 1.65,
          armL: [-0.52, 0.15, 0.36],
          forearmL: [-0.45, 0, -0.15],
          legL: -0.24, legR: 0.22
        };
        const strikePose = {
          modelY: -0.06, modelZ: 0.16,
          torso: [0.26, 0.52, 0.1],
          head: [-0.18, -0.45, -0.08],
          armR: [0.14, 1.55, -1.28],
          forearmR: [-0.05, 0, 0.12],
          swordX: 1.78,
          armL: [0.45, -0.2, 0.35],
          forearmL: [-0.35, 0, 0],
          legL: -0.46, legR: 0.34
        };

        const cycle = animTime % 0.95;
        if (cycle < 0.08 && state) state.attackImpactTriggered = false;

        if (cycle < 0.32) {
          applyPose(lerpPose(guardPose, windupPose, easeOutCubic(cycle / 0.32)));
        } else if (cycle < 0.48) {
          const t = (cycle - 0.32) / 0.16;
          applyPose(lerpPose(windupPose, strikePose, easeOutCubic(t)));
          if (t > 0.22 && state && !state.attackImpactTriggered) {
            state.attackImpactTriggered = true;
            spawnGoblinSlashEffect(model);
          }
        } else if (cycle < 0.6) {
          applyPose(strikePose);
        } else {
          const t = (cycle - 0.6) / 0.35;
          applyPose(lerpPose(strikePose, guardPose, easeInOutQuad(t)));
        }
      } else if (animName === 'hit') {
        if (animTime < 0.06 && state && !state.hitEffectTriggered) { state.hitEffectTriggered = true; if (sceneRef) spawnHitEffect(sceneRef, model); }
        if (animTime < 0.35) {
          const flash = Math.sin(animTime * 45) > 0;
          p.skinMat.emissive.setHex(flash ? 0xff4444 : 0x330000);
          const recoil = Math.sin((animTime / 0.35) * Math.PI);
          p.torso.rotation.x = -0.36 * recoil;
          p.head.rotation.x = -0.22 * recoil;
          p.armR.rotation.z = -0.32 * recoil;
          p.armL.rotation.z = 0.32 * recoil;
        }
      } else if (animName === 'death') {
        const t = Math.min(1, animTime / 0.65);
        const ease = t * t;
        model.rotation.x = -1.52 * ease;
        model.position.y = 0.18 * ease;
        p.armR.rotation.z = -0.8 * ease;
        p.armL.rotation.z = 0.8 * ease;
      }
    }


