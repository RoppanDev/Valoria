      // ===== MODEL, ANIMASI & EFEK GOBLIN STUDIO =====
      const effects = [];
      function createGoblinModel() {
      const group = new THREE.Group();

      // Palet material low-poly
      const skinMat = new THREE.MeshStandardMaterial({ color: 0x7aa346, roughness: 0.78, flatShading: true });
      const leatherMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9, flatShading: true });
      const furMat = new THREE.MeshStandardMaterial({ color: 0x78563c, roughness: 0.95, flatShading: true });
      const metalMat = new THREE.MeshStandardMaterial({ color: 0x6f7780, metalness: 0.65, roughness: 0.4, flatShading: true });
      const bladeMat = new THREE.MeshStandardMaterial({ color: 0xbac3cc, metalness: 0.8, roughness: 0.28, flatShading: true });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.95, flatShading: true });
      const boneMat = new THREE.MeshStandardMaterial({ color: 0xe6dac3, roughness: 0.72, flatShading: true });
      const mouthMat = new THREE.MeshStandardMaterial({ color: 0x1d1414, roughness: 1.0, flatShading: true });
      const eyeMat = new THREE.MeshStandardMaterial({
        color: 0xffe066,
        emissive: 0xffb31a,
        emissiveIntensity: 1.5,
        roughness: 0.25,
        flatShading: true
      });

      // --- 1. BADAN, ROMPI KULIT, SABUK BERTARING, KANTONG & CAWAT ---
      const torsoGroup = new THREE.Group();
      torsoGroup.position.set(0, 0.72, 0);

      const torsoCore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), skinMat);
      torsoCore.scale.set(1.0, 1.15, 0.74);
      torsoCore.position.y = 0.04;
      torsoCore.castShadow = true;
      torsoGroup.add(torsoCore);

      // Rompi kulit kasar & kerah bulu
      const vest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.32), leatherMat);
      vest.position.set(0, 0.08, 0);
      vest.castShadow = true;
      torsoGroup.add(vest);

      const furCollar = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), furMat);
      furCollar.scale.set(1.18, 0.42, 0.88);
      furCollar.position.set(0, 0.24, 0);
      torsoGroup.add(furCollar);

      // Tali silang dada + gesper besi
      const chestStrap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.35), leatherMat);
      chestStrap.position.set(0, 0.07, 0.01);
      chestStrap.rotation.z = -0.58;
      torsoGroup.add(chestStrap);

      const chestBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.06), metalMat);
      chestBuckle.position.set(0.02, 0.07, 0.19);
      torsoGroup.add(chestBuckle);

      // Sabuk pinggang kulit tebal + gesper besi
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.27, 0.11, 8), leatherMat);
      belt.scale.set(1.06, 1, 0.78);
      belt.position.set(0, -0.17, 0);
      belt.castShadow = true;
      torsoGroup.add(belt);

      const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.06), metalMat);
      beltBuckle.position.set(0, -0.17, 0.21);
      torsoGroup.add(beltBuckle);

      // Kantong kulit samping & taring hiasan di sabuk
      [-1, 1].forEach((side) => {
        const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.12), leatherMat);
        pouch.position.set(side * 0.28, -0.19, 0.02);
        torsoGroup.add(pouch);

        const tuskCharm = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.13, 4), boneMat);
        tuskCharm.position.set(side * 0.13, -0.25, 0.19);
        tuskCharm.rotation.set(Math.PI, 0, side * -0.15);
        torsoGroup.add(tuskCharm);
      });

      // Kain cawat compang-camping depan & belakang
      [0.14, -0.14].forEach((zOff, idx) => {
        const flap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 4), leatherMat);
        flap.scale.set(1.1, 1, 0.38);
        flap.position.set(0, -0.34, zOff);
        flap.rotation.x = idx === 0 ? Math.PI - 0.14 : Math.PI + 0.14;
        flap.castShadow = true;
        torsoGroup.add(flap);
      });

      group.add(torsoGroup);

      // --- 2. KEPALA, MOHAWK, TELINGA BERTINDIK, MATA & TARING ---
      const headGroup = new THREE.Group();
      // Posisi relatif terhadap torsoGroup (0.72 + 0.52 = 1.24) agar kepala ikut bergerak saat badan memutar/membungkuk
      headGroup.position.set(0, 0.52, 0.04);

      const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), skinMat);
      skull.scale.set(1.06, 0.98, 0.96);
      skull.position.set(0, 0.12, 0);
      skull.castShadow = true;
      headGroup.add(skull);

      // Rambut mohawk hitam berduri menyapu ke belakang
      const mohawkSpecs = [
        [0, 0.44, 0.12, 0.1, 0.24, -0.12],
        [0, 0.48, 0.02, 0.11, 0.3, -0.36],
        [0, 0.44, -0.1, 0.1, 0.28, -0.68],
        [0, 0.36, -0.22, 0.085, 0.24, -1.02],
        [0, 0.26, -0.3, 0.07, 0.2, -1.28]
      ];
      mohawkSpecs.forEach(([x, y, z, r, h, rx]) => {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(r, h, 4), hairMat);
        spike.scale.set(0.62, 1, 1.15);
        spike.position.set(x, y, z);
        spike.rotation.x = rx;
        spike.castShadow = true;
        headGroup.add(spike);
      });

      // Alis menukik & mata kuning menyala
      [-1, 1].forEach((side) => {
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 0.1), skinMat);
        brow.position.set(side * 0.12, 0.21, 0.28);
        brow.rotation.set(0.1, side * -0.18, side * 0.34);
        headGroup.add(brow);

        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.05), eyeMat);
        eye.position.set(side * 0.12, 0.15, 0.28);
        eye.rotation.z = side * 0.28;
        headGroup.add(eye);
      });

      // Hidung runcing Goblin
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.18, 4), skinMat);
      nose.position.set(0, 0.07, 0.33);
      nose.rotation.x = Math.PI / 2 + 0.35;
      headGroup.add(nose);

      // Mulut menyeringai & deretan taring tajam
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.12), mouthMat);
      mouth.position.set(0, -0.05, 0.25);
      headGroup.add(mouth);

      [-0.1, -0.05, 0, 0.05, 0.1].forEach((tx, idx) => {
        const isFang = idx === 0 || idx === 4;
        const lowerT = new THREE.Mesh(
          new THREE.ConeGeometry(isFang ? 0.024 : 0.018, isFang ? 0.072 : 0.046, 4),
          boneMat
        );
        lowerT.position.set(tx, -0.07, 0.295);
        headGroup.add(lowerT);

        const upperT = new THREE.Mesh(
          new THREE.ConeGeometry(0.018, isFang ? 0.056 : 0.04, 4),
          boneMat
        );
        upperT.position.set(tx, -0.02, 0.295);
        upperT.rotation.x = Math.PI;
        headGroup.add(upperT);
      });

      // Helper telinga panjang runcing lengkap dengan anting cincin besi
      function createEar(side) {
        const earGroup = new THREE.Group();
        earGroup.position.set(side * 0.29, 0.15, -0.02);

        const earBlade = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.42, 4), skinMat);
        earBlade.scale.set(1, 1, 0.42);
        earBlade.position.set(side * 0.18, 0.06, 0);
        earBlade.rotation.z = side * -1.18;
        earBlade.castShadow = true;
        earGroup.add(earBlade);

        // Tindik cincin logam di bawah daun telinga
        const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.01, 5, 10), metalMat);
        ring1.position.set(side * 0.12, -0.04, 0.02);
        earGroup.add(ring1);

        if (side === 1) {
          const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.009, 5, 10), metalMat);
          ring2.position.set(side * 0.2, 0.0, 0.02);
          earGroup.add(ring2);
        }

        return earGroup;
      }

      headGroup.add(createEar(1), createEar(-1));
      torsoGroup.add(headGroup);

      // --- 3. LENGAN (DENGAN SENDI SIKU), BAHU BERDURI & PEDANG BELATI BERGERIGI ---
      function createGoblinArm(side, hasWeapon) {
        const armGroup = new THREE.Group();
        // Posisi relatif terhadap torsoGroup (0.72 + 0.18 = 0.90) agar bahu & lengan menyatu dengan putaran dada
        armGroup.position.set(side * 0.34, 0.18, 0);
        // Urutan Euler YXZ agar ayunan bahu horizontal/diagonal mulus tanpa terpelintir aneh
        armGroup.rotation.order = 'YXZ';

        // Pelindung bahu besi (pauldron) berduri
        const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), metalMat);
        pauldron.scale.set(1.1, 0.8, 1.0);
        pauldron.position.set(side * 0.04, 0.06, 0);
        pauldron.castShadow = true;
        armGroup.add(pauldron);

        [0, 1].forEach((i) => {
          const sp = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 4), metalMat);
          sp.position.set(side * (0.06 + i * 0.07), 0.18 - i * 0.05, 0);
          sp.rotation.z = side * (-0.3 - i * 0.6);
          armGroup.add(sp);
        });

        // Lengan atas
        const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.14), skinMat);
        upperArm.position.set(side * 0.06, -0.14, 0);
        upperArm.rotation.z = side * 0.18;
        upperArm.castShadow = true;
        armGroup.add(upperArm);

        // Sendi siku (forearmGroup) supaya lengan bawah bisa menekuk & melurus saat menebas
        const forearmGroup = new THREE.Group();
        forearmGroup.position.set(side * 0.08, -0.26, 0);
        armGroup.add(forearmGroup);

        // Pelindung lengan bawah (bracer) berduri
        const bracer = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.16), hasWeapon ? leatherMat : metalMat);
        bracer.position.set(0, -0.12, 0.01);
        bracer.castShadow = true;
        forearmGroup.add(bracer);

        const armSpike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 4), metalMat);
        armSpike.position.set(side * 0.1, -0.11, 0.01);
        armSpike.rotation.z = side * -1.4;
        forearmGroup.add(armSpike);

        // Tangan
        const hand = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 0), skinMat);
        hand.position.set(0, -0.27, 0.02);
        forearmGroup.add(hand);

        // Pedang belati bergerigi di tangan kanan
        let sword = null;
        if (hasWeapon) {
          sword = new THREE.Group();
          sword.position.set(0, -0.27, 0.07);
          sword.rotation.x = Math.PI / 2 - 0.25;

          const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 6), leatherMat);
          sword.add(hilt);

          const guard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.06), metalMat);
          guard.position.y = 0.1;
          sword.add(guard);

          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.03), bladeMat);
          blade.position.y = 0.4;
          blade.castShadow = true;
          sword.add(blade);

          // Gerigi di sisi bilah pedang
          [0.24, 0.38, 0.52].forEach((gy) => {
            const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.075, 4), bladeMat);
            tooth.position.set(0.065, gy, 0);
            tooth.rotation.z = -Math.PI / 2;
            sword.add(tooth);
          });

          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.2, 4), bladeMat);
          tip.position.y = 0.78;
          tip.scale.set(1, 1, 0.4);
          sword.add(tip);

          forearmGroup.add(sword);
        }

        return { armGroup, forearmGroup, sword };
      }

      const rightArmRig = createGoblinArm(-1, true);
      const leftArmRig = createGoblinArm(1, false);
      torsoGroup.add(rightArmRig.armGroup, leftArmRig.armGroup);

      // --- 4. KAKI (PIVOT DI PINGGUL), BALUTAN KULIT & CAKAR KAKI ---
      function createGoblinLeg(side) {
        const legGroup = new THREE.Group();
        legGroup.position.set(side * 0.18, 0.56, 0);

        const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.26, 0.16), skinMat);
        thigh.position.set(0, -0.12, 0.02);
        thigh.rotation.x = -0.12;
        thigh.castShadow = true;
        legGroup.add(thigh);

        const calfWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.28, 6), leatherMat);
        calfWrap.position.set(0, -0.34, -0.01);
        calfWrap.castShadow = true;
        legGroup.add(calfWrap);

        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.098, 0.08, 6), furMat);
        cuff.position.set(0, -0.22, -0.01);
        legGroup.add(cuff);

        // Telapak kaki rata menyentuh y = 0 (-0.51 - 0.05 = -0.56 -> 0.56 - 0.56 = 0)
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.28), skinMat);
        foot.position.set(0, -0.51, 0.07);
        foot.castShadow = true;
        foot.receiveShadow = true;
        legGroup.add(foot);

        [-0.055, 0, 0.055].forEach((cx) => {
          const claw = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.08, 4), boneMat);
          claw.position.set(cx, -0.535, 0.23);
          claw.rotation.x = Math.PI / 2;
          legGroup.add(claw);
        });

        return legGroup;
      }

      const legR = createGoblinLeg(-1);
      const legL = createGoblinLeg(1);
      group.add(legR, legL);

      // Simpan referensi bagian tubuh untuk animasi
      group.userData.parts = {
        torso: torsoGroup,
        head: headGroup,
        armR: rightArmRig.armGroup,
        armL: leftArmRig.armGroup,
        forearmR: rightArmRig.forearmGroup,
        forearmL: leftArmRig.forearmGroup,
        sword: rightArmRig.sword,
        legR,
        legL,
        skinMat
      };

      return group;
    }
