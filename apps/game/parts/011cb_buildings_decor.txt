        createShopHouse(type) {
          const isSmith = type === 'blacksmith';
          const group = new THREE.Group();

          const wallMat = this.mat(isSmith ? 0xeadbc0 : 0xe9e1cf);
          const interiorWallMat = this.mat(0x473425);
          const stoneMat = this.mat(CONFIG.palette.castleStoneDark);
          const timberMat = this.mat(CONFIG.palette.timber);
          const timberDark = this.mat(CONFIG.palette.timberDark);
          const roofMat = this.mat(isSmith ? CONFIG.palette.roofRed : 0x7b4e43);
          const ridgeMat = this.mat(isSmith ? CONFIG.palette.roofDark : 0x5c362e);
          const awningA = this.mat(isSmith ? 0xa63a2a : 0x5e3c7f);
          const awningB = this.mat(0xe6d6b8);
          const windowMat = this.mat(0x4f7196, { roughness: 0.42, emissive: 0x3b2d18, emissiveIntensity: 0.18 });
          const animatedGlows = [];
          const smokePuffs = [];

          const width = 4.4;
          const depth = 3.2;
          const plinth = this.makeMesh(new THREE.BoxGeometry(width + 0.35, 1.15, depth + 0.35), stoneMat);
          plinth.position.y = -0.325;
          group.add(plinth);

          const porchFloor = this.makeMesh(new THREE.BoxGeometry(width + 0.2, 0.28, 1.15), timberMat);
          porchFloor.position.set(0, 0.11, depth * 0.5 + 0.5);
          const stepStone = this.makeMesh(new THREE.BoxGeometry(2.6, 0.18, 0.52), this.mat(CONFIG.palette.castleStone));
          stepStone.position.set(0, 0.04, depth * 0.5 + 1.18);
          group.add(porchFloor, stepStone);

          const groundH = 2.85;
          const baseTop = 0.25;
          const backHalf = this.makeMesh(new THREE.BoxGeometry(width, groundH, 1.9), wallMat);
          backHalf.position.set(0, baseTop + groundH * 0.5, -0.65);
          const sideWallL = this.makeMesh(new THREE.BoxGeometry(0.95, groundH, 1.3), wallMat);
          sideWallL.position.set(-1.725, baseTop + groundH * 0.5, 0.95);
          const sideWallR = sideWallL.clone();
          sideWallR.position.x = 1.725;
          const lintel = this.makeMesh(new THREE.BoxGeometry(2.55, 0.42, 1.3), wallMat);
          lintel.position.set(0, baseTop + groundH - 0.21, 0.95);
          const bayBackPanel = this.makeMesh(new THREE.BoxGeometry(2.52, groundH - 0.36, 0.10), interiorWallMat, false, true);
          bayBackPanel.position.set(0, baseTop + (groundH - 0.36) * 0.5, 0.33);
          group.add(backHalf, sideWallL, sideWallR, lintel, bayBackPanel);

          const shelf = this.makeMesh(new THREE.BoxGeometry(1.9, 0.10, 0.26), timberDark);
          shelf.position.set(0, 1.88, 0.48);
          group.add(shelf);
          if (isSmith) {
            for (let i = -1; i <= 1; i++) {
              const ingot = this.makeMesh(new THREE.BoxGeometry(0.28, 0.12, 0.16), this.mat(i === 0 ? 0xd9a846 : 0x9aa4ad, { metalness: 0.55, roughness: 0.45 }));
              ingot.position.set(i * 0.52, 1.98, 0.48);
              group.add(ingot);
            }
          } else {
            const jarCols = [0xc94949, 0x4b8ec9, 0x56b86f, 0xd4a946];
            jarCols.forEach((c, idx) => {
              const jar = this.makeMesh(new THREE.CylinderGeometry(0.08, 0.10, 0.24, 6), this.mat(c, { roughness: 0.35 }), false, false);
              jar.position.set(-0.62 + idx * 0.41, 2.04, 0.48);
              group.add(jar);
            });
          }

          const postGeom = new THREE.BoxGeometry(0.24, groundH + 0.05, 0.24);
          for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
              const p = this.makeMesh(postGeom, timberMat);
              p.position.set(sx * width * 0.5, baseTop + groundH * 0.5, sz * depth * 0.5);
              group.add(p);
            }
          }
          const bayPostL = this.makeMesh(postGeom, timberDark);
          bayPostL.position.set(-1.25, baseTop + groundH * 0.5, 1.56);
          const bayPostR = bayPostL.clone();
          bayPostR.position.x = 1.25;
          group.add(bayPostL, bayPostR);

          const counter = this.makeMesh(new THREE.BoxGeometry(2.58, 0.84, 0.56), timberDark);
          counter.position.set(0, baseTop + 0.42, 1.58);
          const counterTop = this.makeMesh(new THREE.BoxGeometry(2.74, 0.11, 0.68), this.mat(0x9e7448));
          counterTop.position.set(0, baseTop + 0.88, 1.58);
          group.add(counter, counterTop);

          const upperW = 4.76;
          const upperD = 3.56;
          const upperH = 1.35;
          const upperBaseY = baseTop + groundH;
          const upperFloor = this.makeMesh(new THREE.BoxGeometry(upperW, upperH, upperD), wallMat);
          upperFloor.position.y = upperBaseY + upperH * 0.5;
          const jettyBeam = this.makeMesh(new THREE.BoxGeometry(upperW + 0.14, 0.22, upperD + 0.14), timberMat);
          jettyBeam.position.y = upperBaseY;
          const eaveBeam = this.makeMesh(new THREE.BoxGeometry(upperW + 0.14, 0.18, upperD + 0.14), timberMat);
          eaveBeam.position.y = upperBaseY + upperH;
          group.add(jettyBeam, upperFloor, eaveBeam);

          const uPostGeom = new THREE.BoxGeometry(0.22, upperH + 0.04, 0.22);
          for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
              const up = this.makeMesh(uPostGeom, timberMat);
              up.position.set(sx * upperW * 0.5, upperBaseY + upperH * 0.5, sz * upperD * 0.5);
              group.add(up);
            }
          }
          const uMidF = this.makeMesh(new THREE.BoxGeometry(0.18, upperH, 0.18), timberMat);
          uMidF.position.set(-1.15, upperBaseY + upperH * 0.5, upperD * 0.5);
          const uMidF2 = uMidF.clone();
          uMidF2.position.x = 1.15;
          group.add(uMidF, uMidF2);

          const addWindow = (wx, wy, wz, rotY) => {
            const wg = new THREE.Group();
            wg.position.set(wx, wy, wz);
            wg.rotation.y = rotY;
            const frame = this.makeMesh(new THREE.BoxGeometry(0.92, 0.88, 0.14), timberDark);
            const glass = this.makeMesh(new THREE.BoxGeometry(0.70, 0.66, 0.16), windowMat, false, false);
            const bar = this.makeMesh(new THREE.BoxGeometry(0.08, 0.68, 0.18), timberDark, false, false);
            const sill = this.makeMesh(new THREE.BoxGeometry(1.02, 0.10, 0.22), timberMat);
            sill.position.y = -0.45;
            wg.add(frame, glass, bar, sill);
            group.add(wg);
          };
          addWindow(0, upperBaseY + 0.68, upperD * 0.5 + 0.02, 0);
          addWindow(-width * 0.5 - 0.02, baseTop + 1.45, -0.55, -Math.PI * 0.5);
          addWindow(width * 0.5 + 0.02, baseTop + 1.45, -0.55, Math.PI * 0.5);

          const wallTopY = upperBaseY + upperH;
          const roofHeight = 2.05;
          const halfD = upperD * 0.5;
          const slopeLen = Math.hypot(halfD, roofHeight) + 0.48;
          const slopeAngle = Math.atan2(roofHeight, halfD);
          const slabGeom = new THREE.BoxGeometry(upperW + 0.68, 0.22, slopeLen);

          const slopeF = this.makeMesh(slabGeom, roofMat);
          slopeF.position.set(0, wallTopY + roofHeight * 0.48, halfD * 0.52);
          slopeF.rotation.x = slopeAngle;
          const slopeB = this.makeMesh(slabGeom, roofMat);
          slopeB.position.set(0, wallTopY + roofHeight * 0.48, -halfD * 0.52);
          slopeB.rotation.x = -slopeAngle;
          const ridge = this.makeMesh(new THREE.BoxGeometry(upperW + 0.74, 0.24, 0.28), ridgeMat);
          ridge.position.y = wallTopY + roofHeight + 0.03;
          group.add(slopeF, slopeB, ridge);

          const gableShape = new THREE.Shape();
          gableShape.moveTo(-halfD, 0);
          gableShape.lineTo(halfD, 0);
          gableShape.lineTo(0, roofHeight);
          gableShape.closePath();
          const gableGeom = new THREE.ExtrudeGeometry(gableShape, { depth: 0.24, bevelEnabled: false });
          const gableL = this.makeMesh(gableGeom, wallMat);
          gableL.rotation.y = Math.PI * 0.5;
          gableL.position.set(-upperW * 0.5, wallTopY - 0.04, 0);
          const gableR = gableL.clone();
          gableR.position.x = upperW * 0.5 - 0.24;
          group.add(gableL, gableR);

          const chimX = isSmith ? -1.55 : 1.50;
          const chimZ = -0.68;
          const chimTopY = wallTopY + roofHeight + 0.85;
          const chimney = this.makeMesh(new THREE.BoxGeometry(0.76, 2.55, 0.76), stoneMat);
          chimney.position.set(chimX, chimTopY - 1.25, chimZ);
          const chimCap = this.makeMesh(new THREE.BoxGeometry(0.96, 0.20, 0.96), this.mat(CONFIG.palette.castleStone));
          chimCap.position.set(chimX, chimTopY, chimZ);
          group.add(chimney, chimCap);

          const smokeGeom = new THREE.IcosahedronGeometry(0.28, 0);
          for (let i = 0; i < 4; i++) {
            const sMat = new THREE.MeshStandardMaterial({
              color: 0xe6e4de,
              flatShading: true,
              roughness: 1.0,
              metalness: 0.0,
              transparent: true,
              opacity: 0.36,
              depthWrite: false
            });
            const puff = new THREE.Mesh(smokeGeom, sMat);
            puff.position.set(chimX, chimTopY + 0.25, chimZ);
            group.add(puff);
            smokePuffs.push({ mesh: puff, baseX: chimX, baseY: chimTopY + 0.28, baseZ: chimZ, phase: i * 0.25, speed: 0.24 });
          }

          const stripes = 6;
          const awningW = 3.24;
          const stripeW = awningW / stripes;
          for (let i = 0; i < stripes; i++) {
            const s = this.makeMesh(new THREE.BoxGeometry(stripeW + 0.01, 0.11, 1.24), i % 2 === 0 ? awningA : awningB);
            s.position.set(-awningW * 0.5 + stripeW * (i + 0.5), 2.74, 2.08);
            s.rotation.x = 0.28;
            group.add(s);
          }
          const pPostGeom = new THREE.BoxGeometry(0.14, 2.38, 0.14);
          const awPostL = this.makeMesh(pPostGeom, timberDark);
          awPostL.position.set(-1.50, 1.42, 2.52);
          const awPostR = awPostL.clone();
          awPostR.position.x = 1.50;
          group.add(awPostL, awPostR);

          const signTex = this._createShopSignTexture(type);
          const signArm = this.makeMesh(new THREE.BoxGeometry(0.12, 0.12, 0.55), timberDark);
          signArm.position.set(0, 3.32, 2.02);
          const signBoard = this.makeMesh(new THREE.BoxGeometry(1.42, 0.68, 0.09), timberDark);
          signBoard.position.set(0, 3.16, 2.28);
          const signFaceMat = new THREE.MeshBasicMaterial({ map: signTex });
          const signFront = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.60), signFaceMat);
          signFront.position.set(0, 3.16, 2.33);
          const signBack = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.60), signFaceMat);
          signBack.rotation.y = Math.PI;
          signBack.position.set(0, 3.16, 2.23);
          group.add(signArm, signBoard, signFront, signBack);

          if (isSmith) {
            const forge = this.makeMesh(new THREE.BoxGeometry(0.95, 0.96, 0.78), this.mat(0x635c57));
            forge.position.set(-1.74, 0.72, 1.98);
            const ember = this.makeMesh(new THREE.OctahedronGeometry(0.22, 0), this.mat(0xe06424, { emissive: 0xc9420e, emissiveIntensity: 0.36 }), false, false);
            ember.position.set(-1.74, 1.24, 2.08);
            ember.userData.animatedGlow = true;
            animatedGlows.push(ember);
            const stump = this.makeMesh(new THREE.CylinderGeometry(0.26, 0.30, 0.44, 7), timberDark);
            stump.position.set(1.78, 0.47, 1.98);
            const anvil = this.makeMesh(new THREE.BoxGeometry(0.56, 0.24, 0.28), this.mat(0x4b5258, { metalness: 0.55, roughness: 0.48 }));
            anvil.position.set(1.78, 0.78, 1.98);
            const displaySword = this.createWeaponMesh('knight_sword');
            displaySword.scale.setScalar(0.46);
            displaySword.rotation.z = Math.PI * 0.5;
            displaySword.rotation.y = 0.25;
            displaySword.position.set(0.66, 1.26, 1.56);
            group.add(forge, ember, stump, anvil, displaySword);
          } else {
            const cauldron = this.makeMesh(new THREE.CylinderGeometry(0.42, 0.35, 0.58, 8), this.mat(0x2d2c30, { metalness: 0.45 }));
            cauldron.position.set(1.78, 0.54, 1.98);
            const brew = this.makeMesh(new THREE.CylinderGeometry(0.35, 0.35, 0.10, 8), this.mat(0x4ec96b, { emissive: 0x1d7533, emissiveIntensity: 0.32 }), false, false);
            brew.position.set(1.78, 0.81, 1.98);
            brew.userData.animatedGlow = true;
            animatedGlows.push(brew);
            const crate = this.makeMesh(new THREE.BoxGeometry(0.76, 0.54, 0.62), timberMat);
            crate.position.set(-1.74, 0.52, 1.98);
            const herb = this.makeMesh(new THREE.IcosahedronGeometry(0.24, 0), this.mat(0x4a8f3b), false, true);
            herb.position.set(-1.74, 0.90, 1.98);
            const bottleColors = [0xc94242, 0x3b86c9, 0xd4aa42];
            bottleColors.forEach((c, idx) => {
              const bottle = this.makeMesh(new THREE.OctahedronGeometry(0.11, 0), this.mat(c, { emissive: c, emissiveIntensity: 0.12, roughness: 0.3 }));
              bottle.position.set(0.56 + idx * 0.28, 1.30, 1.56);
              group.add(bottle);
            });
            group.add(cauldron, brew, crate, herb);
          }

          const marker = this.makeMesh(
            new THREE.CylinderGeometry(0.22, 0.22, 0.07, 10),
            this.mat(0xe0b648, { emissive: 0x8f6514, emissiveIntensity: 0.18, roughness: 0.38, metalness: 0.45 }),
            false,
            false
          );
          marker.rotation.x = Math.PI * 0.5;
          marker.position.set(0, 3.84, 2.28);
          marker.userData.bobbingMarker = true;
          marker.userData.baseY = 3.84;
          group.add(marker);

          const npc = this.createShopNPC(type);
          npc.root.position.set(0, baseTop, 0.92);
          group.add(npc.root);

          return { group, npc, smokePuffs, animatedGlows };
        },

