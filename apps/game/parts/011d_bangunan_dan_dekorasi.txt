        createHouse(width = 8.0, depth = 7.0, height = 5.0, roofColor = CONFIG.palette.roofRed) {
          const group = new THREE.Group();
          const wallMat = this.mat(CONFIG.palette.plasterCream);
          const stoneMat = this.mat(CONFIG.palette.castleStoneDark);
          const timberMat = this.mat(CONFIG.palette.timber);
          const timberDark = this.mat(CONFIG.palette.timberDark);
          const roofMat = this.mat(roofColor);
          const ridgeMat = this.mat(CONFIG.palette.roofDark);
          const winMat = this.mat(CONFIG.palette.windowBlue, { roughness: 0.38, emissive: 0x162b4a, emissiveIntensity: 0.18 });
          const interiorMat = this.mat(0x9a8060);
          const interiorDark = this.mat(0x49372a);
          const rugMat = this.mat(0x8f3f35);
          const metalMat = this.mat(0x353b43, { metalness: 0.62, roughness: 0.42 });
          const bodyTop = 0.25;
          const wallH = Math.max(2.6, height - bodyTop);
          const halfW = width * 0.5, halfD = depth * 0.5;
          const doorW = 1.55, doorH = 2.35, wallT = 0.34;

          const plinth = this.makeMesh(new THREE.BoxGeometry(width + 0.3, 1.15, depth + 0.3), stoneMat);
          plinth.position.y = -0.325;
          group.add(plinth);

          // Lantai interior yang dapat diinjak.
          const floor = this.makeMesh(new THREE.BoxGeometry(width - 0.12, 0.16, depth - 0.12), interiorMat);
          floor.position.set(0, 0.18, 0);
          group.add(floor);
          const rug = this.makeMesh(new THREE.BoxGeometry(width * 0.43, 0.035, depth * 0.34), rugMat);
          rug.position.set(-width * 0.12, 0.285, -0.02);
          group.add(rug);

          // Empat dinding terpisah. Dinding depan menyisakan bukaan pintu.
          const addWall = (w, h, d, x, y, z, material = wallMat) => {
            const mesh = this.makeMesh(new THREE.BoxGeometry(w, h, d), material);
            mesh.position.set(x, y, z);
            group.add(mesh);
            return mesh;
          };
          const wallY = bodyTop + wallH * 0.5;
          const sideW = (width - doorW) * 0.5;
          addWall(sideW, wallH, wallT, -(doorW + sideW) * 0.5, wallY, halfD, wallMat);
          addWall(sideW, wallH, wallT,  (doorW + sideW) * 0.5, wallY, halfD, wallMat);
          addWall(width, wallH, wallT, 0, wallY, -halfD, wallMat);
          addWall(wallT, wallH, depth, -halfW, wallY, 0, wallMat);
          addWall(wallT, wallH, depth, halfW, wallY, 0, wallMat);
          // Ambang di atas pintu.
          addWall(doorW + 0.12, wallH - doorH, wallT, 0, bodyTop + doorH + (wallH - doorH) * 0.5, halfD, wallMat);

          const postGeom = new THREE.BoxGeometry(0.24, wallH + 0.08, 0.24);
          for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
              const post = this.makeMesh(postGeom, timberMat);
              post.position.set(sx * halfW, wallY, sz * halfD);
              group.add(post);
            }
          }
          const midBeam = this.makeMesh(new THREE.BoxGeometry(width + 0.22, 0.18, depth + 0.22), timberMat);
          midBeam.position.y = bodyTop + wallH * 0.52;
          const topBeam = this.makeMesh(new THREE.BoxGeometry(width + 0.24, 0.2, depth + 0.24), timberDark);
          topBeam.position.y = bodyTop + wallH;
          group.add(midBeam, topBeam);

          // Pintu berengsel dengan pegangan, dapat diputar saat interaksi.
          const jambL = this.makeMesh(new THREE.BoxGeometry(0.13, doorH + 0.12, 0.20), timberDark);
          jambL.position.set(-doorW * 0.5 - 0.02, bodyTop + doorH * 0.5, halfD + 0.035);
          const jambR = jambL.clone();
          jambR.position.x = doorW * 0.5 + 0.02;
          const lintel = this.makeMesh(new THREE.BoxGeometry(doorW + 0.16, 0.14, 0.20), timberDark);
          lintel.position.set(0, bodyTop + doorH + 0.04, halfD + 0.035);
          group.add(jambL, jambR, lintel);
          const doorPivot = new THREE.Group();
          doorPivot.position.set(-doorW * 0.5, bodyTop + 0.04, halfD + 0.13);
          const door = this.makeMesh(new THREE.BoxGeometry(doorW - 0.12, doorH - 0.12, 0.12), this.mat(0x634124));
          door.position.set((doorW - 0.12) * 0.5, (doorH - 0.12) * 0.5, 0);
          const doorInset = this.makeMesh(new THREE.BoxGeometry(0.62, 1.20, 0.035), timberDark, false, false);
          doorInset.position.set((doorW - 0.12) * 0.5, 0.94, 0.075);
          const knob = this.makeMesh(new THREE.SphereGeometry(0.065, 8, 6), this.mat(CONFIG.palette.gold, { metalness: 0.7 }), false, false);
          knob.position.set(doorW - 0.25, 0.94, 0.11);
          doorPivot.add(door, doorInset, knob);
          group.add(doorPivot);
          const doorstep = this.makeMesh(new THREE.BoxGeometry(1.42, 0.18, 0.55), stoneMat);
          doorstep.position.set(0, 0.14, halfD + 0.25);
          group.add(doorstep);

          const addWindow = (wx, wy, wz, rotY) => {
            const wg = new THREE.Group();
            wg.position.set(wx, wy, wz);
            wg.rotation.y = rotY;
            const frame = this.makeMesh(new THREE.BoxGeometry(0.86, 0.86, 0.14), timberDark);
            const glass = this.makeMesh(new THREE.BoxGeometry(0.66, 0.66, 0.16), winMat, false, false);
            const barV = this.makeMesh(new THREE.BoxGeometry(0.07, 0.68, 0.18), timberDark, false, false);
            const barH = this.makeMesh(new THREE.BoxGeometry(0.68, 0.07, 0.18), timberDark, false, false);
            const sill = this.makeMesh(new THREE.BoxGeometry(0.98, 0.1, 0.22), timberMat);
            sill.position.y = -0.44;
            wg.add(frame, glass, barV, barH, sill);
            group.add(wg);
          };
          const winY = bodyTop + wallH * 0.66;
          addWindow(-width * 0.28, winY, halfD + 0.02, 0);
          addWindow(width * 0.28, winY, halfD + 0.02, 0);
          addWindow(-width * 0.26, winY, -halfD - 0.02, Math.PI);
          addWindow(width * 0.26, winY, -halfD - 0.02, Math.PI);
          addWindow(-halfW - 0.02, bodyTop + wallH * 0.45, 0, -Math.PI * 0.5);
          addWindow(halfW + 0.02, bodyTop + wallH * 0.45, 0, Math.PI * 0.5);

          // Furnitur interior low-poly: meja, kursi, rak, tempat tidur, dan lampu.
          const furniture = new THREE.Group();
          const tableTop = this.makeMesh(new THREE.BoxGeometry(1.18, 0.14, 0.78), timberMat);
          tableTop.position.set(-width * 0.22, 0.92, -depth * 0.18);
          furniture.add(tableTop);
          for (const sx of [-0.46, 0.46]) for (const sz of [-0.27, 0.27]) {
            const leg = this.makeMesh(new THREE.BoxGeometry(0.10, 0.68, 0.10), timberDark);
            leg.position.set(-width * 0.22 + sx, 0.53, -depth * 0.18 + sz);
            furniture.add(leg);
          }
          const bedBase = this.makeMesh(new THREE.BoxGeometry(1.12, 0.42, 1.75), timberDark);
          bedBase.position.set(width * 0.25, 0.49, -depth * 0.22);
          const mattress = this.makeMesh(new THREE.BoxGeometry(1.05, 0.20, 1.65), this.mat(0xb8b0a0));
          mattress.position.set(width * 0.25, 0.79, -depth * 0.22);
          const pillow = this.makeMesh(new THREE.BoxGeometry(0.72, 0.14, 0.36), this.mat(0xe5dfd0));
          pillow.position.set(width * 0.25, 0.91, -depth * 0.72);
          furniture.add(bedBase, mattress, pillow);
          const shelf = this.makeMesh(new THREE.BoxGeometry(0.32, 1.35, 1.05), timberDark);
          shelf.position.set(-halfW + 0.38, 0.94, -depth * 0.20);
          furniture.add(shelf);
          for (let sy = 0.55; sy <= 1.35; sy += 0.4) {
            const plank = this.makeMesh(new THREE.BoxGeometry(0.38, 0.07, 1.12), timberMat);
            plank.position.set(-halfW + 0.38, sy, -depth * 0.20);
            furniture.add(plank);
          }
          const fireplace = this.makeMesh(new THREE.BoxGeometry(0.95, 1.35, 0.30), stoneMat);
          fireplace.position.set(0, 0.88, -halfD + 0.32);
          const fireGlow = this.makeMesh(new THREE.OctahedronGeometry(0.22, 1), this.mat(0xff8a32, { emissive: 0xff4a12, emissiveIntensity: 0.8 }), false, false);
          fireGlow.position.set(0, 0.70, -halfD + 0.52);
          furniture.add(fireplace, fireGlow);
          const ceilingLamp = this.makeMesh(new THREE.OctahedronGeometry(0.13, 1), this.mat(0xffd27a, { emissive: 0xffb347, emissiveIntensity: 0.9 }), false, false);
          ceilingLamp.position.set(0, bodyTop + wallH - 0.32, 0);
          furniture.add(ceilingLamp);
          group.add(furniture);
          const interiorLight = new THREE.PointLight(0xffc878, 1.15, Math.max(width, depth) * 1.65, 2);
          interiorLight.position.set(0, bodyTop + wallH - 0.55, 0);
          group.add(interiorLight);

          const wallTopY = bodyTop + wallH;
          const roofHeight = Math.max(1.85, depth * 0.46);
          const slopeLen = Math.hypot(halfD, roofHeight) + 0.5;
          const slopeAngle = Math.atan2(roofHeight, halfD);
          const roofGroup = new THREE.Group();
          const slabGeom = new THREE.BoxGeometry(width + 0.72, 0.22, slopeLen);
          const slopeF = this.makeMesh(slabGeom, roofMat);
          slopeF.position.set(0, wallTopY + roofHeight * 0.48, halfD * 0.52);
          slopeF.rotation.x = slopeAngle;
          const slopeB = this.makeMesh(slabGeom, roofMat);
          slopeB.position.set(0, wallTopY + roofHeight * 0.48, -halfD * 0.52);
          slopeB.rotation.x = -slopeAngle;
          const ridge = this.makeMesh(new THREE.BoxGeometry(width + 0.78, 0.24, 0.28), ridgeMat);
          ridge.position.y = wallTopY + roofHeight + 0.04;
          roofGroup.add(slopeF, slopeB, ridge);

          const gableShape = new THREE.Shape();
          gableShape.moveTo(-halfD, 0);
          gableShape.lineTo(halfD, 0);
          gableShape.lineTo(0, roofHeight);
          gableShape.closePath();
          const gableGeom = new THREE.ExtrudeGeometry(gableShape, { depth: 0.24, bevelEnabled: false });
          const gableL = this.makeMesh(gableGeom, wallMat);
          gableL.rotation.y = Math.PI * 0.5;
          gableL.position.set(-halfW, wallTopY - 0.04, 0);
          const gableR = gableL.clone();
          gableR.position.x = halfW - 0.24;
          roofGroup.add(gableL, gableR);
          const chimney = this.makeMesh(new THREE.BoxGeometry(0.68, 2.2, 0.68), stoneMat);
          chimney.position.set(width * 0.28, wallTopY + roofHeight * 0.85, -depth * 0.2);
          const chimCap = this.makeMesh(new THREE.BoxGeometry(0.86, 0.18, 0.86), this.mat(CONFIG.palette.castleStone));
          chimCap.position.set(width * 0.28, wallTopY + roofHeight * 0.85 + 1.12, -depth * 0.2);
          roofGroup.add(chimney, chimCap);
          group.add(roofGroup);

          group.userData.houseData = {
            width, depth, wallH, bodyTop, doorPivot, roofGroup,
            doorOpen: false,
            wallColliders: [
              { x: -(doorW + sideW) * 0.5, z: halfD, w: sideW, d: wallT },
              { x:  (doorW + sideW) * 0.5, z: halfD, w: sideW, d: wallT },
              { x: 0, z: -halfD, w: width, d: wallT },
              { x: -halfW, z: 0, w: wallT, d: depth },
              { x: halfW, z: 0, w: wallT, d: depth }
            ],
            doorCollider: { x: 0, z: halfD, w: doorW - 0.08, d: 0.20 },
            obstacleRefs: []
          };
          return group;
        },

        createChapel() {
          const group = this.createHouse(7.2, 5.2, 4.4, CONFIG.palette.roofRed);
          const wallMat = this.mat(CONFIG.palette.plasterCream);
          const spireMat = this.mat(CONFIG.palette.roofRed);
          const goldMat = this.mat(CONFIG.palette.gold, { metalness: 0.7, roughness: 0.3 });

          const tower = this.makeMesh(new THREE.BoxGeometry(3.2, 6.2, 3.2), wallMat);
          tower.position.set(-2.4, 6.6, 0);
          const trim = this.makeMesh(new THREE.BoxGeometry(3.55, 0.28, 3.55), this.mat(CONFIG.palette.castleStoneDark));
          trim.position.set(-2.4, 9.75, 0);
          const spire = this.makeMesh(new THREE.ConeGeometry(2.55, 5.4, 4), spireMat);
          spire.position.set(-2.4, 12.55, 0);
          spire.rotation.y = Math.PI * 0.25;
          const crossV = this.makeMesh(new THREE.BoxGeometry(0.14, 1.0, 0.14), goldMat);
          crossV.position.set(-2.4, 15.6, 0);
          const crossH = this.makeMesh(new THREE.BoxGeometry(0.56, 0.14, 0.14), goldMat);
          crossH.position.set(-2.4, 15.72, 0);

          group.add(tower, trim, spire, crossV, crossH);
          return group;
        },

        createCastle() {
          const group = new THREE.Group();
          const stoneMat = this.mat(CONFIG.palette.castleStone, { roughness: 0.9 });
          const stoneDarkMat = this.mat(CONFIG.palette.castleStoneDark, { roughness: 0.92 });
          const roofRedMat = this.mat(CONFIG.palette.roofRed, { roughness: 0.78 });
          const roofOrangeMat = this.mat(CONFIG.palette.roofOrange, { roughness: 0.78 });
          const flagMat = this.mat(CONFIG.palette.castleFlag, { roughness: 0.72 });
          const timberMat = this.mat(CONFIG.palette.timberDark);
          const winMat = this.mat(CONFIG.palette.windowBlue, { roughness: 0.35, emissive: 0x162b4a, emissiveIntensity: 0.3 });

          const flags = [];
          const addTower = (tx, tz, radius, height, roofMat) => {
            const tower = this.makeMesh(new THREE.CylinderGeometry(radius, radius * 1.08, height, 8), stoneMat);
            tower.position.set(tx, height * 0.5, tz);
            const rim = this.makeMesh(new THREE.CylinderGeometry(radius * 1.18, radius * 1.1, 0.75, 8), stoneDarkMat);
            rim.position.set(tx, height + 0.25, tz);
            const spire = this.makeMesh(new THREE.ConeGeometry(radius * 1.36, radius * 2.35, 8), roofMat);
            spire.position.set(tx, height + 0.62 + radius * 1.15, tz);

            const poleY = height + 0.62 + radius * 2.3;
            const pole = this.makeMesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 5), timberMat, false, false);
            pole.position.set(tx, poleY + 0.95, tz);
            const flagPivot = new THREE.Group();
            flagPivot.position.set(tx, poleY + 1.75, tz);
            const cloth = this.makeMesh(new THREE.BoxGeometry(1.55, 0.65, 0.08), flagMat, false, false);
            cloth.position.set(0.78, 0, 0);
            flagPivot.add(cloth);
            flags.push(flagPivot);

            group.add(tower, rim, spire, pole, flagPivot);
          };

          const base = this.makeMesh(new THREE.BoxGeometry(20, 4.4, 15), stoneDarkMat);
          base.position.set(0, -0.6, 0);
          group.add(base);
          const keep = this.makeMesh(new THREE.BoxGeometry(12.2, 9.2, 8.8), stoneMat);
          keep.position.set(0, 6.2, -0.8);
          group.add(keep);
          const frontWall = this.makeMesh(new THREE.BoxGeometry(16.8, 5.2, 1.4), stoneMat);
          frontWall.position.set(0, 3.8, 5.8);
          group.add(frontWall);

          for (let i = -7; i <= 7; i += 2) {
            const merlon = this.makeMesh(new THREE.BoxGeometry(1.1, 0.95, 1.5), stoneDarkMat);
            merlon.position.set(i, 6.85, 5.8);
            group.add(merlon);
          }

          const gate = this.makeMesh(new THREE.BoxGeometry(3.2, 3.6, 0.45), timberMat);
          gate.position.set(0, 3.0, 6.45);
          group.add(gate);
          for (let wx = -4; wx <= 4; wx += 2) {
            const w = this.makeMesh(new THREE.BoxGeometry(0.65, 1.35, 0.25), winMat, false, false);
            w.position.set(wx, 8.1, 3.62);
            group.add(w);
          }

          addTower(-6.2, -3.4, 1.95, 13.8, roofRedMat);
          addTower(6.2, -3.4, 1.95, 13.8, roofRedMat);
          addTower(-5.8, 3.6, 1.85, 12.6, roofOrangeMat);
          addTower(5.8, 3.6, 1.85, 12.6, roofOrangeMat);
          addTower(-8.8, 5.8, 1.7, 7.6, stoneDarkMat);
          addTower(8.8, 5.8, 1.7, 7.6, stoneDarkMat);

          group.userData.flags = flags;
          return group;
        },

        createWell() {
          const group = new THREE.Group();
          const stone = this.mat(CONFIG.palette.castleStoneDark);
          const timber = this.mat(CONFIG.palette.timber);
          const roof = this.mat(CONFIG.palette.roofOrange);
          const wall = this.makeMesh(new THREE.CylinderGeometry(1.25, 1.32, 1.1, 8), stone);
          wall.position.y = 0.55;

          const waterMat = new THREE.ShaderMaterial({
            uniforms: { uTime: SHADER_UNIFORMS.uTime },
            vertexShader: `
              uniform float uTime;
              varying vec2 vUv;
              void main() {
                vUv = uv;
                vec3 p = position;
                float r = length(p.xz);
                p.y += sin(r * 10.0 - uTime * 3.2) * 0.018;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
              }
            `,
            fragmentShader: `
              uniform float uTime;
              varying vec2 vUv;
              void main() {
                vec2 c = (vUv - 0.5) * 2.0;
                float r = length(c);
                float ripple = 0.5 + 0.5 * sin(r * 18.0 - uTime * 3.8);
                float caustic = sin(c.x * 11.0 + uTime * 1.8) * sin(c.y * 11.0 - uTime * 1.5);
                caustic = smoothstep(0.45, 0.92, caustic);
                vec3 deepCol = vec3(0.08, 0.36, 0.58);
                vec3 shallowCol = vec3(0.24, 0.66, 0.88);
                vec3 col = mix(shallowCol, deepCol, smoothstep(0.1, 0.95, r));
                col += vec3(0.45, 0.72, 0.92) * (caustic * 0.38 + ripple * 0.14);
                gl_FragColor = vec4(col, 1.0);
              }
            `,
            side: THREE.FrontSide
          });
          const water = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.14, 16), waterMat);
          water.position.y = 0.95;
          const postL = this.makeMesh(new THREE.BoxGeometry(0.18, 2.4, 0.18), timber);
          postL.position.set(1.1, 1.8, 0);
          const postR = postL.clone();
          postR.position.x = -1.1;
          const roofCone = this.makeMesh(new THREE.ConeGeometry(1.95, 1.25, 4), roof);
          roofCone.rotation.y = Math.PI * 0.25;
          roofCone.position.y = 3.3;
          group.add(wall, water, postL, postR, roofCone);
          return group;
        },

        createLamppost() {
          const group = new THREE.Group();
          const wood = this.mat(CONFIG.palette.timber);
          const post = this.makeMesh(new THREE.BoxGeometry(0.18, 3.4, 0.18), wood);
          post.position.y = 1.7;
          const arm = this.makeMesh(new THREE.BoxGeometry(0.95, 0.14, 0.14), wood);
          arm.position.set(0.4, 3.25, 0);
          const lantern = this.makeMesh(new THREE.OctahedronGeometry(0.22, 0), this.mat(0xf2c96b, { emissive: 0xd48e22, emissiveIntensity: 0.32 }), false, false);
          lantern.position.set(0.78, 2.95, 0);
          group.add(post, arm, lantern);
          return group;
        },

        createFenceSegment(length = 4.0) {
          const group = new THREE.Group();
          const wood = this.mat(0x9a734f);
          const postL = this.makeMesh(new THREE.BoxGeometry(0.22, 1.2, 0.22), wood);
          postL.position.set(-length * 0.5, 0.55, 0);
          const postR = postL.clone();
          postR.position.x = length * 0.5;
          const railTop = this.makeMesh(new THREE.BoxGeometry(length + 0.1, 0.14, 0.12), wood);
          railTop.position.set(0, 0.88, 0);
          railTop.rotation.z = 0.03;
          const railBot = this.makeMesh(new THREE.BoxGeometry(length + 0.1, 0.14, 0.12), wood);
          railBot.position.set(0, 0.44, 0);
          railBot.rotation.z = -0.025;
          group.add(postL, postR, railTop, railBot);
          return group;
        },

        disposeAllCachedMaterials() {
          this._matCache.forEach((m) => m.dispose());
          this._matCache.clear();
          if (this._contactShadowGeom) {
            this._contactShadowGeom.dispose();
            this._contactShadowGeom = null;
          }
          if (this._contactShadowMat) {
            this._contactShadowMat.dispose();
            this._contactShadowMat = null;
          }
        }
      };

