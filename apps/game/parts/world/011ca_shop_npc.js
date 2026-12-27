        _createShopSignTexture(type) {
          const isSmith = type === 'blacksmith';
          const canvas = document.createElement('canvas');
          canvas.width = 256;
          canvas.height = 128;
          const ctx = canvas.getContext('2d');

          ctx.fillStyle = isSmith ? '#4f2f21' : '#3e2d52';
          ctx.fillRect(0, 0, 256, 128);
          ctx.fillStyle = isSmith ? 'rgba(255, 220, 170, 0.06)' : 'rgba(215, 195, 255, 0.06)';
          for (let y = 12; y < 118; y += 22) ctx.fillRect(8, y, 240, 4);
          ctx.strokeStyle = '#d4af5c';
          ctx.lineWidth = 6;
          ctx.strokeRect(8, 8, 240, 112);

          ctx.save();
          if (isSmith) {
            ctx.fillStyle = '#d8e0e8';
            ctx.fillRect(92, 42, 72, 14);
            ctx.fillRect(108, 56, 40, 12);
            ctx.fillStyle = '#e5bd5a';
            ctx.beginPath();
            ctx.moveTo(82, 42);
            ctx.lineTo(94, 42);
            ctx.lineTo(94, 53);
            ctx.closePath();
            ctx.fill();
            ctx.fillRect(162, 42, 14, 10);
          } else {
            ctx.fillStyle = '#6fd48d';
            ctx.beginPath();
            ctx.arc(128, 54, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#e8ecf0';
            ctx.fillRect(122, 26, 12, 14);
            ctx.strokeStyle = '#e5bd5a';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(128, 54, 18, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();

          ctx.font = 'bold 26px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#f8e6b8';
          ctx.fillText(isSmith ? 'PANDAI BESI' : 'ALKEMIS', 128, 96);

          const tex = new THREE.CanvasTexture(canvas);
          tex.encoding = THREE.sRGBEncoding;
          return tex;
        },

        createShopNPC(type) {
          const isSmith = type === 'blacksmith';
          const isGuard = type === 'guard';
          const root = new THREE.Group();
          const bodyPivot = new THREE.Group();
          root.add(bodyPivot);

          const skinMat = this.mat(isSmith ? 0xdca982 : isGuard ? 0xe6be9a : 0xefd0b3);
          const tunicMat = this.mat(isSmith ? 0xdfd3be : isGuard ? 0x2f5e8a : 0x3b6e58);
          const apronMat = this.mat(isSmith ? 0x4f3524 : isGuard ? 0x475569 : 0x61427d);
          const trimMat = this.mat(0xd4aa4e, { roughness: 0.55, metalness: 0.25 });
          const hairMat = this.mat(isSmith ? 0x3f291c : isGuard ? 0x2d2622 : 0x523121);
          const eyeMat = this.mat(0x1f1916);

          const lower = this.makeMesh(new THREE.BoxGeometry(0.46, 0.78, 0.28), this.mat(isSmith ? 0x3c2f27 : isGuard ? 0x273447 : 0x3d2a4f));
          lower.position.y = 0.39;
          bodyPivot.add(lower);

          const torso = this.makeMesh(new THREE.BoxGeometry(0.56, 0.64, 0.34), tunicMat);
          torso.position.y = 1.08;
          const apron = this.makeMesh(new THREE.BoxGeometry(0.40, 0.66, 0.37), apronMat);
          apron.position.set(0, 1.04, 0.01);
          const sash = this.makeMesh(new THREE.BoxGeometry(0.60, 0.09, 0.38), trimMat);
          sash.position.y = 0.80;
          bodyPivot.add(torso, apron, sash);

          const headGroup = new THREE.Group();
          headGroup.position.y = 1.62;
          const head = this.makeMesh(new THREE.BoxGeometry(0.40, 0.40, 0.38), skinMat);
          const eyeL = this.makeMesh(new THREE.BoxGeometry(0.055, 0.055, 0.03), eyeMat, false, false);
          eyeL.position.set(0.085, 0.02, 0.19);
          const eyeR = eyeL.clone();
          eyeR.position.x = -0.085;
          headGroup.add(head, eyeL, eyeR);

          if (isSmith) {
            const beard = this.makeMesh(new THREE.BoxGeometry(0.36, 0.19, 0.12), hairMat);
            beard.position.set(0, -0.14, 0.16);
            const hairTop = this.makeMesh(new THREE.BoxGeometry(0.43, 0.14, 0.41), hairMat);
            hairTop.position.set(0, 0.16, -0.01);
            const band = this.makeMesh(new THREE.BoxGeometry(0.45, 0.07, 0.43), this.mat(0x9e3b2b));
            band.position.y = 0.10;
            headGroup.add(beard, hairTop, band);
          } else if (isGuard) {
            const steelMat = this.mat(0x8e9ba8, { roughness: 0.4, metalness: 0.65 });
            const helm = this.makeMesh(new THREE.CylinderGeometry(0.24, 0.26, 0.22, 8), steelMat);
            helm.position.set(0, 0.14, 0);
            const visor = this.makeMesh(new THREE.BoxGeometry(0.44, 0.06, 0.22), trimMat);
            visor.position.set(0, 0.08, 0.12);
            const crest = this.makeMesh(new THREE.BoxGeometry(0.08, 0.16, 0.36), this.mat(0x2e6ba6));
            crest.position.set(0, 0.30, -0.02);
            const neckGuard = this.makeMesh(new THREE.BoxGeometry(0.44, 0.16, 0.16), steelMat);
            neckGuard.position.set(0, -0.04, -0.14);
            headGroup.add(helm, visor, crest, neckGuard);
          } else {
            const hairBack = this.makeMesh(new THREE.BoxGeometry(0.42, 0.28, 0.20), hairMat);
            hairBack.position.set(0, 0.0, -0.12);
            const brim = this.makeMesh(new THREE.CylinderGeometry(0.34, 0.36, 0.05, 8), apronMat);
            brim.position.y = 0.20;
            const hatRim = this.makeMesh(new THREE.CylinderGeometry(0.22, 0.24, 0.06, 8), trimMat);
            hatRim.position.y = 0.24;
            const hatTip = this.makeMesh(new THREE.ConeGeometry(0.21, 0.42, 8), apronMat);
            hatTip.position.y = 0.46;
            hatTip.rotation.z = -0.12;
            headGroup.add(hairBack, brim, hatRim, hatTip);
          }
          bodyPivot.add(headGroup);

          const leftArm = new THREE.Group();
          leftArm.position.set(0.37, 1.32, 0);
          const lSleeve = this.makeMesh(new THREE.BoxGeometry(0.16, 0.46, 0.16), tunicMat);
          lSleeve.position.y = -0.23;
          const lHand = this.makeMesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), skinMat);
          lHand.position.y = -0.48;
          leftArm.add(lSleeve, lHand);

          const rightArm = new THREE.Group();
          rightArm.position.set(-0.37, 1.32, 0);
          const rSleeve = this.makeMesh(new THREE.BoxGeometry(0.16, 0.46, 0.16), tunicMat);
          rSleeve.position.y = -0.23;
          const rHand = this.makeMesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), skinMat);
          rHand.position.y = -0.48;
          rightArm.add(rSleeve, rHand);

          if (isSmith) {
            const hShaft = this.makeMesh(new THREE.CylinderGeometry(0.032, 0.035, 0.44, 6), this.mat(0x6b4728));
            hShaft.position.set(0, -0.50, 0.16);
            hShaft.rotation.x = Math.PI * 0.45;
            const hHead = this.makeMesh(new THREE.BoxGeometry(0.14, 0.13, 0.24), this.mat(0x6e7882, { roughness: 0.45, metalness: 0.6 }));
            hHead.position.set(0, -0.53, 0.36);
            rightArm.add(hShaft, hHead);
          } else if (isGuard) {
            const pole = this.makeMesh(new THREE.CylinderGeometry(0.028, 0.032, 1.85, 6), this.mat(0x6b4728));
            pole.position.set(0, -0.02, 0.18);
            const tip = this.makeMesh(new THREE.ConeGeometry(0.075, 0.28, 4), this.mat(0xb8c6d4, { roughness: 0.35, metalness: 0.7 }));
            tip.position.set(0, 1.02, 0.18);
            rightArm.add(pole, tip);
          } else {
            const flask = this.makeMesh(new THREE.OctahedronGeometry(0.11, 0), this.mat(0x52c973, { roughness: 0.28, emissive: 0x1d7038, emissiveIntensity: 0.22 }), false, false);
            flask.position.set(0, -0.48, 0.16);
            const neck = this.makeMesh(new THREE.CylinderGeometry(0.04, 0.05, 0.10, 6), this.mat(0xdce6ee, { roughness: 0.3 }), false, false);
            neck.position.set(0, -0.37, 0.16);
            rightArm.add(flask, neck);
          }

          bodyPivot.add(leftArm, rightArm);
          return { root, bodyPivot, headGroup, leftArm, rightArm };
        },

