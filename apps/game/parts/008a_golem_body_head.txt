      /* =======================================================================
         3. Pabrik Geometri Prosedural Low-Poly & Sistem Armor Modular Realistis
         ======================================================================= */
      function createStoneGolemModel() {
      const group = new THREE.Group();

      // Palet material low-poly
      const stoneMat = new THREE.MeshStandardMaterial({
        color: 0x7e8284,
        roughness: 0.9,
        metalness: 0.06,
        flatShading: true
      });
      const darkStoneMat = new THREE.MeshStandardMaterial({
        color: 0x55595e,
        roughness: 0.94,
        metalness: 0.08,
        flatShading: true
      });
      const hornMat = new THREE.MeshStandardMaterial({
        color: 0x9b9e98,
        roughness: 0.84,
        flatShading: true
      });
      const mossMat = new THREE.MeshStandardMaterial({
        color: 0x4b7834,
        roughness: 0.96,
        flatShading: true
      });
      const cavityMat = new THREE.MeshStandardMaterial({
        color: 0x14171b,
        roughness: 1.0,
        flatShading: true
      });
      const energyMat = new THREE.MeshStandardMaterial({
        color: 0x5cf6ff,
        emissive: 0x00d9ff,
        emissiveIntensity: 1.6,
        roughness: 0.2,
        flatShading: true
      });

      // Helper membuat garis retakan energi cyan
      function addCrack(parent, x, y, z, w, h, d, rx, ry, rz) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), energyMat);
        mesh.position.set(x, y, z);
        mesh.rotation.set(rx || 0, ry || 0, rz || 0);
        parent.add(mesh);
        return mesh;
      }

      // Helper membuat rumpun lumut low-poly
      function addMossPatch(parent, x, y, z, scale) {
        const patch = new THREE.Group();
        patch.position.set(x, y, z);
        const s = scale || 1;
        const offsets = [
          [0, 0, 0, 0.14],
          [0.11, -0.04, 0.05, 0.1],
          [-0.1, -0.03, 0.04, 0.09],
          [0.03, -0.08, 0.1, 0.08]
        ];
        offsets.forEach(([ox, oy, oz, r]) => {
          const clump = new THREE.Mesh(new THREE.DodecahedronGeometry(r * s, 0), mossMat);
          clump.scale.set(1.25, 0.52, 1.0);
          clump.position.set(ox * s, oy * s, oz * s);
          clump.rotation.set(ox * 2, oz * 3, oy * 2);
          patch.add(clump);
        });
        parent.add(patch);
        return patch;
      }

      // --- 1. BADAN (TORSO), INTI KRISTAL, RETAKAN ENERGI, DURI PUNGGUNG & PINGGUL ---
      const torsoGroup = new THREE.Group();
      torsoGroup.position.set(0, 1.95, 0);

      // Dada utama berbidang lebar
      const chestCore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), stoneMat);
      chestCore.scale.set(1.22, 0.86, 0.78);
      chestCore.position.set(0, 0.16, 0.0);
      chestCore.castShadow = true;
      chestCore.receiveShadow = true;
      torsoGroup.add(chestCore);

      // Lempeng dada kiri & kanan (pectoral armor)
      [-1, 1].forEach((side) => {
        const pec = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.58, 0.34), stoneMat);
        pec.position.set(side * 0.52, 0.24, 0.52);
        pec.rotation.set(-0.08, side * -0.26, side * -0.14);
        pec.castShadow = true;
        torsoGroup.add(pec);

        // Lumut di bagian atas trapezius/dada atas
        addMossPatch(torsoGroup, side * 0.72, 0.62, 0.32, 1.0);
        addMossPatch(torsoGroup, side * 0.78, 0.38, 0.48, 0.8);

        // Duri punggung batu besar di atas bahu belakang
        const backSpike1 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.62, 5), hornMat);
        backSpike1.position.set(side * 0.62, 0.78, -0.34);
        backSpike1.rotation.set(-0.42, 0, side * -0.36);
        backSpike1.castShadow = true;
        torsoGroup.add(backSpike1);

        const backSpike2 = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 4), stoneMat);
        backSpike2.position.set(side * 0.36, 0.74, -0.46);
        backSpike2.rotation.set(-0.62, 0, side * -0.18);
        torsoGroup.add(backSpike2);

        // Retakan energi cyan menjalar dari inti ke dada & bahu
        addCrack(torsoGroup, side * 0.44, 0.42, 0.69, 0.08, 0.48, 0.06, 0, side * -0.28, side * -0.48);
        addCrack(torsoGroup, side * 0.62, 0.16, 0.64, 0.44, 0.075, 0.06, 0, side * -0.32, side * 0.14);
        addCrack(torsoGroup, side * 0.36, -0.24, 0.56, 0.065, 0.34, 0.06, 0.12, side * -0.2, side * 0.45);
      });

      // Perut berotot batu bertumpuk & menyempit ke pinggang
      const absUpper = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.36, 0.74), darkStoneMat);
      absUpper.position.set(0, -0.34, 0.04);
      absUpper.castShadow = true;
      torsoGroup.add(absUpper);

      [-0.22, 0.22].forEach((ox) => {
        const abPlate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.16), stoneMat);
        abPlate.position.set(ox, -0.34, 0.42);
        abPlate.castShadow = true;
        torsoGroup.add(abPlate);
      });

      // Sabuk / lingkar pinggang batu & pinggul
      const waistBand = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.54, 0.2, 8), darkStoneMat);
      waistBand.scale.set(1.12, 1, 0.85);
      waistBand.position.set(0, -0.58, 0.02);
      waistBand.castShadow = true;
      torsoGroup.add(waistBand);

      const pelvis = new THREE.Mesh(new THREE.DodecahedronGeometry(0.54, 0), stoneMat);
      pelvis.scale.set(1.14, 0.68, 0.82);
      pelvis.position.set(0, -0.82, 0.0);
      pelvis.castShadow = true;
      torsoGroup.add(pelvis);

      // Inti kristal diamond cyan besar di tengah dada
      const coreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), energyMat);
      coreCrystal.scale.set(0.84, 1.18, 0.62);
      coreCrystal.position.set(0, 0.16, 0.72);
      torsoGroup.add(coreCrystal);

      // Bingkai serpihan batu di sekitar inti kristal
      [0, 1, 2, 3].forEach((i) => {
        const angle = (i * Math.PI) / 2 + Math.PI / 4;
        const rim = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.12), darkStoneMat);
        rim.position.set(Math.cos(angle) * 0.28, 0.16 + Math.sin(angle) * 0.34, 0.66);
        rim.rotation.z = angle;
        torsoGroup.add(rim);
      });

      group.add(torsoGroup);

      // --- 2. KEPALA, TANDUK MELENGKUNG, ALIS GARANG, MATA CYAN & RAHANG BERTARING ---
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 2.75, 0.16);

      // Leher batu tebal
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.28, 7), darkStoneMat);
      neck.position.set(0, -0.18, -0.04);
      headGroup.add(neck);

      // Tengkorak kepala batu
      const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), stoneMat);
      skull.scale.set(1.06, 0.96, 0.96);
      skull.position.set(0, 0.14, 0.0);
      skull.castShadow = true;
      headGroup.add(skull);

      // Rongga mulut gelap agar taring menonjol tajam
      const mouthCavity = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.26, 0.26), cavityMat);
      mouthCavity.position.set(0, -0.1, 0.28);
      headGroup.add(mouthCavity);

      // Rahang bawah maju & tebal
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.46), stoneMat);
      jaw.position.set(0, -0.26, 0.22);
      jaw.castShadow = true;
      headGroup.add(jaw);

      // Pilar pipi kiri & kanan
      [-1, 1].forEach((side) => {
        const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.34), stoneMat);
        cheek.position.set(side * 0.3, -0.06, 0.22);
        cheek.castShadow = true;
        headGroup.add(cheek);

        // Pelat telinga / samping kepala
        const earPlate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.22), darkStoneMat);
        earPlate.position.set(side * 0.46, 0.06, 0.02);
        headGroup.add(earPlate);

        // Alis tebal menukik ke dalam (ekspresi sangar)
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.2), darkStoneMat);
        brow.position.set(side * 0.16, 0.24, 0.38);
        brow.rotation.set(0.14, side * -0.18, side * 0.26);
        brow.castShadow = true;
        headGroup.add(brow);

        // Mata cyan menyala sipit miring
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.065, 0.08), energyMat);
        eye.position.set(side * 0.16, 0.15, 0.42);
        eye.rotation.z = side * 0.24;
        headGroup.add(eye);

        // Tanduk batu melengkung 3 segmen
        const hornGroup = new THREE.Group();
        hornGroup.position.set(side * 0.36, 0.36, 0.02);

        const h1 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.28, 6), hornMat);
        h1.position.set(side * 0.1, 0.06, 0);
        h1.rotation.z = side * -1.05;
        h1.castShadow = true;
        hornGroup.add(h1);

        const h2 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.1, 0.3, 6), hornMat);
        h2.position.set(side * 0.24, 0.22, -0.02);
        h2.rotation.z = side * -0.45;
        h2.castShadow = true;
        hornGroup.add(h2);

        const h3 = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.3, 6), hornMat);
        h3.position.set(side * 0.29, 0.46, -0.04);
        h3.rotation.z = side * 0.14;
        h3.castShadow = true;
        hornGroup.add(h3);

        headGroup.add(hornGroup);
      });

      // Gigi / taring batu atas & bawah
      [-0.18, -0.06, 0.06, 0.18].forEach((tx, idx) => {
        const isOuter = idx === 0 || idx === 3;
        const lowerTooth = new THREE.Mesh(
          new THREE.ConeGeometry(isOuter ? 0.058 : 0.042, isOuter ? 0.18 : 0.11, 4),
          hornMat
        );
        lowerTooth.position.set(tx, -0.11, 0.37);
        headGroup.add(lowerTooth);

        const upperTooth = new THREE.Mesh(
          new THREE.ConeGeometry(isOuter ? 0.052 : 0.04, isOuter ? 0.14 : 0.095, 4),
          hornMat
        );
        upperTooth.position.set(tx * 0.9, -0.01, 0.36);
        upperTooth.rotation.x = Math.PI;
        headGroup.add(upperTooth);
      });

      group.add(headGroup);

