_createChunkTerrain(xMin, zMin, size, mat) {
          // Blok tengah 1 m per petak (parit & jalan rapi), luar 2 m. Sambungan di |64| rata.
          const inner = Math.abs(xMin + size * 0.5) < 64 && Math.abs(zMin + size * 0.5) < 64;
          const seg = inner ? 32 : 16;
          const geom = new THREE.PlaneGeometry(size, size, seg, seg);
          geom.rotateX(-Math.PI * 0.5);
          geom.translate(xMin + size * 0.5, 0, zMin + size * 0.5);
          const pos = geom.attributes.position;
          const colors = new Float32Array(pos.count * 3);
          const col = new THREE.Color();
          const M = MAP_CONFIG.moat, F = MAP_CONFIG.fountain, P = CONFIG.palette;
          let minY = Infinity, maxY = -Infinity;

          for (let i = 0; i < pos.count; i++) {
            const wx = pos.getX(i), wz = pos.getZ(i), wy = getTerrainHeight(wx, wz);
            pos.setY(i, wy);
            if (wy < minY) minY = wy;
            if (wy > maxY) maxY = wy;
            const edge = Math.max(Math.abs(wx), Math.abs(wz)), r = octDist(wx, wz);

            if (wy > 17 || edge > 118) col.setHex(P.mountain);
            else if (r > M.inner && r < M.outer) col.setHex(Math.min(r - M.inner, M.outer - r) < M.bank ? 0x9a8a68 : 0x4a5250);
            else if (distXZ(wx, wz, F.x, F.z) < F.pavingRadius) col.setHex(P.plazaStone);
            else if (isOnPath(wx, wz)) col.setHex(P.dirtRoad);
            else if (r < MAP_CONFIG.walls.apothem) col.setHex(P.grassWarm);
            else col.setHex(Math.sin(wx * 0.14) * Math.cos(wz * 0.14) > 0.25 ? P.grassMain : P.grassAlt);

            colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
          }

          geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
          geom.computeVertexNormals();
          const mesh = new THREE.Mesh(geom, mat);
          mesh.receiveShadow = true;
          this._sharedGeoms.push(geom);
          return { mesh, minY, maxY };
        }

        _getChunkAt(x, z) {
          const { halfSize, chunkSize, chunksPerSide } = CONFIG.world;
          const cx = clamp(Math.floor((x + halfSize) / chunkSize), 0, chunksPerSide - 1);
          const cz = clamp(Math.floor((z + halfSize) / chunkSize), 0, chunksPerSide - 1);
          return this.chunks[cz * chunksPerSide + cx];
        }

        _isOnRoadOrPlaza(x, z, pad = 0) {
          const main = Math.abs(x) < 3.2 + pad && z > 24 && z < 67;
          const cross = Math.abs(z - 25) < 2.6 + pad && Math.abs(x) < 28;
          const north = Math.abs(z + 23) < 2.3 + pad && Math.abs(x) < 42;
          const west = Math.abs(x + 23) < 2.2 + pad && z > -24 && z < 27;
          const east = Math.abs(x - 23) < 2.2 + pad && z > -24 && z < 27;
          return main || cross || north || west || east || distXZ(x, z, 0, 27) < 8.5 + pad;
        }

        _isBlockedForNature(x, z) {
          if (this._isOnRoadOrPlaza(x, z, 2)) return true;
          if (Math.max(Math.abs(x), Math.abs(z)) > 46 || distXZ(x, z, 0, 0) < 16) return true;
          for (const h of MAP_CONFIG.village.houses) if (distXZ(x, z, h.x, h.z) < 7.5) return true;
          if (distXZ(x, z, MAP_CONFIG.village.shops.bram.x, MAP_CONFIG.village.shops.bram.z) < 7) return true;
          if (distXZ(x, z, MAP_CONFIG.village.shops.lyra.x, MAP_CONFIG.village.shops.lyra.z) < 7) return true;
          return false;
        }

        _placeVillageAndCastle() {
          const addToChunk = (obj, x, z, rotY = 0, collisionRadius = 0, yOffset = 0, disableSmallShadows = false) => {
            const ch = this._getChunkAt(x, z);
            const y = getTerrainHeight(x, z) + yOffset;
            obj.position.set(x, y, z);
            obj.rotation.y = rotY;
            if (disableSmallShadows) {
              obj.traverse((child) => {
                if (child.isMesh) child.castShadow = false;
              });
            }
            ch.group.add(obj);
            ch.propWeight += 2;
            ch.box.union(new THREE.Box3().setFromObject(obj));

            if (obj.userData && obj.userData.houseData) {
              const data = obj.userData.houseData;
              // Matikan PointLight interior saat awal agar shader GPU ringan ketika kamera menghadap desa
              obj.traverse((child) => {
                if (child.isPointLight) child.visible = Boolean(data.doorOpen);
              });
              const toWorldAABB = (rect) => {
                const pts = [
                  new THREE.Vector3(rect.x - rect.w * 0.5, 0, rect.z - rect.d * 0.5),
                  new THREE.Vector3(rect.x + rect.w * 0.5, 0, rect.z - rect.d * 0.5),
                  new THREE.Vector3(rect.x - rect.w * 0.5, 0, rect.z + rect.d * 0.5),
                  new THREE.Vector3(rect.x + rect.w * 0.5, 0, rect.z + rect.d * 0.5)
                ].map((v) => obj.localToWorld(v));
                const xs = pts.map((v) => v.x), zs = pts.map((v) => v.z);
                return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
              };
              data.wallColliders.forEach((rect) => {
                const obstacle = toWorldAABB(rect);
                this.obstacles.push(obstacle);
                data.obstacleRefs.push(obstacle);
              });
              data.doorObstacle = toWorldAABB(data.doorCollider);
              this.obstacles.push(data.doorObstacle);
              data.obstacleRefs.push(data.doorObstacle);
              data.doorWorldPosition = obj.localToWorld(new THREE.Vector3(0, 0, data.depth * 0.5 + 1));
              data.root = obj;
              this.houses.push(data);
            } else if (collisionRadius > 0) {
              const half = collisionRadius * 0.72;
              this.obstacles.push({ minX: x - half, maxX: x + half, minZ: z - half, maxZ: z + half });
            }
          };

          // Landmark kastil dipisahkan dari chunk agar tidak menghilang saat chunk kecil dicull.
          const landmark = new THREE.Group();
          landmark.name = 'ValoriaCastleLandmark';
          const castle = LowPolyFactory.createCastle();
          castle.scale.setScalar(1.48);
          castle.position.set(0, getTerrainHeight(0, 0), 0);
          landmark.add(castle);
          this.scene.add(landmark);
          this.castleFlags = castle.userData.flags || [];
          // Collider keep dipisah menjadi tiga sisi agar akses gerbang depan tetap terbuka.
          this.obstacles.push(
            { minX: -10.2, maxX: -2.0, minZ: -7.6, maxZ: 7.6 },
            { minX: 2.0, maxX: 10.2, minZ: -7.6, maxZ: 7.6 },
            { minX: -2.0, maxX: 2.0, minZ: -7.6, maxZ: -2.0 }
          );

          const wallCfg = MAP_CONFIG.castle.wall;
          const wallMat = new THREE.MeshStandardMaterial({ color: CONFIG.palette.castleStone, roughness: 0.92, flatShading: true });
          const capMat = new THREE.MeshStandardMaterial({ color: CONFIG.palette.castleStoneDark, roughness: 0.9, flatShading: true });
          const towerMat = wallMat;
          const wallRoot = new THREE.Group();
          wallRoot.name = 'ValoriaPerimeterWalls';

          // Kumpulan matriks merlon untuk digabung menjadi satu InstancedMesh (1 draw call)
          const merlonMatrices = [];
          const merlonDummy = new THREE.Object3D();

          const addWall = (cx, cz, length, alongX) => {
            const wy = getTerrainHeight(cx, cz);
            const geom = new THREE.BoxGeometry(alongX ? length : wallCfg.thickness, wallCfg.height, alongX ? wallCfg.thickness : length);
            const mesh = new THREE.Mesh(geom, wallMat);
            mesh.position.set(cx, wy + wallCfg.height * 0.5, cz);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            wallRoot.add(mesh);

            const capCount = Math.max(2, Math.floor(length / 2.4));
            for (let i = 0; i < capCount; i++) {
              const t = capCount === 1 ? 0 : (i / (capCount - 1) - 0.5) * length;
              merlonDummy.position.set(cx + (alongX ? t : 0), wy + wallCfg.height + 0.35, cz + (alongX ? 0 : t));
              merlonDummy.rotation.set(0, alongX ? 0 : Math.PI * 0.5, 0);
              merlonDummy.scale.set(1, 1, 1);
              merlonDummy.updateMatrix();
              merlonMatrices.push(merlonDummy.matrix.clone());
            }

            // AABB collider for each straight wall segment.
            if (alongX) this.obstacles.push({ minX: cx - length * 0.5, maxX: cx + length * 0.5, minZ: cz - wallCfg.thickness * 0.5, maxZ: cz + wallCfg.thickness * 0.5 });
            else this.obstacles.push({ minX: cx - wallCfg.thickness * 0.5, maxX: cx + wallCfg.thickness * 0.5, minZ: cz - length * 0.5, maxZ: cz + length * 0.5 });
          };

          // Tembok utara, barat, timur, dan sisi selatan yang terbelah untuk gerbang.
          addWall(0, wallCfg.north, wallCfg.east - wallCfg.west, true);
          addWall(wallCfg.west, 0, wallCfg.south - wallCfg.north, false);
          addWall(wallCfg.east, 0, wallCfg.south - wallCfg.north, false);
          const sideLen = (wallCfg.east - wallCfg.west - MAP_CONFIG.castle.gate.width) * 0.5;
          addWall(-(MAP_CONFIG.castle.gate.width * 0.5 + sideLen * 0.5), wallCfg.south, sideLen, true);
          addWall((MAP_CONFIG.castle.gate.width * 0.5 + sideLen * 0.5), wallCfg.south, sideLen, true);

          if (merlonMatrices.length > 0) {
            const merlonGeom = new THREE.BoxGeometry(1.05, 0.9, wallCfg.thickness + 0.25);
            const merlonInstanced = new THREE.InstancedMesh(merlonGeom, capMat, merlonMatrices.length);
            merlonInstanced.castShadow = false;
            merlonInstanced.receiveShadow = false;
            for (let i = 0; i < merlonMatrices.length; i++) {
              merlonInstanced.setMatrixAt(i, merlonMatrices[i]);
            }
            merlonInstanced.instanceMatrix.needsUpdate = true;
            wallRoot.add(merlonInstanced);
            this._sharedGeoms.push(merlonGeom);
          }

          // Empat menara sudut.
          MAP_CONFIG.castle.tower.positions = [
            [wallCfg.west, wallCfg.north], [wallCfg.east, wallCfg.north],
            [wallCfg.west, wallCfg.south], [wallCfg.east, wallCfg.south]
          ];
          const roofOrangeMat = new THREE.MeshStandardMaterial({ color: CONFIG.palette.roofOrange, roughness: 0.82, flatShading: true });
          const sharedTowerGeom = new THREE.CylinderGeometry(MAP_CONFIG.castle.tower.radius, MAP_CONFIG.castle.tower.radius * 1.08, MAP_CONFIG.castle.tower.height, 10);
          const sharedRoofGeom = new THREE.ConeGeometry(5.0, 5.8, 8);
          const sharedRimGeom = new THREE.CylinderGeometry(4.8, 4.4, 0.65, 10);
          this._sharedGeoms.push(sharedTowerGeom, sharedRoofGeom, sharedRimGeom);

          MAP_CONFIG.castle.tower.positions.forEach(([x, z]) => {
            const ty = getTerrainHeight(x, z);
            const tower = new THREE.Mesh(sharedTowerGeom, towerMat);
            tower.position.set(x, ty + MAP_CONFIG.castle.tower.height * 0.5, z);
            tower.castShadow = true;
            tower.receiveShadow = true;
            wallRoot.add(tower);
            const roof = new THREE.Mesh(sharedRoofGeom, roofOrangeMat);
            roof.position.set(x, ty + MAP_CONFIG.castle.tower.height + 2.8, z);
            roof.castShadow = true;
            wallRoot.add(roof);
            const rim = new THREE.Mesh(sharedRimGeom, capMat);
            rim.position.set(x, ty + MAP_CONFIG.castle.tower.height + 0.25, z);
            wallRoot.add(rim);
            this.obstacles.push({ minX: x - 3.5, maxX: x + 3.5, minZ: z - 3.5, maxZ: z + 3.5 });
          });

          // Gatehouse: dua pilar dengan lintel, bukaan tetap kosong.
          const gate = MAP_CONFIG.castle.gate;
          const pillarGeom = new THREE.BoxGeometry(2.4, 7.2, 3.2);
          this._sharedGeoms.push(pillarGeom);
          [-1, 1].forEach((side) => {
            const pillar = new THREE.Mesh(pillarGeom, capMat);
            pillar.position.set(side * (gate.width * 0.5 + 1.2), 3.6, gate.z);
            wallRoot.add(pillar);
            this.obstacles.push({ minX: side < 0 ? -gate.width * 0.5 - 2.4 : gate.width * 0.5, maxX: side < 0 ? -gate.width * 0.5 : gate.width * 0.5 + 2.4, minZ: gate.z - 1.6, maxZ: gate.z + 1.6 });
          });
          const lintel = new THREE.Mesh(new THREE.BoxGeometry(gate.width + 4.8, 1.4, 3.2), capMat);
          lintel.position.set(0, 7.1, gate.z);
          wallRoot.add(lintel);

          // Parit air empat sisi. Bagian selatan terputus untuk jembatan.
          const moat = MAP_CONFIG.castle.moat;
          const waterMat = new THREE.MeshStandardMaterial({
            color: 0x3688b4, roughness: 0.24, metalness: 0.08,
            transparent: true, opacity: 0.82, flatShading: true
          });
          const waterY = -0.55;
          const waterRect = (cx, cz, sx, sz) => {
            const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), waterMat);
            mesh.rotation.x = -Math.PI / 2;
            mesh.position.set(cx, waterY, cz);
            mesh.receiveShadow = true;
            wallRoot.add(mesh);
          };
          const mid = (moat.inner + moat.outer) * 0.5;
          const width = moat.outer - moat.inner;
          waterRect(0, -mid, 2 * moat.outer, width);
          waterRect(-mid, 0, width, 2 * moat.inner);
          waterRect(mid, 0, width, 2 * moat.inner);
          const southHalf = (moat.outer - moat.bridgeWidth * 0.5) * 0.5;
          waterRect(-(moat.bridgeWidth * 0.5 + southHalf * 0.5), mid, southHalf, width);
          waterRect((moat.bridgeWidth * 0.5 + southHalf * 0.5), mid, southHalf, width);

          // Jembatan batu di gerbang selatan.
          const bridge = new THREE.Mesh(new THREE.BoxGeometry(moat.bridgeWidth, 0.75, moat.outer - wallCfg.south + 8), capMat);
          bridge.position.set(0, 0.06, (wallCfg.south + moat.outer) * 0.5);
          bridge.castShadow = true;
          bridge.receiveShadow = true;
          wallRoot.add(bridge);

          // Bendera Valoria di pilar gerbang.
          const flagPoleMat = new THREE.MeshStandardMaterial({ color: CONFIG.palette.timberDark, roughness: 0.9 });
          const flagMat = new THREE.MeshStandardMaterial({ color: CONFIG.palette.castleFlag, side: THREE.DoubleSide, roughness: 0.8 });
          [-1, 1].forEach((side) => {
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.2, 6), flagPoleMat);
            pole.position.set(side * 5.4, 10.2, gate.z);
            wallRoot.add(pole);
            const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.15), flagMat);
            cloth.position.set(side * 6.3, 11.0, gate.z);
            wallRoot.add(cloth);
          });

          this.scene.add(wallRoot);
          this._castleLandmark = landmark;
          this._castleWallRoot = wallRoot;

          // Desa mengitari kastil di dalam tembok.
          MAP_CONFIG.village.houses.forEach((h) => {
            const roof = CONFIG.palette[h.roof] || CONFIG.palette.roofRed;
            addToChunk(LowPolyFactory.createHouse(7.8, 6.8, 4.9, roof), h.x, h.z, h.rot, 2.8);
          });

          CONFIG.shops.forEach((shop) => {
            const built = LowPolyFactory.createShopHouse(shop.id);
            built.group.traverse((child) => {
              if (child.userData && (child.userData.bobbingMarker || child.userData.animatedGlow)) this.animatedObjects.push(child);
            });
            addToChunk(built.group, shop.x, shop.z, shop.rotY, shop.radius);
            if (built.npc) this.shopNPCs.push({ type: shop.id, rig: built.npc, baseYaw: 0, phase: shop.id === 'blacksmith' ? 0 : 1.7 });
            if (built.smokePuffs && built.smokePuffs.length) this.smokePuffs.push(...built.smokePuffs);
          });

          addToChunk(LowPolyFactory.createWell(), 0, 27, 0, 1.45);
          addToChunk(LowPolyFactory.createChapel(), 0, -28, Math.PI, 3.8);
          [[-5, 16], [5, 16], [-5, 37], [5, 37], [-34, 25], [34, 25]].forEach((p, idx) => {
            addToChunk(LowPolyFactory.createLamppost(), p[0], p[1], idx % 2 ? Math.PI : 0, 0.25, 0, true);
          });

          // Dua ladang kecil di sisi barat dan timur desa (shadow dimatikan agar ringan).
          MAP_CONFIG.village.fields.forEach((field) => {
            const x0 = field.x - field.width * 0.5, x1 = field.x + field.width * 0.5;
            const z0 = field.z - field.depth * 0.5, z1 = field.z + field.depth * 0.5;
            for (let x = x0; x <= x1; x += 3.2) {
              addToChunk(LowPolyFactory.createFenceSegment(3.2), x, z0, 0, 0, 0, true);
              addToChunk(LowPolyFactory.createFenceSegment(3.2), x, z1, 0, 0, 0, true);
            }
            for (let z = z0 + 3.2; z < z1; z += 3.2) {
              addToChunk(LowPolyFactory.createFenceSegment(3.2), x0, z, Math.PI * 0.5, 0, 0, true);
              addToChunk(LowPolyFactory.createFenceSegment(3.2), x1, z, Math.PI * 0.5, 0, 0, true);
            }
          });
        }

        resize() {
          const w = Math.max(1, window.innerWidth);
          const h = Math.max(1, window.innerHeight);
          this.camera.aspect = w / h;
          this.camera.updateProjectionMatrix();
          this.renderer.setSize(w, h, false);
        }

        updateCullingAndRender(playerPos, elapsedTime) {
          this.camera.updateMatrixWorld();
          this._projScreenMatrix.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
          this._frustum.setFromProjectionMatrix(this._projScreenMatrix);

          const { halfSize, chunkSize, chunksPerSide } = CONFIG.world;
          const pcx = clamp(Math.floor((playerPos.x + halfSize) / chunkSize), 0, chunksPerSide - 1);
          const pcz = clamp(Math.floor((playerPos.z + halfSize) / chunkSize), 0, chunksPerSide - 1);
          const activeR = CONFIG.render.activeChunkRadius;
          const farSq = CONFIG.render.farPlane * CONFIG.render.farPlane;

          let rendered = 0, culled = 0, activeChunks = 0;
          for (let i = 0; i < this.chunks.length; i++) {
            const ch = this.chunks[i];
            const outOfRadius = Math.abs(ch.cx - pcx) > activeR || Math.abs(ch.cz - pcz) > activeR;
            const c = this._closestPoint;
            ch.box.clampPoint(playerPos, c);
            const distSq = (c.x - playerPos.x) ** 2 + (c.z - playerPos.z) ** 2;
            const inFrustum = this._frustum.intersectsBox(ch.box);

            if (!outOfRadius && distSq <= farSq && inFrustum) {
              ch.group.visible = true; rendered += ch.propWeight; activeChunks++; this.stats.chunkStates[i] = 2;
            } else if (!outOfRadius && distSq <= farSq) {
              ch.group.visible = false; culled += ch.propWeight; this.stats.chunkStates[i] = 1;
            } else {
              ch.group.visible = false; culled += ch.propWeight; this.stats.chunkStates[i] = 0;
            }
          }

          if (this.sunLight) {
            this.sunLight.position.set(playerPos.x + 36, playerPos.y + 52, playerPos.z + 28);
            this.sunLight.target.position.set(playerPos.x, playerPos.y, playerPos.z);
            this.sunLight.target.updateMatrixWorld();
          }
          if (this.skyDome) this.skyDome.position.copy(this.camera.position);
          if (this.dustMotes && this.dustMotes.material.uniforms.uCenter) this.dustMotes.material.uniforms.uCenter.value.set(playerPos.x, playerPos.y + 3.2, playerPos.z);

          this.clouds.children.forEach((c) => { c.position.x += c.userData.speed * 0.015; if (c.position.x > 110) c.position.x = -110; });
          this.castleFlags.forEach((f, idx) => { f.rotation.y = Math.sin(elapsedTime * 3.1 + idx) * 0.25; });
          this.animatedObjects.forEach((obj) => {
            if (obj.userData.bobbingMarker) { obj.position.y = obj.userData.baseY + Math.sin(elapsedTime * 2.8) * 0.12; obj.rotation.z = elapsedTime * 1.4; }
            else if (obj.userData.animatedGlow) { const s = 0.94 + Math.sin(elapsedTime * 5.2) * 0.08; obj.scale.set(s, 0.94 + Math.cos(elapsedTime * 4.6) * 0.06, s); }
          });
          this.shopNPCs.forEach((entry) => {
            const p = entry.phase;
            entry.rig.bodyPivot.position.y = Math.sin(elapsedTime * 2.2 + p) * 0.024;
            entry.rig.headGroup.rotation.y = Math.sin(elapsedTime * 0.95 + p) * 0.14;
            if (entry.type === 'blacksmith') entry.rig.rightArm.rotation.x = -0.35 + Math.sin(elapsedTime * 3.2 + p) * 0.22;
            else entry.rig.rightArm.rotation.x = -0.58 + Math.sin(elapsedTime * 2.1 + p) * 0.10;
          });
          this.smokePuffs.forEach((s) => {
            const t = (elapsedTime * s.speed + s.phase) % 1;
            s.mesh.position.set(s.baseX + Math.sin(elapsedTime * 1.1 + s.phase * 6.2) * 0.28 * t + t * 0.48, s.baseY + t * 2.9, s.baseZ + Math.cos(elapsedTime * 0.9 + s.phase * 5.0) * 0.22 * t);
            s.mesh.scale.setScalar(0.45 + t * 1.25);
            s.mesh.material.opacity = (1 - t) * 0.34;
          });

          this.renderer.render(this.scene, this.camera);
          this.stats.rendered = rendered; this.stats.culled = culled; this.stats.activeChunks = activeChunks;
          this.stats.drawCalls = this.renderer.info.render.calls; this.stats.triangles = this.renderer.info.render.triangles;
        }

        dispose() {
          this._sharedGeoms.forEach((g) => g.dispose());
          if (this._sharedMats) this._sharedMats.forEach((m) => m.dispose());
          if (this._treeAssets) this._treeAssets.dispose();
          LowPolyFactory.disposeAllCachedMaterials();
          this.renderer.dispose();
        }
      }