        /* =====================================================================
           Armor modular per-slot: helm / chest (baju) / legs (celana) / boots (sepatu) / cape (jubah)
           Semua bagian dibentuk dari profil badan GLB (loft / cangkang berkulit) agar pas di badan.
           ===================================================================== */
        _clearArmorGroup(g) {
          g.traverse((o) => { if (o.geometry && !o.userData.keepGeo) o.geometry.dispose(); });
          g.clear();
        },

        _armorPal(style) {
          this._armorPalCache = this._armorPalCache || {};
          if (this._armorPalCache[style]) return this._armorPalCache[style];
          let p = null;
          const M = (c, o) => this.mat(c, o), S = (c, o) => this._skMat(c, o);
          if (style === 'knight') {
            p = { steel: M(0xcfd6de, { roughness: 0.4, metalness: 0.58 }), steelDark: M(0x6b747e, { roughness: 0.48, metalness: 0.5 }), crimson: M(0xb8352a, { roughness: 0.78 }), gold: M(0xe8be5a, { roughness: 0.32, metalness: 0.7 }), leather: M(0x4f3320),
              sSteel: S(0xcfd6de, { roughness: 0.4, metalness: 0.58 }), sSteelDark: S(0x6b747e, { roughness: 0.48, metalness: 0.5 }), sLeather: S(0x4f3320) };
          } else if (style === 'ranger') {
            p = { forest: M(0x35633f, { roughness: 0.88 }), forestDark: M(0x26482e, { roughness: 0.9 }), leather: M(0x7a5434, { roughness: 0.82 }), leatherDark: M(0x4d331e, { roughness: 0.86 }), brass: M(0xc9a34e, { roughness: 0.4, metalness: 0.55 }),
              sForest: S(0x35633f, { roughness: 0.88 }), sLeather: S(0x7a5434, { roughness: 0.82 }), sLeatherDark: S(0x4d331e, { roughness: 0.86 }) };
          } else if (style === 'paladin') {
            p = { gold: M(0xe8be5a, { roughness: 0.28, metalness: 0.72 }), silver: M(0xe8eef5, { roughness: 0.26, metalness: 0.76 }), royalBlue: M(0x2b4f94, { roughness: 0.72 }),
              sSilver: S(0xe8eef5, { roughness: 0.26, metalness: 0.76 }), sBlue: S(0x2b4f94, { roughness: 0.72 }), sGold: S(0xe8be5a, { roughness: 0.28, metalness: 0.72 }) };
          } else if (style === 'rogue') {
            p = { charcoal: M(0x2c303a, { roughness: 0.85, metalness: 0.15 }), slate: M(0x414854, { roughness: 0.6, metalness: 0.35 }), wine: M(0x702d41, { roughness: 0.8 }),
              sCharcoal: S(0x2c303a, { roughness: 0.85, metalness: 0.15 }), sSlate: S(0x414854, { roughness: 0.6, metalness: 0.35 }), sWine: S(0x702d41, { roughness: 0.8 }) };
          } else if (style === 'viking') {
            p = { tunic: M(0x6b4a2f, { roughness: 0.9 }), dark: M(0x3f2b1c, { roughness: 0.9 }), fur: M(0xdcd4c4, { roughness: 1 }), iron: M(0x8a929c, { roughness: 0.45, metalness: 0.55 }), gold: M(0xe8be5a, { roughness: 0.3, metalness: 0.7 }),
              sTunic: S(0x6b4a2f, { roughness: 0.9 }), sDark: S(0x3f2b1c, { roughness: 0.9 }), sFur: S(0xdcd4c4, { roughness: 1 }), sIron: S(0x8a929c, { roughness: 0.45, metalness: 0.55 }) };
          } else if (style === 'mage') {
            p = { robe: M(0x34478a), robeDark: M(0x5a3a8a), gold: M(0xe8be5a, { roughness: 0.3, metalness: 0.7 }), sRobe: S(0x34478a), sRobeDark: S(0x5a3a8a), sGold: S(0xe8be5a, { roughness: 0.3, metalness: 0.7 }) };
          }
          this._armorPalCache[style] = p;
          return p;
        },

        /** Pakaian dasar (slot 'none' atau lapisan di bawah armor): kemeja, celana, sepatu. */
        _baseWear(rig, slot) {
          const B = this._baseWearMats || (this._baseWearMats = {
            shirt: this._skMat(0x5e4630), pants: this._skMat(0x372d25), boot: this._skMat(0x2c1c11), shin: this._skMat(0x45301f)
          });
          const kit = this._kit(), R = kit.R, g = rig.modularSlots.base;
          const add = (k, t, off, m) => { const sh = this._skinShell(rig, k, t, off, m); sh.userData.baseKey = k; g.add(sh); return sh; };
          if (slot === 'chest') {
            add('b_shirt', R.torso(1.0), 0.013, B.shirt);
            { const bl = this._loft([1.0, 1.04, 1.08], 0.022, this.mat(0x2e2016)); bl.userData.slot = 'chest'; rig.modularSlots.torso.add(bl); const cl = this._collar(this.mat(0x5e4630)); cl.userData.slot = 'chest'; rig.modularSlots.torso.add(cl); }
            add('b_slL', R.sleeve('L', 0.15), 0.013, B.shirt); add('b_slR', R.sleeve('R', 0.15), 0.013, B.shirt);
          } else if (slot === 'legs') {
            add('b_pants', R.legs(0.50, 1.06), 0.010, B.pants);
          } else if (slot === 'boots') {
            add('b_shin', R.low(0.12, 0.61), 0.015, B.shin);
            add('b_boot', R.low(0, 0.12), 0.016, B.boot);
          }
        },

        _applyExtraStyle(rig, slot, st) {
          this.applyArmorSlot(rig, slot, 'none');
          const V = st === 'viking', P = this._armorPal(st);
          const mk = (g, m) => this.makeMesh(g, m);
          const bp = rig.baseParts, both = (l, r, f) => { l.add(f(1)); r.add(f(-1)); };
          const kit = this._kit(), R = kit.R;
          const sh = (k, t, off, m) => rig.modularSlots.base.add(this._skinShell(rig, k, t, off, m));
          if (slot === 'helm') {
            const g = rig.modularSlots.headgear;
            if (V) {
              const d = mk(new THREE.CylinderGeometry(0.108, 0.122, 0.085, 8), P.iron); d.position.y = 0.082;
              const dome = mk(new THREE.SphereGeometry(0.108, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), P.iron); dome.scale.y = 0.62; dome.position.y = 0.124;
              const bd = mk(new THREE.CylinderGeometry(0.128, 0.128, 0.022, 8), P.dark); bd.position.y = 0.04;
              const ng = mk(new THREE.BoxGeometry(0.022, 0.085, 0.024), P.iron); ng.position.set(0, -0.005, 0.138);
              g.add(d, dome, bd, ng);
              [1, -1].forEach((sg) => { const h = mk(new THREE.ConeGeometry(0.026, 0.17, 5), P.fur); h.position.set(sg * 0.125, 0.15, 0); h.rotation.z = -sg * 0.75; g.add(h); });
            } else {
              const br = mk(new THREE.CylinderGeometry(0.24, 0.24, 0.016, 10), P.robeDark); br.position.y = 0.055;
              const cn = mk(new THREE.ConeGeometry(0.125, 0.36, 8), P.robe); cn.position.set(0, 0.24, -0.025); cn.rotation.x = -0.2;
              const bd = mk(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 8), P.gold); bd.position.y = 0.075;
              g.add(br, cn, bd);
            }
          } else if (slot === 'chest') {
            const t = rig.modularSlots.torso, a = V ? P.sTunic : P.sRobe, b = V ? P.dark : P.robeDark;
            sh('x_tor' + st, R.torso(1.0), 0.016, a);
            sh('x_slL' + st, R.sleeve('L', V ? 0.20 : 0.28), 0.018, a); sh('x_slR' + st, R.sleeve('R', V ? 0.20 : 0.28), 0.018, a);
            t.add(this._loft([0.99, 1.03, 1.07], 0.022, b));
            t.add(this._collar(V ? P.fur : P.robeDark));
            if (V) {
              t.add(this._loft([1.44, 1.48, 1.54], 0.03, P.fur, { seg: 12 }));
              both(bp.leftArm.pauldronMount, bp.rightArm.pauldronMount, (sg) => { const f = mk(new THREE.SphereGeometry(0.085, 7, 5), P.fur); f.scale.set(1.15, 0.8, 1.1); f.position.set(sg * 0.025, 0.02, 0); return f; });
              both(bp.leftArm.bracerMount, bp.rightArm.bracerMount, () => { const x = mk(new THREE.CylinderGeometry(0.055, 0.046, 0.13, 7), P.iron); x.position.y = -0.14; return x; });
            } else {
              t.add(this._loft([1.46, 1.5], 0.026, P.gold));
              const stripR = (planes) => { const r = R.torso(1.0); return { test: r.test, planes: r.planes.concat(planes) }; };
              sh('m_pn', stripR([[1, 0, 0, 0.05], [-1, 0, 0, 0.05], [0, 0, -1, 0], [0, 1, 0, 1.42]]), 0.026, P.sRobeDark);
              sh('m_sp', stripR([[1, 0, 0, 0.012], [-1, 0, 0, 0.012], [0, 0, -1, 0], [0, 1, 0, 1.42]]), 0.03, P.sGold);
              both(bp.leftArm.pauldronMount, bp.rightArm.pauldronMount, (sg) => { const d = mk(new THREE.SphereGeometry(0.075, 7, 5), P.gold); d.position.set(sg * 0.02, 0.02, 0); return d; });
              both(bp.leftArm.bracerMount, bp.rightArm.bracerMount, () => { const x = mk(new THREE.CylinderGeometry(0.052, 0.085, 0.16, 8), b); x.position.y = -0.14; return x; });
            }
          } else if (slot === 'legs') {
            const lm = V ? P.sDark : P.sRobe;
            sh('x_leg' + st, R.legs(0.50, 1.06), 0.013, lm);
            const k = rig.modularSlots.skirt;
            if (V) {
              [[1, kit.prof(0.95).zf + 0.03, -1], [0, kit.prof(0.95).zb - 0.03, 1]].forEach(([fr, z, dr]) => { const f = this._cloth(0.17, 0.3, P.tunic, { dir: dr, bot: 1.08 }); f.position.set(0, 1.0, z); k.add(f); });
              k.add(this._loft([0.98, 1.02, 1.05], 0.03, P.fur));
            } else {
              k.add(this._loft([1.0, 0.8, 0.55, 0.32], 0.03, P.robe, { flare: (y) => (1.0 - y) * 0.2, profY: () => 0.95, seg: 12 }));
              k.add(this._loft([0.34, 0.32], 0.034 + 0.13, P.gold, { profY: () => 0.95, seg: 12 }));
            }
          } else if (slot === 'boots') {
            const a = V ? P.sTunic : P.sRobe, bb = V ? P.sDark : P.sRobeDark;
            sh('x_shin' + st, R.low(0.12, 0.61), 0.014, a); sh('x_boot' + st, R.low(0, 0.12), 0.016, bb);
            both(bp.leftLeg.greaveMount, bp.rightLeg.greaveMount, () => { const c = V ? mk(new THREE.CylinderGeometry(0.075, 0.085, 0.09, 8), P.fur) : mk(new THREE.CylinderGeometry(0.062, 0.062, 0.025, 8), P.gold); c.position.y = V ? -0.36 : -0.38; return c; });
          } else if (slot === 'cape') {
            const c = rig.modularSlots.cape;
            if (V) {
              const m = this._cloth(0.4, 0.58, P.tunic, { dir: 1, bend: 0.05 }); m.position.set(0, 0, -0.02);
              const f = mk(new THREE.BoxGeometry(0.46, 0.07, 0.06), P.fur); f.position.set(0, -0.03, -0.02);
              c.add(m, f);
            } else {
              const m = this._cloth(0.4, 0.84, P.robeDark, { dir: 1, bend: 0.05, bot: 1.18 }); m.position.set(0, 0, -0.02);
              const s2 = mk(new THREE.OctahedronGeometry(0.035, 0), P.gold); s2.position.set(0, -0.06, 0.0);
              c.add(m, s2);
            }
          }
        },

        /** Pasang satu slot armor dengan gaya tertentu ('none' = lepas / pakaian dasar). */
        applyArmorSlot(rig, slot, style) {
          if (!rig || !rig.modularSlots) return;
          const bp = rig.baseParts, kit = this._kit(), R = kit.R;
          const P = style && style !== 'none' ? this._armorPal(style) : null;
          const addBoth = (mountL, mountR, builder) => { mountL.add(builder(1)); mountR.add(builder(-1)); };
          const mk = (g, m) => this.makeMesh(g, m);
          const base = rig.modularSlots.base;
          const sh = (k, t, off, m) => base.add(this._skinShell(rig, k, t, off, m));
          const clearSlotShells = (slotKey) => { for (let i = base.children.length - 1; i >= 0; i--) { const c = base.children[i]; if (c.userData.slot === slotKey) { base.remove(c); } } };
          const tagNew = (slotKey, from) => { for (let i = from; i < base.children.length; i++) base.children[i].userData.slot = slotKey; };

          // ------------------------------------------------ HELM
          if (slot === 'helm') {
            const headgear = rig.modularSlots.headgear;
            this._clearArmorGroup(headgear);
            if (!P) return;
            if (style === 'viking' || style === 'mage') { this._applyExtraStyle(rig, slot, style); return; }
            if (style === 'knight') {
              const { steel, steelDark, crimson, gold } = P;
              const helm = mk(new THREE.CylinderGeometry(0.108, 0.122, 0.085, 10), steelDark); helm.position.set(0, 0.082, 0);
              const dome = mk(new THREE.SphereGeometry(0.108, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), steelDark); dome.scale.y = 0.62; dome.position.set(0, 0.124, 0);
              const brim = mk(new THREE.CylinderGeometry(0.128, 0.128, 0.02, 10), gold); brim.position.set(0, 0.04, 0);
              const crest = mk(new THREE.BoxGeometry(0.032, 0.06, 0.2), crimson); crest.position.set(0, 0.2, -0.01);
              const nasal = mk(new THREE.BoxGeometry(0.02, 0.095, 0.022), steel); nasal.position.set(0, -0.005, 0.139);
              const cheekL = mk(new THREE.BoxGeometry(0.016, 0.1, 0.085), steelDark); cheekL.position.set(0.1, -0.015, 0.06);
              const cheekR = cheekL.clone(); cheekR.position.x = -0.1;
              headgear.add(helm, dome, brim, crest, nasal, cheekL, cheekR);
            } else if (style === 'ranger') {
              const { forest, forestDark } = P;
              const hood = new THREE.Group();
              hood.add(mk(new THREE.SphereGeometry(0.15, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.52), forest),
                mk(new THREE.SphereGeometry(0.15, 10, 5, Math.PI / 2 + 0.9, Math.PI * 2 - 1.8, Math.PI * 0.5, Math.PI * 0.3), forest));
              hood.scale.set(1.0, 1.0, 1.08); hood.position.set(0, 0.03, -0.012);
              const hoodTip = mk(new THREE.ConeGeometry(0.075, 0.2, 5), forestDark); hoodTip.position.set(0, 0.0, -0.18); hoodTip.rotation.x = -Math.PI * 0.55;
              headgear.add(hood, hoodTip);
            } else if (style === 'paladin') {
              const { gold, silver, royalBlue } = P;
              const helm = mk(new THREE.CylinderGeometry(0.11, 0.124, 0.09, 10), silver); helm.position.set(0, 0.085, 0);
              const dome = mk(new THREE.SphereGeometry(0.11, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), silver); dome.scale.y = 0.62; dome.position.set(0, 0.13, 0);
              const crown = mk(new THREE.CylinderGeometry(0.13, 0.126, 0.028, 8), gold); crown.position.set(0, 0.043, 0);
              const wing = mk(new THREE.BoxGeometry(0.018, 0.09, 0.075), gold); wing.position.set(0.12, 0.1, -0.02); wing.rotation.z = -0.5;
              const wing2 = wing.clone(); wing2.position.x = -0.12; wing2.rotation.z = 0.5;
              const plume = mk(new THREE.BoxGeometry(0.034, 0.1, 0.2), royalBlue); plume.position.set(0, 0.21, -0.04);
              headgear.add(helm, dome, crown, wing, wing2, plume);
            } else if (style === 'rogue') {
              const { charcoal, wine } = P;
              const hood = new THREE.Group();
              hood.add(mk(new THREE.SphereGeometry(0.152, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.52), charcoal),
                mk(new THREE.SphereGeometry(0.152, 10, 5, Math.PI / 2 + 0.9, Math.PI * 2 - 1.8, Math.PI * 0.5, Math.PI * 0.3), charcoal));
              hood.scale.set(1.0, 1.0, 1.08); hood.position.set(0, 0.03, -0.012);
              const mask = mk(new THREE.BoxGeometry(0.13, 0.05, 0.07), wine); mask.position.set(0, -0.082, 0.07);
              headgear.add(hood, mask);
            }
            return;
          }

          // ------------------------------------------------ CHEST (baju + bahu + bracer)
          if (slot === 'chest') {
            const torso = rig.modularSlots.torso;
            this._clearArmorGroup(torso);
            [bp.leftArm.pauldronMount, bp.rightArm.pauldronMount, bp.leftArm.bracerMount, bp.rightArm.bracerMount].forEach((g) => this._clearArmorGroup(g));
            clearSlotShells('chest');
            const from = base.children.length;
            if (!P || style === 'viking' || style === 'mage') {
              if (P) this._applyExtraStyle(rig, slot, style); else this._baseWear(rig, 'chest');
              tagNew('chest', from);
              return;
            }
            const pf = (y) => kit.prof(y);
            const frontCloth = (w, h, m) => { const g = new THREE.Group(); g.position.set(0, 1.03, pf(1.0).zf + 0.03); g.userData.sway = 1; g.add(this._cloth(w, h, m, { dir: -1 })); return g; };
            const backCloth = (w, h, m) => { const g = new THREE.Group(); g.position.set(0, 1.03, pf(0.95).zb - 0.035); g.add(this._cloth(w, h, m, { dir: 1 })); return g; };
            const strip = (planes) => { const r = R.torso(1.0); return { test: r.test, planes: r.planes.concat(planes) }; };
            const beltY = 1.03;
            const buckleZ = pf(beltY).zf + 0.03;
            if (style === 'knight') {
              const { steel, steelDark, crimson, gold, leather, sSteel, sSteelDark, sLeather } = P;
              sh('k_tor', R.torso(1.0), 0.014, sSteelDark);
              sh('k_slL', R.sleeve('L', 0.27), 0.016, sSteel); sh('k_slR', R.sleeve('R', 0.27), 0.016, sSteel);
              torso.add(this._loft([1.13, 1.2, 1.28, 1.36, 1.44, 1.5], 0.026, steel));
              torso.add(this._loft([1.46, 1.5, 1.54], 0.032, steelDark, { seg: 10 }));
              const tabardF = frontCloth(0.2, 0.4, crimson), tabardB = backCloth(0.2, 0.38, crimson);
              torso.add(this._loft([1.0, 1.04, 1.08], 0.03, leather));
              const buckle = mk(new THREE.BoxGeometry(0.07, 0.06, 0.025), gold); buckle.position.set(0, beltY + 0.02, buckleZ + 0.008);
              torso.add(tabardF, tabardB, buckle);
              addBoth(bp.leftArm.pauldronMount, bp.rightArm.pauldronMount, (sg) => {
                const g = new THREE.Group();
                const p1 = mk(new THREE.SphereGeometry(0.098, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.62), steel); p1.scale.set(1.2, 0.98, 1.15); p1.position.set(sg * 0.02, 0.025, 0);
                const trim = mk(new THREE.CylinderGeometry(0.1, 0.1, 0.022, 8), gold); trim.position.set(sg * 0.02, -0.04, 0);
                g.add(p1, trim); return g;
              });
              addBoth(bp.leftArm.bracerMount, bp.rightArm.bracerMount, () => { const b = mk(new THREE.CylinderGeometry(0.058, 0.048, 0.15, 8), steel); b.position.y = -0.14; return b; });
            } else if (style === 'ranger') {
              const { forest, forestDark, leather, leatherDark, brass, sForest, sLeather, sLeatherDark } = P;
              sh('r_tor', R.torso(1.0), 0.013, sForest);
              sh('r_slL', R.sleeve('L', 0.28), 0.014, sForest); sh('r_slR', R.sleeve('R', 0.28), 0.014, sForest);
              torso.add(this._loft([1.1, 1.18, 1.26, 1.34, 1.42], 0.024, leather));
              { const nx = 0.85, ny = -0.5, nn = Math.hypot(nx, ny), ax = nx / nn, ay = ny / nn, d0 = ax * 0.06 + ay * 1.3, w = 0.032;
                sh('r_strap', strip([[ax, ay, 0, d0 + w], [-ax, -ay, 0, -d0 + w]]), 0.038, sLeatherDark); }
              torso.add(this._loft([1.0, 1.04, 1.08], 0.03, leatherDark));
              const pouch = mk(new THREE.BoxGeometry(0.08, 0.09, 0.06), leather); pouch.position.set(pf(1.02).hw + 0.045, 1.0, 0.05);
              const buckle = mk(new THREE.BoxGeometry(0.055, 0.055, 0.022), brass); buckle.position.set(0, beltY + 0.01, buckleZ + 0.01);
              const scarf = this._loft([1.45, 1.5, 1.55], 0.04, forestDark, { seg: 10 });
              torso.add(pouch, buckle, scarf);
              bp.leftArm.pauldronMount.add(mk(new THREE.SphereGeometry(0.085, 7, 4, 0, Math.PI * 2, 0, Math.PI * 0.55), leather));
              addBoth(bp.leftArm.bracerMount, bp.rightArm.bracerMount, () => { const b = mk(new THREE.CylinderGeometry(0.055, 0.046, 0.14, 7), leather); b.position.y = -0.14; return b; });
            } else if (style === 'paladin') {
              const { gold, silver, royalBlue, sSilver, sBlue, sGold } = P;
              sh('p_tor', R.torso(1.0), 0.014, sSilver);
              sh('p_slL', R.sleeve('L', 0.27), 0.016, sSilver); sh('p_slR', R.sleeve('R', 0.27), 0.016, sSilver);
              torso.add(this._loft([1.11, 1.18, 1.26, 1.34, 1.42, 1.5], 0.03, silver));
              torso.add(this._loft([1.47, 1.52], 0.036, gold, { seg: 10 }));
              const tabardF = frontCloth(0.22, 0.46, royalBlue), tabardB = backCloth(0.22, 0.42, royalBlue);
              sh('p_cv', strip([[1, 0, 0, 0.02], [-1, 0, 0, 0.02], [0, 0, -1, 0], [0, -1, 0, -1.14], [0, 1, 0, 1.36]]), 0.046, sGold);
              sh('p_ch', strip([[1, 0, 0, 0.075], [-1, 0, 0, 0.075], [0, 0, -1, 0], [0, -1, 0, -1.27], [0, 1, 0, 1.31]]), 0.046, sGold);
              torso.add(this._loft([1.0, 1.05, 1.09], 0.032, gold), tabardF, tabardB);
              addBoth(bp.leftArm.pauldronMount, bp.rightArm.pauldronMount, (sg) => {
                const g = new THREE.Group();
                const dome = mk(new THREE.SphereGeometry(0.105, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.64), gold); dome.scale.set(1.25, 1.0, 1.15);
                const trim = mk(new THREE.CylinderGeometry(0.108, 0.108, 0.02, 8), silver); trim.position.set(0, -0.05, 0); trim.scale.x = 1.25;
                g.add(dome, trim); return g;
              });
              addBoth(bp.leftArm.bracerMount, bp.rightArm.bracerMount, () => { const b = mk(new THREE.CylinderGeometry(0.06, 0.05, 0.15, 8), gold); b.position.y = -0.14; return b; });
            } else if (style === 'rogue') {
              const { charcoal, slate, wine, sCharcoal } = P;
              sh('g_tor', R.torso(0.98), 0.013, sCharcoal);
              sh('g_slL', R.sleeve('L', 0.28), 0.014, sCharcoal); sh('g_slR', R.sleeve('R', 0.28), 0.014, sCharcoal);
              torso.add(this._loft([1.1, 1.18, 1.28, 1.38, 1.46], 0.022, charcoal));
              torso.add(this._loft([1.0, 1.04, 1.08], 0.03, wine));
              torso.add(this._loft([1.46, 1.52, 1.58], 0.045, wine, { seg: 10 }));
              addBoth(bp.leftArm.pauldronMount, bp.rightArm.pauldronMount, (sg) => { const pad = mk(new THREE.ConeGeometry(0.09, 0.12, 6), slate); pad.rotation.z = -sg * 0.95; pad.position.set(sg * 0.04, 0.03, 0); return pad; });
              addBoth(bp.leftArm.bracerMount, bp.rightArm.bracerMount, () => { const b = mk(new THREE.CylinderGeometry(0.054, 0.046, 0.15, 7), slate); b.position.y = -0.14; return b; });
            }
            const CC = { knight: P.steelDark, ranger: P.forestDark, paladin: P.gold, rogue: P.wine }[style];
            if (CC) torso.add(this._collar(CC));
            tagNew('chest', from);
            return;
          }

          // ------------------------------------------------ LEGS (celana + pelindung pinggul)
          if (slot === 'legs') {
            const skirt = rig.modularSlots.skirt;
            this._clearArmorGroup(skirt);
            clearSlotShells('legs');
            const from = base.children.length;
            if (!P || style === 'viking' || style === 'mage') {
              if (P) this._applyExtraStyle(rig, slot, style); else this._baseWear(rig, 'legs');
              tagNew('legs', from);
              return;
            }
            if (style === 'knight') {
              const { steel, steelDark, sSteelDark } = P;
              sh('k_leg', R.legs(0.50, 1.06), 0.011, sSteelDark);
              skirt.add(this._loft([1.03, 0.97, 0.9, 0.84], 0.034, steel, { profY: () => 0.95, flare: (y) => (1.03 - y) * 0.2, seg: 14 }));
            } else if (style === 'ranger') {
              const { forestDark, leatherDark, sLeatherDark } = P;
              sh('r_leg', R.legs(0.50, 1.06), 0.010, sLeatherDark);
              skirt.add(this._loft([1.0, 0.9, 0.8, 0.72], 0.03, forestDark, { flare: (y) => (1.0 - y) * 0.2, profY: () => 0.95 }));
            } else if (style === 'paladin') {
              const { silver, sSilver, sBlue } = P;
              sh('p_hip', R.legs(0.9, 1.06), 0.010, sBlue);
              sh('p_thigh', R.legs(0.50, 0.9), 0.011, sSilver);
            } else if (style === 'rogue') {
              const { charcoal, sCharcoal } = P;
              sh('g_leg', R.legs(0.50, 1.06), 0.010, sCharcoal);
              const bz = kit.prof(0.95).zb;
              const tl = mk(new THREE.BoxGeometry(0.15, 0.3, 0.025), charcoal); tl.position.set(0.09, 0.82, bz - 0.04);
              const tr = tl.clone(); tr.position.x = -0.09;
              skirt.add(tl, tr);
            }
            tagNew('legs', from);
            return;
          }

          // ------------------------------------------------ BOOTS (sepatu + greave)
          if (slot === 'boots') {
            this._clearArmorGroup(bp.leftLeg.greaveMount);
            this._clearArmorGroup(bp.rightLeg.greaveMount);
            clearSlotShells('boots');
            const from = base.children.length;
            if (!P || style === 'viking' || style === 'mage') {
              if (P) this._applyExtraStyle(rig, slot, style); else this._baseWear(rig, 'boots');
              tagNew('boots', from);
              return;
            }
            const shin = (key, ms, mb, o1, o2) => { sh(key + '_s', R.low(0.12, 0.61), o1, ms); sh(key + '_b', R.low(0, 0.12), o2, mb); };
            if (style === 'knight') {
              const { steel, sSteelDark } = P;
              shin('k_bt', sSteelDark, sSteelDark, 0.014, 0.018);
              addBoth(bp.leftLeg.greaveMount, bp.rightLeg.greaveMount, () => { const gr = mk(new THREE.CylinderGeometry(0.068, 0.056, 0.3, 8), steel); gr.position.y = -0.2; return gr; });
            } else if (style === 'ranger') {
              const { sLeather, sLeatherDark, brass } = P;
              shin('r_bt', sLeather, sLeatherDark, 0.013, 0.017);
              addBoth(bp.leftLeg.greaveMount, bp.rightLeg.greaveMount, () => { const cuff = mk(new THREE.CylinderGeometry(0.066, 0.064, 0.035, 8), brass); cuff.position.y = -0.04; return cuff; });
            } else if (style === 'paladin') {
              const { gold, silver, sSilver, sGold } = P;
              shin('p_bt', sSilver, sGold, 0.014, 0.018);
              addBoth(bp.leftLeg.greaveMount, bp.rightLeg.greaveMount, () => { const gr = mk(new THREE.CylinderGeometry(0.072, 0.058, 0.3, 8), silver); gr.position.y = -0.2; return gr; });
            } else if (style === 'rogue') {
              const { sCharcoal, sSlate, wine } = P;
              shin('g_bt', sCharcoal, sSlate, 0.013, 0.017);
              addBoth(bp.leftLeg.greaveMount, bp.rightLeg.greaveMount, () => { const strap = mk(new THREE.CylinderGeometry(0.063, 0.06, 0.025, 7), wine); strap.position.y = -0.3; return strap; });
            }
            tagNew('boots', from);
            return;
          }

          // ------------------------------------------------ CAPE (jubah)
          if (slot === 'cape') {
            const cape = rig.modularSlots.cape;
            this._clearArmorGroup(cape);
            if (!P) return;
            if (style === 'viking' || style === 'mage') { this._applyExtraStyle(rig, slot, style); return; }
            const W = 0.37;
            if (style === 'knight') {
              const m = this._cloth(W - 0.02, 0.74, P.crimson, { dir: 1, bend: 0.05, bot: 1.15 }); m.position.set(0, 0, -0.02); cape.add(m);
            } else if (style === 'ranger') {
              const m = this._cloth(W - 0.06, 0.56, P.forestDark, { dir: 1, bend: 0.045, bot: 1.1 }); m.position.set(0, 0, -0.02); cape.add(m);
            } else if (style === 'paladin') {
              const m = this._cloth(W, 0.80, P.royalBlue, { dir: 1, bend: 0.05, bot: 1.2 }); m.position.set(0, 0, -0.02);
              const t = mk(new THREE.BoxGeometry(W * 1.2 + 0.02, 0.04, 0.03), P.gold); t.position.set(0, -0.79, 0.02);
              cape.add(m, t);
            } else if (style === 'rogue') {
              const m = this._cloth(W - 0.04, 0.70, P.charcoal, { dir: 1, bend: 0.05, bot: 1.12 }); m.position.set(0, 0, -0.02); cape.add(m);
            }
          }
        },

        /**
         * Pasang banyak slot sekaligus.
         * spec = id set ('valoria_knight', dst.) ATAU objek { helm, chest, legs, boots, cape }.
         */
        _syncBaseClothingVisibility(rig, loadout) {
          const base = rig && rig.modularSlots && rig.modularSlots.base;
          if (!base) return;
          const chestWorn = !!(loadout && loadout.chest && loadout.chest !== 'none');
          const legsWorn = !!(loadout && loadout.legs && loadout.legs !== 'none');
          base.children.forEach((obj) => {
            const k = obj.userData && obj.userData.baseKey;
            if (k === 'b_shirt' || k === 'b_slL' || k === 'b_slR') obj.visible = !chestWorn;
            if (k === 'b_pants') obj.visible = !legsWorn;
          });
        },

        applyModularArmor(rig, spec) {
          if (!rig || !rig.modularSlots) return;
          let loadout = spec;
          if (typeof spec === 'string') {
            const set = CONFIG.armors.find((a) => a.id === spec) || CONFIG.armors[0];
            loadout = set.parts;
          }
          CONFIG.armorSlots.forEach((slot) => this.applyArmorSlot(rig, slot.id, (loadout && loadout[slot.id]) || 'none'));
          this._syncBaseClothingVisibility(rig, loadout);
        },

