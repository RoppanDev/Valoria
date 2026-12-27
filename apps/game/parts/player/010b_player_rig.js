        createPlayerMesh() {
          const kit = this._kit();
          const root = new THREE.Group();
          const bodyPivot = new THREE.Group();
          root.add(bodyPivot);

          // ---- Skeleton & mesh berkulit
          const bs = kit.bones.map((b) => { const o = new THREE.Bone(); o.name = b.n; return o; });
          kit.bones.forEach((b, i) => {
            if (b.p >= 0) { const pp = kit.bones[b.p].x; bs[b.p].add(bs[i]); bs[i].position.set(b.x[0] - pp[0], b.x[1] - pp[1], b.x[2] - pp[2]); }
            else bs[i].position.set(b.x[0], b.x[1], b.x[2]);
          });
          const inv = kit.bones.map((b) => new THREE.Matrix4().makeTranslation(-b.x[0], -b.x[1], -b.x[2]));
          const skeleton = new THREE.Skeleton(bs, inv);
          bodyPivot.add(bs[0]);
          const body = new THREE.SkinnedMesh(kit.geo, kit.skinMat);
          body.frustumCulled = false; body.castShadow = true; body.receiveShadow = true;
          bodyPivot.add(body);
          body.bind(skeleton, new THREE.Matrix4());

          // ---- Mata (rigid di tulang kepala)
          const headBone = bs[kit.idx.Head], hp = kit.bones[kit.idx.Head].x, er = kit.M.eyeR_r;
          const eyeW = new THREE.MeshStandardMaterial({ color: 0xf1ede6, roughness: 0.3 });
          const eyeI = new THREE.MeshStandardMaterial({ color: 0x4a2f1c, roughness: 0.35 });
          const eyeP = new THREE.MeshBasicMaterial({ color: 0x050403 });
          [kit.M.eyeL, kit.M.eyeR].forEach((c) => {
            const g = new THREE.Group();
            g.position.set(c[0] - hp[0], c[1] - hp[1], c[2] - hp[2]);
            const ball = new THREE.Mesh(new THREE.SphereGeometry(er, 10, 8), eyeW);
            const ir = new THREE.SphereGeometry(er * 1.03, 10, 5, 0, Math.PI * 2, 0, 0.78); ir.rotateX(Math.PI / 2);
            const pu = new THREE.SphereGeometry(er * 1.05, 8, 4, 0, Math.PI * 2, 0, 0.36); pu.rotateX(Math.PI / 2);
            g.add(ball, new THREE.Mesh(ir, eyeI), new THREE.Mesh(pu, eyeP));
            headBone.add(g);
          });

          // ---- Pivot sendi (posisi diambil dari skeleton)
          const P3 = (n) => kit.bw(n);
          const spineP = P3('Spine');
          const upper = new THREE.Group(); upper.position.copy(spineP); bodyPivot.add(upper);
          const buildLeg = (side) => {
            const s = side > 0 ? 'Left' : 'Right';
            const up = P3(s + 'UpLeg'), kn = P3(s + 'Leg'), an = P3(s + 'Foot');
            const top = new THREE.Group(); top.position.copy(up); top.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0), -0.07));
            const hip = new THREE.Group(); top.add(hip);
            const kw = new THREE.Group(); kw.position.set(0, -kn.distanceTo(up), 0); kw.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0), 0.15));
            const knee = new THREE.Group(); kw.add(knee); hip.add(kw);
            const greaveMount = new THREE.Group();
            knee.add(greaveMount);
            return { top, hip, knee, greaveMount, shinLen: an.distanceTo(kn), restHip: top.quaternion, restKnee: kw.quaternion };
          };
          const buildArm = (side) => {
            const s = side > 0 ? 'Left' : 'Right';
            const a = P3(s + 'Arm'), e = P3(s + 'ForeArm'), h = P3(s + 'Hand');
            const top = new THREE.Group(); top.position.copy(a).sub(spineP); top.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1), side * 0.09)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0), -0.04));
            const shoulder = new THREE.Group(); top.add(shoulder);
            const ew = new THREE.Group(); ew.position.set(0, -e.distanceTo(a), 0); ew.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0), -0.12));
            const elbow = new THREE.Group(); ew.add(elbow);
            const pauldronMount = new THREE.Group(), bracerMount = new THREE.Group();
            elbow.add(bracerMount); shoulder.add(ew, pauldronMount);
            return { top, shoulder, elbow, pauldronMount, bracerMount, foreLen: h.distanceTo(e), upperLen: e.distanceTo(a), restArm: top.quaternion, restElbow: ew.quaternion };
          };
          const leftLeg = buildLeg(1), rightLeg = buildLeg(-1);
          const leftArm = buildArm(1), rightArm = buildArm(-1);
          const headTop = new THREE.Group(); headTop.position.copy(P3('Head')).sub(spineP); headTop.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0), -0.03));
          const headGroup = new THREE.Group(); headTop.add(headGroup);
          bodyPivot.add(leftLeg.top, rightLeg.top);
          upper.add(leftArm.top, rightArm.top, headTop);

          // Perisai dipegang di telapak tangan kiri (lihat blok "Perisai" di _animateRig)
          // titik tengah kepalan tangan (lubang genggam), relatif terhadap pivot siku
          const fistL = new THREE.Vector3(-0.05, -(leftArm.foreLen + 0.135), 0), fistR = new THREE.Vector3(0.05, -(rightArm.foreLen + 0.135), 0);
          const shieldGroup = new THREE.Group();
          shieldGroup.position.copy(fistL);
          const shieldPlate = new THREE.Group();
          shieldPlate.position.set(0.13, 0.10, 0);
          const shieldBody = this.makeMesh(new THREE.BoxGeometry(0.07, 0.58, 0.44), this.mat(0x6e4727));
          const shieldRim = this.makeMesh(new THREE.BoxGeometry(0.055, 0.64, 0.50), this.mat(CONFIG.palette.gold, { roughness: 0.35, metalness: 0.65 }));
          const shieldBoss = this.makeMesh(new THREE.OctahedronGeometry(0.09, 0), this.mat(CONFIG.palette.gold, { roughness: 0.35, metalness: 0.65 }));
          shieldBoss.position.x = 0.045;
          const shieldAura = this.createShieldAuraMesh();
          shieldPlate.add(shieldRim, shieldBody, shieldBoss, shieldAura);
          const gripLeather = this.mat(0x3b2616);
          const gripPost = this.makeMesh(new THREE.BoxGeometry(0.075, 0.04, 0.05), gripLeather);
          gripPost.position.set(0.045, 0, 0);
          const gripBar = this.makeMesh(new THREE.BoxGeometry(0.03, 0.04, 0.17), gripLeather);
          gripBar.position.set(0, 0, 0);
          shieldGroup.add(shieldPlate, gripPost, gripBar);
          leftArm.elbow.add(shieldGroup);

          const weaponMount = new THREE.Group();
          weaponMount.position.set(fistR.x, fistR.y - 0.0185, -0.047);
          weaponMount.rotation.x = Math.PI * 0.38;
          rightArm.elbow.add(weaponMount);

          // Slot modular baju/armor
          const modularSlots = { torso: new THREE.Group(), headgear: new THREE.Group(), cape: new THREE.Group(), skirt: new THREE.Group(), base: new THREE.Group() };
          modularSlots.torso.position.copy(spineP).negate();
          bodyPivot.add(modularSlots.base, modularSlots.skirt);
          upper.add(modularSlots.torso);
          const capePivot = new THREE.Group();
          capePivot.position.set(0, 1.50, -0.178).sub(spineP);
          capePivot.add(modularSlots.cape);
          upper.add(capePivot);
          modularSlots.headgear.position.set(0, 0.078, 0.004);
          headGroup.add(modularSlots.headgear);

          // Efek visual tambahan
          const slashArc = this.createSlashArcMesh();
          root.add(slashArc);
          const contactShadow = this.createContactShadow(0.66);
          root.add(contactShadow);
          const buffRing = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.84, 16), new THREE.MeshBasicMaterial({ color: 0xffa638, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }));
          buffRing.rotation.x = -Math.PI * 0.5;
          buffRing.position.y = 0.08;
          buffRing.visible = false;
          root.add(buffRing);

          // Rotasi istirahat tulang: lengan & kaki dilurusbawahkan agar sejajar pivot (rotasi 0 = tergantung lurus)
          const down = new THREE.Vector3(0, -1, 0);
          const rest = (a, b) => new THREE.Quaternion().setFromUnitVectors(P3(b).sub(P3(a)).normalize(), down);
          const neckB = bs[kit.idx.Neck], footL = bs[kit.idx.LeftFoot], footR = bs[kit.idx.RightFoot];
          const drv = {
            lUp: { b: bs[kit.idx.LeftUpLeg], pv: leftLeg.hip, par: null, up: false, rest: leftLeg.restHip, D: rest('LeftUpLeg', 'LeftLeg') },
            lKn: { b: bs[kit.idx.LeftLeg], pv: leftLeg.knee, par: 'lUp', rest: leftLeg.restKnee, D: rest('LeftLeg', 'LeftFoot') },
            rUp: { b: bs[kit.idx.RightUpLeg], pv: rightLeg.hip, par: null, up: false, rest: rightLeg.restHip, D: rest('RightUpLeg', 'RightLeg') },
            rKn: { b: bs[kit.idx.RightLeg], pv: rightLeg.knee, par: 'rUp', rest: rightLeg.restKnee, D: rest('RightLeg', 'RightFoot') },
            lAr: { b: bs[kit.idx.LeftArm], pv: leftArm.shoulder, par: null, up: true, rest: leftArm.restArm, D: rest('LeftArm', 'LeftForeArm') },
            lEl: { b: bs[kit.idx.LeftForeArm], pv: leftArm.elbow, par: 'lAr', rest: leftArm.restElbow, D: rest('LeftForeArm', 'LeftHand') },
            rAr: { b: bs[kit.idx.RightArm], pv: rightArm.shoulder, par: null, up: true, rest: rightArm.restArm, D: rest('RightArm', 'RightForeArm') },
            rEl: { b: bs[kit.idx.RightForeArm], pv: rightArm.elbow, par: 'rAr', rest: rightArm.restElbow, D: rest('RightForeArm', 'RightHand') },
            hd: { b: headBone, pv: headGroup, par: null, up: true, neck: true, rest: headTop.quaternion, D: new THREE.Quaternion() }
          };
          const posture = { upper, spine: bs[kit.idx.Spine], neck: neckB, neckQ: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.05), footL, footR, lean: 0.10, phase: Math.random() * 6 };
          // Jari menggenggam (statis)
          const fingers = [];
          bs.forEach((b, i) => {
            const m = /^(Left|Right)Hand(Index|Middle|Ring|Pinky|Thumb)([1-3])$/.exec(b.name);
            if (!m) return;
            const sg = m[1] === 'Left' ? -1 : 1, th = m[2] === 'Thumb';
            const ang = th ? [0.25, 0.45, 0.5][m[3] - 1] : [0.95, 1.2, 0.85][m[3] - 1];
            b.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), sg * ang * (th ? 0.7 : 1));
            fingers.push(b);
          });

          const modules = { torso: modularSlots.torso };
          const rig = {
            root, bodyPivot, headGroup, skeleton, body, drv, fingers, posture, upper,
            armRestL: leftArm.restArm, armRestR: rightArm.restArm, elbowRestL: leftArm.restElbow,
            leftLeg: leftLeg.hip, rightLeg: rightLeg.hip,
            leftKnee: leftLeg.knee, rightKnee: rightLeg.knee,
            leftArm: leftArm.shoulder, rightArm: rightArm.shoulder,
            leftElbow: leftArm.elbow, rightElbow: rightArm.elbow,
            weaponMount, slashArc, buffRing, shieldGroup, shieldPlate, shieldAura, contactShadow, capePivot,
            baseParts: { leftLeg, rightLeg, leftArm, rightArm }, modularSlots, modules
          };
          this.syncRig(rig);
          this.applyModularArmor(rig, 'valoria_knight');
          return rig;
        },

        /** Samakan pose skeleton dengan pivot rig (panggil setelah rotasi pivot diubah, sebelum render). */
        syncRig(rig) {
          if (!rig || !rig.drv) return;
          const d = rig.drv, ps = rig.posture;
          const T = this._syncTmp || (this._syncTmp = { lean: new THREE.Quaternion(), id: new THREE.Quaternion(), ax: new THREE.Vector3(1, 0, 0) });
          // Postur santai: badan sedikit membungkuk + napas halus (seluruh bagian atas ikut berputar di pinggang)
          const t = performance.now() * 0.001 + ps.phase;
          T.lean.setFromAxisAngle(T.ax, ps.lean + Math.sin(t * 1.7) * 0.007);
          ps.upper.quaternion.copy(T.lean);
          ps.spine.quaternion.copy(T.lean);
          ps.neck.quaternion.copy(ps.neckQ);
          const order = ['lUp', 'lKn', 'rUp', 'rKn', 'lAr', 'lEl', 'rAr', 'rEl', 'hd'];
          const W = {};
          order.forEach((k) => {
            const e = d[k];
            const base = e.par ? W[e.par].pq : (e.up ? T.lean : T.id);
            const Rp = base.clone().multiply(e.rest).multiply(e.pv.quaternion);
            const Rw = Rp.clone().multiply(e.D);
            let pw = e.par ? W[e.par].rw : (e.up ? T.lean : T.id);
            if (e.neck) pw = pw.clone().multiply(ps.neckQ);
            e.b.quaternion.copy(pw.clone().conjugate().multiply(Rw));
            W[k] = { pq: Rp, rw: Rw };
          });
          // Telapak kaki tetap hampir datar saat kaki bergerak
          [['lKn', ps.footL], ['rKn', ps.footR]].forEach(([k, fb]) => {
            fb.quaternion.copy(W[k].rw).conjugate().slerp(T.id, 0.4);
          });
          // Kain menggantung (tabard) berayun mengikuti kaki
          const tp = rig.modularSlots.torso.children;
          for (let i = 0; i < tp.length; i++) {
            const c = tp[i];
            if (c.userData.sway) {
              const fwd = Math.max(-rig.leftLeg.rotation.x, -rig.rightLeg.rotation.x, 0), back = Math.max(rig.leftLeg.rotation.x, rig.rightLeg.rotation.x, 0);
              c.rotation.x = -Math.min(fwd * 0.5, 0.55) + Math.min(back * 0.12, 0.1) - 0.04;
            }
          }
        },

        /** Rotasi gabungan rantai (badan atas → lengan kiri → siku) di ruang badan; dipakai orientasi perisai. */
        armChainQ(rig, out) {
          return out.copy(rig.upper.quaternion).multiply(rig.armRestL).multiply(rig.leftArm.quaternion).multiply(rig.elbowRestL).multiply(rig.leftElbow.quaternion);
        },

