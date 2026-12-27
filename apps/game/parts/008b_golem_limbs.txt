      // --- 3. LENGAN RAKSASA (PIVOT DI BAHU), DURI BAHU, LUMUT & KEPALAN BERPAKU ---
      function createGolemArm(side) {
        const armGroup = new THREE.Group();
        armGroup.position.set(side * 1.38, 2.38, 0.02);

        // Bahu batu besar (pauldron)
        const shoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56, 0), stoneMat);
        shoulder.scale.set(1.06, 0.98, 0.98);
        shoulder.position.set(side * 0.02, 0.06, 0);
        shoulder.castShadow = true;
        shoulder.receiveShadow = true;
        armGroup.add(shoulder);

        // 3 duri batu besar di bahu
        const mainSpike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 5), hornMat);
        mainSpike.position.set(side * 0.24, 0.58, -0.04);
        mainSpike.rotation.z = side * -0.45;
        mainSpike.castShadow = true;
        armGroup.add(mainSpike);

        const sideSpike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 4), stoneMat);
        sideSpike.position.set(side * 0.54, 0.26, 0.04);
        sideSpike.rotation.z = side * -1.12;
        sideSpike.castShadow = true;
        armGroup.add(sideSpike);

        const frontSpike = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.28, 4), hornMat);
        frontSpike.position.set(side * 0.24, 0.22, 0.44);
        frontSpike.rotation.set(1.0, 0, side * -0.35);
        armGroup.add(frontSpike);

        // Lumut menempel di bahu
        addMossPatch(armGroup, side * 0.05, 0.48, 0.14, 1.15);
        addMossPatch(armGroup, side * -0.18, 0.38, 0.32, 0.85);

        // Lengan atas kekar
        const upperArm = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), darkStoneMat);
        upperArm.scale.set(0.95, 1.38, 0.95);
        upperArm.position.set(side * 0.12, -0.46, 0.0);
        upperArm.rotation.z = side * 0.12;
        upperArm.castShadow = true;
        armGroup.add(upperArm);

        // Retakan energi cyan di lengan atas
        addCrack(armGroup, side * 0.24, -0.46, 0.28, 0.06, 0.42, 0.055, 0, side * -0.22, side * 0.14);

        // Lengan bawah (gauntlet raksasa)
        const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.58), stoneMat);
        forearm.position.set(side * 0.16, -0.96, 0.1);
        forearm.rotation.set(-0.18, 0, side * 0.06);
        forearm.castShadow = true;
        forearm.receiveShadow = true;
        armGroup.add(forearm);

        // Retakan energi cyan di lengan bawah
        addCrack(armGroup, side * 0.22, -0.94, 0.39, 0.07, 0.48, 0.06, -0.18, 0, side * -0.1);

        // Duri siku / lengan bawah
        const elbowSpike1 = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 4), hornMat);
        elbowSpike1.position.set(side * 0.46, -0.78, -0.02);
        elbowSpike1.rotation.set(-0.2, 0, side * -0.68);
        elbowSpike1.castShadow = true;
        armGroup.add(elbowSpike1);

        const elbowSpike2 = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.26, 4), stoneMat);
        elbowSpike2.position.set(side * 0.49, -1.04, 0.06);
        elbowSpike2.rotation.z = side * -1.25;
        armGroup.add(elbowSpike2);

        // Kepalan tangan batu raksasa + buku jari + paku buku jari
        const fistGroup = new THREE.Group();
        fistGroup.position.set(side * 0.16, -1.42, 0.16);

        const palm = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.4, 0.48), darkStoneMat);
        palm.castShadow = true;
        fistGroup.add(palm);

        const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.26, 0.22), stoneMat);
        fingers.position.set(0, -0.18, 0.18);
        fingers.castShadow = true;
        fistGroup.add(fingers);

        const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.28), stoneMat);
        thumb.position.set(side * -0.26, -0.08, 0.2);
        thumb.rotation.z = side * 0.25;
        fistGroup.add(thumb);

        // 3 paku buku jari kecil
        [-0.17, 0, 0.17].forEach((kx) => {
          const knuckleSpike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.15, 4), hornMat);
          knuckleSpike.position.set(kx, -0.04, 0.28);
          knuckleSpike.rotation.x = Math.PI / 2 - 0.15;
          fistGroup.add(knuckleSpike);
        });

        armGroup.add(fistGroup);
        return armGroup;
      }

      const armL = createGolemArm(1);
      const armR = createGolemArm(-1);
      group.add(armL, armR);

      // --- 4. KAKI KEKAR (PIVOT DI PINGGUL) & TELAPAK KAKI BERKUKU BATU ---
      function createGolemLeg(side) {
        const legGroup = new THREE.Group();
        legGroup.position.set(side * 0.52, 1.05, 0);

        const thigh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), stoneMat);
        thigh.scale.set(0.95, 1.24, 0.96);
        thigh.position.set(side * 0.04, -0.24, 0.02);
        thigh.rotation.z = side * -0.08;
        thigh.castShadow = true;
        legGroup.add(thigh);

        const kneeCap = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), darkStoneMat);
        kneeCap.position.set(side * 0.04, -0.5, 0.22);
        kneeCap.castShadow = true;
        legGroup.add(kneeCap);

        const shin = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.48), stoneMat);
        shin.position.set(side * 0.04, -0.72, -0.02);
        shin.castShadow = true;
        legGroup.add(shin);

        // Telapak kaki rata tepat menyentuh y = 0 (-0.94 - 0.11 = -1.05 -> 1.05 - 1.05 = 0)
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.72), darkStoneMat);
        foot.position.set(side * 0.04, -0.94, 0.14);
        foot.castShadow = true;
        foot.receiveShadow = true;
        legGroup.add(foot);

        // 3 jari kaki batu
        [-0.17, 0, 0.17].forEach((ox) => {
          const toe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.2), stoneMat);
          toe.position.set(side * 0.04 + ox, -0.99, 0.52);
          toe.castShadow = true;
          legGroup.add(toe);
        });

        return legGroup;
      }

      const legL = createGolemLeg(1);
      const legR = createGolemLeg(-1);
      group.add(legL, legR);

      // Simpan referensi bagian tubuh untuk animasi prosedural
      group.userData.parts = {
        torso: torsoGroup,
        head: headGroup,
        armL,
        armR,
        legL,
        legR,
        stoneMat,
        energyMat
      };

      return group;
    }



