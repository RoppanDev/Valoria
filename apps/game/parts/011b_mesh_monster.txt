        createMonsterMesh(type) {
          if(type==='golem'){
            const root=new THREE.Group(),body=createStoneGolemModel(),contactShadow=this.createContactShadow(1.55);
            root.add(body,contactShadow);
            return {root,body,flashMats:[body.userData.parts.stoneMat],contactShadow,golemModel:body};
          }
          if(type==='goblin'){
            const root=new THREE.Group(),body=createGoblinModel(),contactShadow=this.createContactShadow(0.72);
            root.add(body,contactShadow);
            return {root,body,flashMats:[body.userData.parts.skinMat],contactShadow,goblinModel:body};
          }
          const root = new THREE.Group();
          const body = new THREE.Group();
          root.add(body);
          const flashMats = [];

          const cloneFlashMat = (hex, opts = {}) => {
            const m = new THREE.MeshStandardMaterial({
              color: hex,
              flatShading: true,
              roughness: opts.roughness ?? 0.78,
              metalness: opts.metalness ?? 0.08,
              side: THREE.FrontSide,
              emissive: opts.emissive ?? 0x000000,
              emissiveIntensity: opts.emissiveIntensity ?? 0,
              transparent: Boolean(opts.transparent),
              opacity: opts.opacity ?? 1
            });
            flashMats.push(m);
            return m;
          };

          if (type === 'slime') {
            const slimeMat = cloneFlashMat(0x52d645, { roughness: 0.35, transparent: true, opacity: 0.9 });
            const coreMat = cloneFlashMat(0x289923, { roughness: 0.45 });
            const blob = this.makeMesh(new THREE.IcosahedronGeometry(0.66, 1), slimeMat);
            blob.scale.set(1.12, 0.8, 1.08);
            blob.position.y = 0.45;
            const inner = this.makeMesh(new THREE.OctahedronGeometry(0.32, 0), coreMat, false, false);
            inner.position.y = 0.42;
            const eyeMat = this.mat(0x132613);
            const eyeL = this.makeMesh(new THREE.BoxGeometry(0.11, 0.14, 0.08), eyeMat, false, false);
            eyeL.position.set(0.22, 0.56, 0.62);
            const eyeR = eyeL.clone();
            eyeR.position.x = -0.22;
            const sprout = this.makeMesh(new THREE.ConeGeometry(0.12, 0.28, 4), this.mat(0x2ea634));
            sprout.position.set(0, 1.02, 0);
            sprout.rotation.z = 0.2;
            body.add(blob, inner, eyeL, eyeR, sprout);
          } else {
            const stoneMat = cloneFlashMat(0x7c7b78, { roughness: 0.94 });
            const mossMat = cloneFlashMat(0x4e8a42, { roughness: 0.95 });
            const runeMat = this.mat(0x3ad6ff, { emissive: 0x1ba8e0, emissiveIntensity: 0.40 });
            const legL = this.makeMesh(new THREE.BoxGeometry(0.46, 0.85, 0.48), stoneMat);
            legL.position.set(0.38, 0.42, 0);
            const legR = legL.clone();
            legR.position.x = -0.38;
            const chest = this.makeMesh(new THREE.DodecahedronGeometry(0.88, 0), stoneMat);
            chest.scale.set(1.18, 0.95, 0.88);
            chest.position.y = 1.5;
            const mossCap = this.makeMesh(new THREE.BoxGeometry(1.18, 0.18, 0.76), mossMat);
            mossCap.position.y = 2.18;
            const core = this.makeMesh(new THREE.OctahedronGeometry(0.28, 0), runeMat, false, false);
            core.position.set(0, 1.5, 0.74);
            const head = this.makeMesh(new THREE.BoxGeometry(0.68, 0.52, 0.58), stoneMat);
            head.position.set(0, 2.38, 0.18);
            const eyeL = this.makeMesh(new THREE.BoxGeometry(0.14, 0.08, 0.06), runeMat, false, false);
            eyeL.position.set(0.16, 2.4, 0.49);
            const eyeR = eyeL.clone();
            eyeR.position.x = -0.16;
            const armL = this.makeMesh(new THREE.BoxGeometry(0.46, 1.4, 0.48), stoneMat);
            armL.position.set(1.12, 1.32, 0.18);
            armL.rotation.z = -0.12;
            const armR = this.makeMesh(new THREE.BoxGeometry(0.46, 1.4, 0.48), stoneMat);
            armR.position.set(-1.12, 1.32, 0.18);
            armR.rotation.z = 0.12;
            const shoulderL = this.makeMesh(new THREE.DodecahedronGeometry(0.42, 0), mossMat);
            shoulderL.position.set(1.06, 2.02, 0);
            const shoulderR = this.makeMesh(new THREE.DodecahedronGeometry(0.42, 0), stoneMat);
            shoulderR.position.set(-1.06, 2.02, 0);
            body.add(legL, legR, chest, mossCap, core, head, eyeL, eyeR, armL, armR, shoulderL, shoulderR);
          }

          const contactShadow = this.createContactShadow(type === 'golem' ? 1.25 : type === 'slime' ? 0.82 : 0.65);
          root.add(contactShadow);

          return { root, body, flashMats, contactShadow };
        },

