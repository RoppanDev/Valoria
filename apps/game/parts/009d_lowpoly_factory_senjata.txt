      const LowPolyFactory = {
        _matCache: new Map(),
        _contactShadowGeom: null,
        _contactShadowMat: null,

        createContactShadow(radius = 0.65) {
          if (!this._contactShadowGeom) {
            this._contactShadowGeom = new THREE.PlaneGeometry(2, 2);
            this._contactShadowGeom.rotateX(-Math.PI * 0.5);
          }
          if (!this._contactShadowMat) {
            this._contactShadowMat = new THREE.ShaderMaterial({
              uniforms: { uOpacity: { value: 0.42 } },
              vertexShader: `
                varying vec2 vUv;
                void main() {
                  vUv = uv;
                  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
              `,
              fragmentShader: `
                uniform float uOpacity;
                varying vec2 vUv;
                void main() {
                  float d = length(vUv - 0.5) * 2.0;
                  float a = (1.0 - smoothstep(0.22, 1.0, d)) * uOpacity;
                  gl_FragColor = vec4(0.06, 0.08, 0.05, a);
                }
              `,
              transparent: true,
              depthWrite: false,
              polygonOffset: true,
              polygonOffsetFactor: -1
            });
          }
          const m = new THREE.Mesh(this._contactShadowGeom, this._contactShadowMat.clone());
          m.scale.setScalar(radius);
          m.position.y = 0.04;
          return m;
        },

        createShieldAuraMesh() {
          const geom = new THREE.CircleGeometry(0.54, 24);
          const mat = new THREE.ShaderMaterial({
            uniforms: {
              uTime: SHADER_UNIFORMS.uTime,
              uColor: { value: new THREE.Color(0xffd978) },
              uOpacity: { value: 0.0 },
              uPulse: { value: 0.0 }
            },
            vertexShader: `
              varying vec2 vUv;
              void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `,
            fragmentShader: `
              uniform float uTime;
              uniform vec3 uColor;
              uniform float uOpacity;
              uniform float uPulse;
              varying vec2 vUv;
              void main() {
                vec2 p = (vUv - 0.5) * 2.0;
                float r = length(p);
                if (r > 1.0) discard;
                float rim = smoothstep(0.62, 0.96, r) * (1.0 - smoothstep(0.95, 1.0, r));
                float grid = abs(sin((p.x * 8.5 + p.y * 4.9))) * abs(sin((p.x * 8.5 - p.y * 4.9)));
                float hexLines = smoothstep(0.55, 0.85, grid) * 0.45;
                float scan = 0.5 + 0.5 * sin(p.y * 10.0 - uTime * 7.5);
                float ringShock = exp(-abs(r - (1.0 - uPulse)) * 11.0) * uPulse;
                float alpha = (rim * 1.1 + hexLines * (0.35 + 0.65 * scan) + ringShock * 1.2 + 0.14) * uOpacity;
                vec3 col = mix(uColor, vec3(1.0), clamp(rim * 0.65 + ringShock * 0.9, 0.0, 1.0));
                gl_FragColor = vec4(col * 0.96, clamp(alpha, 0.0, 0.85));
              }
            `,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending
          });
          const mesh = new THREE.Mesh(geom, mat);
          mesh.rotation.y = Math.PI * 0.5;
          mesh.position.set(0.08, 0, 0);
          mesh.visible = false;
          return mesh;
        },

        createSlashArcMesh() {
          const geom = new THREE.RingGeometry(1.15, 2.25, 24, 1, -Math.PI * 0.45, Math.PI * 0.9);
          const mat = new THREE.ShaderMaterial({
            uniforms: {
              uColor: { value: new THREE.Color(0xffe4a8) },
              uOpacity: { value: 0.0 },
              uProgress: { value: 0.0 }
            },
            vertexShader: `
              varying vec2 vLocalPos;
              void main() {
                vLocalPos = position.xy;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `,
            fragmentShader: `
              uniform vec3 uColor;
              uniform float uOpacity;
              uniform float uProgress;
              varying vec2 vLocalPos;
              void main() {
                float r = length(vLocalPos);
                float rNorm = clamp((r - 1.15) / 1.10, 0.0, 1.0);
                float ang = atan(vLocalPos.y, vLocalPos.x);
                float arcNorm = clamp((ang + 1.4137) / 2.8274, 0.0, 1.0);
                float head = clamp(1.0 - abs(arcNorm - uProgress) * 1.45, 0.0, 1.0);
                float tail = smoothstep(0.0, 0.22, arcNorm) * (1.0 - smoothstep(0.72, 1.0, arcNorm));
                float radial = pow(max(rNorm, 0.0001), 1.65) * smoothstep(0.0, 0.26, rNorm) * (1.0 - smoothstep(0.92, 1.0, rNorm));
                float streak = 0.72 + 0.28 * sin(rNorm * 22.0 - uProgress * 11.0);
                float alpha = radial * tail * (0.42 + 0.58 * head) * streak * uOpacity;
                vec3 col = mix(uColor, vec3(1.0, 0.98, 0.92), smoothstep(0.55, 0.98, rNorm) * 0.72);
                gl_FragColor = vec4(col * 0.98, clamp(alpha, 0.0, 0.88));
              }
            `,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending
          });
          const mesh = new THREE.Mesh(geom, mat);
          mesh.rotation.x = -Math.PI * 0.5;
          mesh.rotation.z = -Math.PI * 0.5;
          mesh.position.y = 1.05;
          mesh.visible = false;
          return mesh;
        },

        mat(colorHex, opts = {}) {
          const key = `${colorHex}_${opts.roughness ?? 0.86}_${opts.metalness ?? 0.04}_${opts.emissive ?? 0}_${opts.emissiveIntensity ?? 0}_${opts.transparent ? opts.opacity : 1}`;
          if (this._matCache.has(key)) return this._matCache.get(key);
          const material = new THREE.MeshStandardMaterial({
            color: colorHex,
            flatShading: true,
            roughness: opts.roughness ?? 0.86,
            metalness: opts.metalness ?? 0.04,
            side: THREE.FrontSide,
            emissive: opts.emissive ?? 0x000000,
            emissiveIntensity: opts.emissiveIntensity ?? 0,
            transparent: Boolean(opts.transparent),
            opacity: opts.opacity ?? 1
          });
          this._matCache.set(key, material);
          return material;
        },

        makeMesh(geom, mat, castShadow = true, receiveShadow = true) {
          const m = new THREE.Mesh(geom, mat);
          m.castShadow = castShadow;
          m.receiveShadow = receiveShadow;
          return m;
        },

        _icyWeaponAssets: new Map(),
        _icyWeaponsReady: false,
        _icyWeaponsLoading: null,
        _icyWeaponNames: {
          war_axe: 'Frozen_Blue_ice_Fantasy_mace_0616061104_refine',
          knight_sword: 'Frozen_fantasy_sword_made_of_ice_in_the_style_of_a_world_of__0616061014_refine',
          iron_dagger: 'Frozen_fantasy_sword_made_of_ice_in_the_style_of_a_world_of__0616061032_refine',
          icy_variant_4: 'Frozen_fantasy_sword_made_of_ice_in_the_style_of_a_world_of__0616061210_refine'
        },

        loadIcyWeapons(url = './free_low-poly_icy_weapons_pack.glb') {
          if (this._icyWeaponsLoading) return this._icyWeaponsLoading;
          if (!THREE.GLTFLoader) {
            return Promise.reject(new Error('THREE.GLTFLoader tidak tersedia.'));
          }

          this._icyWeaponsLoading = new Promise((resolve, reject) => {
            const loader = new THREE.GLTFLoader();
            loader.load(url, (gltf) => {
              try {
                const sourceNodes = {};
                gltf.scene.traverse((obj) => {
                  for (const [weaponId, nodeName] of Object.entries(this._icyWeaponNames)) {
                    if (obj.name === nodeName) sourceNodes[weaponId] = obj;
                  }
                });

                for (const weaponId of ['war_axe', 'knight_sword', 'iron_dagger', 'icy_variant_4']) {
                  if (!sourceNodes[weaponId]) {
                    throw new Error(`Node GLB tidak ditemukan: ${this._icyWeaponNames[weaponId]}`);
                  }
                }

                const targetLengths = {
                  war_axe: 1.55,
                  knight_sword: 1.65,
                  iron_dagger: 0.88,
                  icy_variant_4: 1.45
                };

                const normalizeWeapon = (source, weaponId) => {
                  const root = new THREE.Group();
                  const model = source.clone(true);
                  root.add(model);
                  model.updateMatrixWorld(true);

                  const bounds = new THREE.Box3().setFromObject(model);
                  const size = new THREE.Vector3();
                  bounds.getSize(size);
                  if (!Number.isFinite(size.x + size.y + size.z) || bounds.isEmpty()) {
                    throw new Error(`Bounding box model tidak valid: ${weaponId}`);
                  }

                  // Sejajarkan sumbu terpanjang aset ke arah +Y untuk mount tangan.
                  const axis = new THREE.Vector3(0, 1, 0);
                  if (size.x >= size.y && size.x >= size.z) axis.set(1, 0, 0);
                  else if (size.z >= size.x && size.z >= size.y) axis.set(0, 0, 1);
                  const quaternion = new THREE.Quaternion().setFromUnitVectors(
                    axis, new THREE.Vector3(0, 1, 0)
                  );
                  root.quaternion.copy(quaternion);

                  const rotatedBounds = bounds.clone().applyMatrix4(
                    new THREE.Matrix4().makeRotationFromQuaternion(quaternion)
                  );
                  const rotatedCenter = rotatedBounds.getCenter(new THREE.Vector3());
                  const rotatedSize = rotatedBounds.getSize(new THREE.Vector3());
                  const longest = Math.max(rotatedSize.x, rotatedSize.y, rotatedSize.z, 0.001);
                  const scale = targetLengths[weaponId] / longest;
                  root.scale.setScalar(scale);
                  root.position.set(
                    -rotatedCenter.x * scale,
                    -rotatedBounds.min.y * scale,
                    -rotatedCenter.z * scale
                  );

                  model.traverse((obj) => {
                    if (!obj.isMesh) return;
                    obj.castShadow = true;
                    obj.receiveShadow = true;
                    // Geometry, material, dan tekstur dimiliki bersama oleh cache GLB.
                    obj.userData.icySharedAsset = true;
                  });
                  root.userData.icyWeaponId = weaponId;
                  return root;
                };

                const assets = new Map();
                for (const weaponId of Object.keys(sourceNodes)) {
                  assets.set(weaponId, normalizeWeapon(sourceNodes[weaponId], weaponId));
                }
                this._icyWeaponAssets = assets;
                this._icyWeaponsReady = true;
                resolve(assets);
              } catch (error) {
                this._icyWeaponAssets.clear();
                this._icyWeaponsReady = false;
                reject(error);
              }
            }, undefined, reject);
          });

          this._icyWeaponsLoading.catch((error) => {
            console.warn('[Valoria] GLB senjata gagal dimuat; mesh prosedural tetap digunakan.', error);
          });
          return this._icyWeaponsLoading;
        },

        disposeWeaponInstance(group) {
          if (!group) return;
          group.traverse((obj) => {
            if (!obj.isMesh || obj.userData.icySharedAsset) return;
            // Material prosedural berasal dari _matCache; jangan dispose material bersama.
            if (obj.geometry) obj.geometry.dispose();
          });
          if (group.parent) group.parent.remove(group);
        },

        createWeaponMesh(weaponId) {
          const icyAsset = this._icyWeaponAssets.get(weaponId);
          if (icyAsset) return icyAsset.clone(true);

          const group = new THREE.Group();

          if (weaponId === 'wooden_sword') {
            const grip = this.makeMesh(new THREE.CylinderGeometry(0.04, 0.045, 0.34, 6), this.mat(0x523620));
            grip.position.y = 0.05;
            const pommel = this.makeMesh(new THREE.OctahedronGeometry(0.07, 0), this.mat(0x735032));
            pommel.position.y = -0.13;
            const guard = this.makeMesh(new THREE.BoxGeometry(0.32, 0.065, 0.095), this.mat(0x694628));
            guard.position.y = 0.24;
            const blade = this.makeMesh(new THREE.BoxGeometry(0.1, 0.92, 0.042), this.mat(0xb88f5a));
            blade.position.y = 0.72;
            const tip = this.makeMesh(new THREE.ConeGeometry(0.072, 0.22, 4), this.mat(0xc9a36f));
            tip.position.y = 1.28;
            tip.rotation.y = Math.PI * 0.25;
            group.add(grip, pommel, guard, blade, tip);
          } else if (weaponId === 'iron_dagger') {
            const steelMat = this.mat(0xd7e0e8, { roughness: 0.35, metalness: 0.72 });
            const grip = this.makeMesh(new THREE.CylinderGeometry(0.036, 0.04, 0.26, 6), this.mat(0x2f2824));
            grip.position.y = 0.02;
            const pommel = this.makeMesh(new THREE.OctahedronGeometry(0.058, 0), this.mat(0xd4a442, { metalness: 0.65, roughness: 0.35 }));
            pommel.position.y = -0.13;
            const guard = this.makeMesh(new THREE.BoxGeometry(0.25, 0.05, 0.075), this.mat(0xd4a442, { metalness: 0.65, roughness: 0.35 }));
            guard.position.y = 0.16;
            const blade = this.makeMesh(new THREE.BoxGeometry(0.085, 0.56, 0.032), steelMat);
            blade.position.y = 0.45;
            const tip = this.makeMesh(new THREE.ConeGeometry(0.06, 0.28, 4), steelMat);
            tip.position.y = 0.87;
            tip.rotation.y = Math.PI * 0.25;
            group.add(grip, pommel, guard, blade, tip);
          } else if (weaponId === 'knight_sword') {
            const steelMat = this.mat(0xe3ebf2, { roughness: 0.28, metalness: 0.78 });
            const goldMat = this.mat(0xe8bd52, { roughness: 0.32, metalness: 0.72 });
            const grip = this.makeMesh(new THREE.CylinderGeometry(0.042, 0.046, 0.38, 6), this.mat(0x2c4a80));
            grip.position.y = 0.04;
            const pommel = this.makeMesh(new THREE.OctahedronGeometry(0.075, 0), this.mat(0xc93030, { emissive: 0x3b0b0b, emissiveIntensity: 0.3 }));
            pommel.position.y = -0.16;
            const guard = this.makeMesh(new THREE.BoxGeometry(0.44, 0.075, 0.1), goldMat);
            guard.position.y = 0.26;
            const guardTipL = this.makeMesh(new THREE.OctahedronGeometry(0.06, 0), goldMat);
            guardTipL.position.set(0.23, 0.27, 0);
            const guardTipR = guardTipL.clone();
            guardTipR.position.x = -0.23;
            const blade = this.makeMesh(new THREE.BoxGeometry(0.115, 1.24, 0.045), steelMat);
            blade.position.y = 0.9;
            const fuller = this.makeMesh(new THREE.BoxGeometry(0.036, 1.0, 0.055), goldMat);
            fuller.position.y = 0.8;
            const tip = this.makeMesh(new THREE.ConeGeometry(0.085, 0.3, 4), steelMat);
            tip.position.y = 1.66;
            tip.rotation.y = Math.PI * 0.25;
            group.add(grip, pommel, guard, guardTipL, guardTipR, blade, fuller, tip);
          } else {
            const steelMat = this.mat(0xbfc8d1, { roughness: 0.38, metalness: 0.72 });
            const edgeMat = this.mat(0xe8eff5, { roughness: 0.25, metalness: 0.8 });
            const woodMat = this.mat(0x6e4727);
            const brassMat = this.mat(0xd4a442, { metalness: 0.65, roughness: 0.35 });
            const shaft = this.makeMesh(new THREE.CylinderGeometry(0.048, 0.058, 1.56, 7), woodMat);
            shaft.position.y = 0.62;
            const band = this.makeMesh(new THREE.CylinderGeometry(0.072, 0.072, 0.14, 7), brassMat);
            band.position.y = 1.15;
            const headCore = this.makeMesh(new THREE.BoxGeometry(0.24, 0.26, 0.16), steelMat);
            headCore.position.y = 1.26;
            const bladeL = this.makeMesh(new THREE.CylinderGeometry(0.32, 0.32, 0.068, 6), edgeMat);
            bladeL.rotation.z = Math.PI * 0.5;
            bladeL.rotation.x = Math.PI * 0.5;
            bladeL.position.set(0, 1.26, 0.24);
            bladeL.scale.set(1, 0.85, 1.25);
            const bladeR = bladeL.clone();
            bladeR.position.z = -0.24;
            const topSpike = this.makeMesh(new THREE.ConeGeometry(0.068, 0.34, 4), edgeMat);
            topSpike.position.y = 1.56;
            group.add(shaft, band, headCore, bladeL, bladeR, topSpike);
          }

          return group;
        },

