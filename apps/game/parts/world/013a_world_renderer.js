      /* =======================================================================
         4. WorldRenderer — Scene, Lighting, Chunk Grid, Instancing & Culling
         ======================================================================= */
      class WorldRenderer {
        constructor(canvas) {
          this.canvas = canvas;
          this.scene = new THREE.Scene();
          this.scene.fog = new THREE.FogExp2(CONFIG.render.fogColor, CONFIG.render.fogDensity);

          this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: !MOBILE, alpha: false, powerPreference: 'high-performance' });
          this.renderer.setClearColor(CONFIG.render.fogColor, 1);
          this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MOBILE ? 1.25 : 2));
          this.renderer.shadowMap.enabled = true;
          this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
          this.renderer.outputEncoding = THREE.sRGBEncoding;
          this.renderer.toneMapping = THREE.LinearToneMapping;
          this.renderer.toneMappingExposure = 0.86;

          this.camera = new THREE.PerspectiveCamera(CONFIG.render.fov, 1, CONFIG.render.cameraNear, CONFIG.render.cameraFar);

          this.chunks = [];
          this.obstacles = [];
          this.houses = [];
          this.animatedObjects = [];
          this.shopNPCs = [];
          this.smokePuffs = [];
          this.castleFlags = [];
          this._frustum = new THREE.Frustum();
          this._projScreenMatrix = new THREE.Matrix4();
          this._closestPoint = new THREE.Vector3();
          this._sharedGeoms = [];

          this.stats = {
            rendered: 0,
            culled: 0,
            activeChunks: 0,
            totalChunks: CONFIG.world.chunksPerSide * CONFIG.world.chunksPerSide,
            drawCalls: 0,
            triangles: 0,
            chunkStates: new Uint8Array(CONFIG.world.chunksPerSide * CONFIG.world.chunksPerSide)
          };

          this._setupLightsAndSkyProps();
          this._setupSkyDome();
          this._setupDustMotes();
          this._buildWorldChunks();
          this.resize();
        }

        _setupLightsAndSkyProps() {
          const hemi = new THREE.HemisphereLight(0xcfe4f5, 0x4b6e36, 0.68);
          this.scene.add(hemi);
          const ambient = new THREE.AmbientLight(0xfff4df, 0.24);
          this.scene.add(ambient);

          this.sunLight = new THREE.DirectionalLight(0xffe9c2, 1.02);
          this.sunLight.position.set(36, 52, 28);
          this.sunLight.castShadow = true;
          this.sunLight.shadow.mapSize.set(CONFIG.render.shadowMapSize, CONFIG.render.shadowMapSize);
          const sr = CONFIG.render.shadowRange;
          this.sunLight.shadow.camera.left = -sr;
          this.sunLight.shadow.camera.right = sr;
          this.sunLight.shadow.camera.top = sr;
          this.sunLight.shadow.camera.bottom = -sr;
          this.sunLight.shadow.camera.near = 5;
          this.sunLight.shadow.camera.far = 140;
          this.sunLight.shadow.bias = -0.0004;
          this.sunLight.shadow.normalBias = 0.04;
          this.scene.add(this.sunLight);
          this.scene.add(this.sunLight.target);

          this.rimLight = new THREE.DirectionalLight(0x8ab8e6, 0.26);
          this.rimLight.position.set(-42, 28, -36);
          this.scene.add(this.rimLight);

          this.clouds = new THREE.Group();
          const cloudRand = createSeededRandom(2026);
          const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf0f3f7, flatShading: true, roughness: 0.98, fog: false });
          const puffGeom = new THREE.IcosahedronGeometry(1, 0);
          for (let i = 0; i < 14; i++) {
            const cluster = new THREE.Group();
            const bagian = [];
            const puffs = 3 + Math.floor(cloudRand() * 3);
            for (let p = 0; p < puffs; p++) {
              const puff = new THREE.Mesh(puffGeom, cloudMat);
              puff.scale.set(2.6 + cloudRand() * 2.8, 1.2 + cloudRand() * 1.1, 2.1 + cloudRand() * 2.2);
              puff.position.set((p - puffs * 0.5) * 2.7, (cloudRand() - 0.5) * 0.9, (cloudRand() - 0.5) * 1.8);
              puff.updateMatrix();
              bagian.push(puffGeom.clone().applyMatrix4(puff.matrix));
            }
            // Gabungkan gumpalan: 1 awan = 1 draw call
            const geo = new THREE.BufferGeometry();
            ['position', 'normal'].forEach((nama) => {
              const data = [];
              bagian.forEach((g) => g.attributes[nama].array.forEach((v) => data.push(v)));
              geo.setAttribute(nama, new THREE.Float32BufferAttribute(data, 3));
            });
            bagian.forEach((g) => g.dispose());
            geo.computeBoundingSphere();
            cluster.add(new THREE.Mesh(geo, cloudMat));
            cluster.position.set((cloudRand() - 0.5) * 190, 34 + cloudRand() * 14, (cloudRand() - 0.5) * 150);
            cluster.userData.speed = 0.75 + cloudRand() * 1.2;
            this.clouds.add(cluster);
          }
          this.scene.add(this.clouds);
        }

        _setupSkyDome() {
          const skyGeom = new THREE.SphereGeometry(104, 28, 18);
          const skyMat = new THREE.ShaderMaterial({
            uniforms: {
              uTime: SHADER_UNIFORMS.uTime,
              uSunDir: SHADER_UNIFORMS.uSunDir,
              uZenith: { value: new THREE.Color(0x3a76be) },
              uMidSky: { value: new THREE.Color(0x78ade0) },
              uHorizon: { value: new THREE.Color(CONFIG.render.fogColor) },
              uSunColor: { value: new THREE.Color(0xf5e2bc) }
            },
            vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
            fragmentShader: `
              uniform float uTime; uniform vec3 uSunDir, uZenith, uMidSky, uHorizon, uSunColor; varying vec3 vDir;
              void main() {
                vec3 d = normalize(vDir);
                float h = clamp(d.y, 0.0, 1.0);
                vec3 sky = mix(uHorizon, uMidSky, smoothstep(0.0, 0.34, h));
                sky = mix(sky, uZenith, smoothstep(0.28, 0.92, h));
                float sunAmt = max(0.0, dot(d, normalize(uSunDir)));
                sky += uSunColor * pow(max(sunAmt, 0.0001), 44.0) * 0.16;
                sky = mix(sky, vec3(0.97, 0.94, 0.84), smoothstep(0.9980, 0.9994, sunAmt) * 0.78);
                gl_FragColor = vec4(sky, 1.0);
              }
            `,
            side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false
          });
          this.skyDome = new THREE.Mesh(skyGeom, skyMat);
          this.skyDome.renderOrder = -10;
          this.skyDome.frustumCulled = false;
          this.scene.add(this.skyDome);
        }

        _setupDustMotes() {
          const count = 200;
          const rand = createSeededRandom(9001);
          const positions = new Float32Array(count * 3);
          const sizes = new Float32Array(count);
          const phases = new Float32Array(count);
          for (let i = 0; i < count; i++) {
            positions[i * 3] = (rand() - 0.5) * 42;
            positions[i * 3 + 1] = rand() * 11;
            positions[i * 3 + 2] = (rand() - 0.5) * 42;
            sizes[i] = 1.4 + rand() * 2.2;
            phases[i] = rand() * Math.PI * 2;
          }
          const geom = new THREE.BufferGeometry();
          geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
          geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
          geom.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
          const mat = new THREE.ShaderMaterial({
            uniforms: { uTime: SHADER_UNIFORMS.uTime, uCenter: { value: new THREE.Vector3(0, 3.5, 16) } },
            vertexShader: `
              uniform float uTime; uniform vec3 uCenter; attribute float aSize, aPhase; varying float vAlpha;
              void main() {
                vec3 boxSize = vec3(42.0, 11.0, 42.0);
                vec3 drift = vec3(sin(uTime * 0.25 + aPhase) * 1.6 + uTime * 0.42, sin(uTime * 0.55 + aPhase * 1.7) * 0.8 + uTime * 0.16, cos(uTime * 0.22 + aPhase * 1.3) * 1.6);
                vec3 local = mod(position + drift - uCenter + boxSize * 0.5, boxSize) - boxSize * 0.5;
                vAlpha = (1.0 - smoothstep(13.0, 21.0, length(local.xz))) * 0.4;
                vec4 mvPos = modelViewMatrix * vec4(uCenter + local, 1.0);
                gl_PointSize = clamp(aSize * (155.0 / max(1.0, -mvPos.z)), 2.0, 16.0);
                gl_Position = projectionMatrix * mvPos;
              }
            `,
            fragmentShader: `varying float vAlpha; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(1.0, 0.92, 0.65, pow(max(1.0 - d, 0.0001), 2.0) * vAlpha); }`,
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
          });
          this.dustMotes = new THREE.Points(geom, mat);
          this.dustMotes.frustumCulled = false;
          this.scene.add(this.dustMotes);
        }

        _buildWorldChunks() {
          const { halfSize, chunkSize, chunksPerSide } = CONFIG.world;
          const rand = createSeededRandom(1453);
          this._treeAssets = TreeFactory.createAllAssets(this.renderer);

          const gRock = new THREE.IcosahedronGeometry(0.95, 0); gRock.translate(0, 0.42, 0);
          const gBush = new THREE.IcosahedronGeometry(0.72, 0); gBush.translate(0, 0.36, 0);
          const gWheat = new THREE.BoxGeometry(0.14, 1.12, 0.14); gWheat.translate(0, 0.56, 0);
          const gFlower = new THREE.OctahedronGeometry(0.18, 0); gFlower.translate(0, 0.22, 0);
          this._sharedGeoms.push(gRock, gBush, gWheat, gFlower);

          const mRock = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.94 });
          const mBush = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.88 });
          const mWheat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.82 });
          const mFlower = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.72 });
          const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, metalness: 0.02 });
          this._sharedMats = [mRock, mBush, mWheat, mFlower, terrainMat];
          applyWind(mBush, 0.22, 0.03); applyWind(mWheat, 0.16, 0); applyWind(mFlower, 0.5, 0);

          for (let cz = 0; cz < chunksPerSide; cz++) {
            for (let cx = 0; cx < chunksPerSide; cx++) {
              const xMin = cx * chunkSize - halfSize;
              const zMin = cz * chunkSize - halfSize;
              const group = new THREE.Group();
              const terrainData = this._createChunkTerrain(xMin, zMin, chunkSize, terrainMat);
              group.add(terrainData.mesh);
              this.scene.add(group);
              this.chunks.push({
                index: cz * chunksPerSide + cx, cx, cz,
                centerX: xMin + chunkSize * 0.5, centerZ: zMin + chunkSize * 0.5,
                group,
                box: new THREE.Box3(new THREE.Vector3(xMin, terrainData.minY - 1.5, zMin), new THREE.Vector3(xMin + chunkSize, terrainData.maxY + 9.0, zMin + chunkSize)),
                propWeight: 1,
                instances: { oak: [], pine: [], birch: [], rocks: [], bushes: [], wheat: [], flowers: [] }
              });
            }
          }

          this._placeVillageAndCastle();

          const dummy = new THREE.Object3D();
          const tmpColor = new THREE.Color();
          const tmpBarkCol = new THREE.Color();
          const leafColors = [CONFIG.palette.treeLeaf1, CONFIG.palette.treeLeaf2, CONFIG.palette.treeLeaf3];
          const rockColors = [CONFIG.palette.rockLight, CONFIG.palette.rockDark, 0x8b867d];
          const flowerColors = [0xe84d65, 0xf5d44c, 0x9b6ae8, 0xf5f5f5];

          const pushTreeInstance = (species, px, pz, scale, yaw) => {
            const ch = this._getChunkAt(px, pz);
            const py = getTerrainHeight(px, pz);
            dummy.position.set(px, py, pz);
            dummy.rotation.set((rand() - 0.5) * 0.04, yaw, (rand() - 0.5) * 0.04);
            dummy.scale.setScalar(scale);
            dummy.updateMatrix();
            tmpColor.setHex(species === 'pine' ? 0xe0eee4 : species === 'birch' ? 0xf2f8dd : 0xeaf2de);
            tmpBarkCol.setRGB(0.95, 0.94, 0.92);
            ch.instances[species].push({ mat: dummy.matrix.clone(), leafCol: tmpColor.clone(), barkCol: tmpBarkCol.clone() });
            ch.box.expandByPoint(new THREE.Vector3(px, py + 8.5 * scale, pz));
            this.obstacles.push({ x: px, z: pz, r: 0.44 * scale });
          };

          for (const chunk of this.chunks) {
            const xMin = chunk.cx * chunkSize - halfSize;
            const zMin = chunk.cz * chunkSize - halfSize;

            if (xMin >= -48 && xMin <= 48 && zMin >= -48 && zMin <= 48) {
              for (let wx = -35; wx <= 35; wx += 0.95) {
                for (let wz = 1; wz <= 17; wz += 0.95) {
                  if (this._getChunkAt(wx, wz) !== chunk || this._isBlockedForNature(wx, wz)) continue;
                  const jx = wx + (rand() - 0.5) * 0.48, jz = wz + (rand() - 0.5) * 0.48;
                  dummy.position.set(jx, getTerrainHeight(jx, jz), jz);
                  dummy.rotation.set((rand() - 0.5) * 0.2, rand() * Math.PI, (rand() - 0.5) * 0.2);
                  dummy.scale.set(1, 0.9 + rand() * 0.5, 1);
                  dummy.updateMatrix();
                  tmpColor.setHex(rand() > 0.4 ? CONFIG.palette.wheatMain : CONFIG.palette.wheatAlt);
                  chunk.instances.wheat.push({ mat: dummy.matrix.clone(), col: tmpColor.clone() });
                }
              }
            }

            for (let t = 0; t < 12; t++) {
              const px = xMin + 2.2 + rand() * (chunkSize - 4.4);
              const pz = zMin + 2.2 + rand() * (chunkSize - 4.4);
              if (this._isBlockedForNature(px, pz)) continue;
              const species = rand() < 0.45 ? 'oak' : rand() < 0.78 ? 'pine' : 'birch';
              pushTreeInstance(species, px, pz, 0.85 + rand() * 0.45, rand() * Math.PI * 2);
            }

            for (let k = 0; k < 6; k++) {
              const rx = xMin + 1.5 + rand() * (chunkSize - 3.0), rz = zMin + 1.5 + rand() * (chunkSize - 3.0);
              if (this._isOnRoadOrPlaza(rx, rz, 2.5) || this._isBlockedForNature(rx, rz) || Math.max(Math.abs(rx),Math.abs(rz)) < 60) continue;
              const s = 0.55 + rand() * 1.1;
              dummy.position.set(rx, getTerrainHeight(rx, rz) - 0.12, rz);
              dummy.rotation.set(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4);
              dummy.scale.set(s, s * 0.72, s);
              dummy.updateMatrix();
              tmpColor.setHex(rockColors[Math.floor(rand() * rockColors.length)]);
              chunk.instances.rocks.push({ mat: dummy.matrix.clone(), col: tmpColor.clone() });
              if (s > 1.0) this.obstacles.push({ x: rx, z: rz, r: s * 0.72 });
            }

            for (let b = 0; b < 12; b++) {
              const bx = xMin + 1 + rand() * (chunkSize - 2), bz = zMin + 1 + rand() * (chunkSize - 2);
              if (this._isOnRoadOrPlaza(bx, bz, 1.4) || (bx > 3.5 && bx < 20.5 && bz > 7.5 && bz < 26.5)) continue;
              const s = 0.55 + rand() * 0.6;
              dummy.position.set(bx, getTerrainHeight(bx, bz) - 0.1, bz);
              dummy.rotation.set(0, rand() * Math.PI * 2, 0);
              dummy.scale.set(s * 1.2, s * 0.85, s);
              dummy.updateMatrix();
              tmpColor.setHex(leafColors[Math.floor(rand() * 2)]);
              chunk.instances.bushes.push({ mat: dummy.matrix.clone(), col: tmpColor.clone() });
            }

            for (let f = 0; f < 16; f++) {
              const fx = xMin + 1 + rand() * (chunkSize - 2), fz = zMin + 1 + rand() * (chunkSize - 2);
              if (this._isOnRoadOrPlaza(fx, fz, 1.2) || (fx > 3.5 && fx < 20.5 && fz > 7.5 && fz < 26.5)) continue;
              dummy.position.set(fx, getTerrainHeight(fx, fz) - 0.05, fz);
              dummy.rotation.set(0, rand() * Math.PI, 0);
              dummy.scale.setScalar(0.8 + rand() * 0.5);
              dummy.updateMatrix();
              tmpColor.setHex(flowerColors[Math.floor(rand() * flowerColors.length)]);
              chunk.instances.flowers.push({ mat: dummy.matrix.clone(), col: tmpColor.clone() });
            }

            const addBatch = (arr, geom, mat, castShadow, receiveShadow, depthMat = null) => {
              if (!arr.length) return;
              const im = new THREE.InstancedMesh(geom, mat, arr.length);
              im.castShadow = castShadow; im.receiveShadow = receiveShadow;
              if (depthMat) im.customDepthMaterial = depthMat;
              im.frustumCulled = false;
              for (let i = 0; i < arr.length; i++) {
                im.setMatrixAt(i, arr[i].mat);
                im.setColorAt(i, arr[i].col);
              }
              im.instanceMatrix.needsUpdate = true;
              if (im.instanceColor) im.instanceColor.needsUpdate = true;
              chunk.group.add(im);
              chunk.propWeight += arr.length;
            };

            const addTreeBatch = (speciesKey) => {
              const items = chunk.instances[speciesKey];
              if (!items || !items.length) return;
              const asset = this._treeAssets.species[speciesKey];
              addBatch(items.map((it) => ({ mat: it.mat, col: it.barkCol })), asset.trunkGeom, asset.trunkMat, true, true);
              addBatch(items.map((it) => ({ mat: it.mat, col: it.leafCol })), asset.leafGeom, asset.leafMat, true, true, asset.depthMat);
            };

            addTreeBatch('oak'); addTreeBatch('pine'); addTreeBatch('birch');
            addBatch(chunk.instances.rocks, gRock, mRock, true, true);
            addBatch(chunk.instances.bushes, gBush, mBush, false, true);
            addBatch(chunk.instances.wheat, gWheat, mWheat, false, true);
            addBatch(chunk.instances.flowers, gFlower, mFlower, false, false);
            chunk.instances = null;
          }
        }

