import * as THREE from 'three';
import config from './config.json' with { type: 'json' };

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

/**
 * Sistem Dunia / Bangunan & Dekorasi Valoria v2.
 * Dipindahkan secara modular dari 011d_bangunan_dan_dekorasi.js,
 * 011cb_buildings_decor.js, dan 012a_tree_factory.js.
 */
export function createWorldSystem() {
  let scene = null;
  let rootGroup = null;
  const matCache = new Map();
  const disposables = [];
  const animatedFlags = [];
  const animatedGlows = [];
  const smokePuffs = [];
  const shaderUniforms = { uTime: { value: 0 } };
  let elapsedTime = 0;

  function mat(hex, opts = {}) {
    const key = `${hex}_${opts.roughness ?? 0.85}_${opts.metalness ?? 0.05}_${opts.emissive ?? 0}_${opts.emissiveIntensity ?? 0}`;
    if (matCache.has(key)) return matCache.get(key);
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      flatShading: true,
      roughness: opts.roughness ?? 0.85,
      metalness: opts.metalness ?? 0.05,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 0,
    });
    matCache.set(key, m);
    disposables.push(m);
    return m;
  }

  function makeMesh(geo, material) {
    disposables.push(geo);
    return new THREE.Mesh(geo, material);
  }

  function createShopSignTexture(type) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = type === 'blacksmith' ? '#4a2518' : '#2e1f47';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#e0b648';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 240, 112);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(type === 'blacksmith' ? 'PANDAI BESI' : 'ALKIMIA', 128, 66);
    const tex = new THREE.CanvasTexture(canvas);
    disposables.push(tex);
    return tex;
  }

  function createHouse(width = 8.0, depth = 7.0, height = 5.0, roofColor = config.palette.roofRed) {
    const group = new THREE.Group();
    const wallMat = mat(config.palette.plasterCream);
    const stoneMat = mat(config.palette.castleStoneDark);
    const timberMat = mat(config.palette.timber);
    const timberDark = mat(config.palette.timberDark);
    const roofMat = mat(roofColor);
    const ridgeMat = mat(config.palette.roofDark);
    const winMat = mat(config.palette.windowBlue, { roughness: 0.38, emissive: 0x162b4a, emissiveIntensity: 0.18 });
    const interiorMat = mat(0x9a8060);
    const rugMat = mat(0x8f3f35);

    const bodyTop = 0.25;
    const wallH = Math.max(2.6, height - bodyTop);
    const halfW = width * 0.5;
    const halfD = depth * 0.5;
    const doorW = 1.55;
    const doorH = 2.35;
    const wallT = 0.34;

    const plinth = makeMesh(new THREE.BoxGeometry(width + 0.3, 1.15, depth + 0.3), stoneMat);
    plinth.position.y = -0.325;
    group.add(plinth);

    const floor = makeMesh(new THREE.BoxGeometry(width - 0.12, 0.16, depth - 0.12), interiorMat);
    floor.position.set(0, 0.18, 0);
    const rug = makeMesh(new THREE.BoxGeometry(width * 0.43, 0.035, depth * 0.34), rugMat);
    rug.position.set(-width * 0.12, 0.285, -0.02);
    group.add(floor, rug);

    const addWall = (w, h, d, x, y, z, material = wallMat) => {
      const m = makeMesh(new THREE.BoxGeometry(w, h, d), material);
      m.position.set(x, y, z);
      group.add(m);
      return m;
    };
    const wallY = bodyTop + wallH * 0.5;
    const sideW = (width - doorW) * 0.5;
    addWall(sideW, wallH, wallT, -(doorW + sideW) * 0.5, wallY, halfD, wallMat);
    addWall(sideW, wallH, wallT, (doorW + sideW) * 0.5, wallY, halfD, wallMat);
    addWall(width, wallH, wallT, 0, wallY, -halfD, wallMat);
    addWall(wallT, wallH, depth, -halfW, wallY, 0, wallMat);
    addWall(wallT, wallH, depth, halfW, wallY, 0, wallMat);
    addWall(doorW + 0.12, wallH - doorH, wallT, 0, bodyTop + doorH + (wallH - doorH) * 0.5, halfD, wallMat);

    const postGeom = new THREE.BoxGeometry(0.24, wallH + 0.08, 0.24);
    disposables.push(postGeom);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(postGeom, timberMat);
        post.position.set(sx * halfW, wallY, sz * halfD);
        group.add(post);
      }
    }

    const midBeam = makeMesh(new THREE.BoxGeometry(width + 0.22, 0.18, depth + 0.22), timberMat);
    midBeam.position.y = bodyTop + wallH * 0.52;
    const topBeam = makeMesh(new THREE.BoxGeometry(width + 0.24, 0.2, depth + 0.24), timberDark);
    topBeam.position.y = bodyTop + wallH;
    group.add(midBeam, topBeam);

    // Pintu berengsel
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-doorW * 0.5, bodyTop + 0.04, halfD + 0.13);
    const door = makeMesh(new THREE.BoxGeometry(doorW - 0.12, doorH - 0.12, 0.12), mat(0x634124));
    door.position.set((doorW - 0.12) * 0.5, (doorH - 0.12) * 0.5, 0);
    const knob = makeMesh(new THREE.SphereGeometry(0.065, 8, 6), mat(config.palette.gold, { metalness: 0.7 }));
    knob.position.set(doorW - 0.25, 0.94, 0.11);
    doorPivot.add(door, knob);
    group.add(doorPivot);

    // Jendela
    const addWindow = (wx, wy, wz, rotY) => {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      wg.rotation.y = rotY;
      wg.add(makeMesh(new THREE.BoxGeometry(0.86, 0.86, 0.14), timberDark));
      wg.add(makeMesh(new THREE.BoxGeometry(0.66, 0.66, 0.16), winMat));
      wg.add(makeMesh(new THREE.BoxGeometry(0.07, 0.68, 0.18), timberDark));
      wg.add(makeMesh(new THREE.BoxGeometry(0.68, 0.07, 0.18), timberDark));
      group.add(wg);
    };
    const winY = bodyTop + wallH * 0.66;
    addWindow(-width * 0.28, winY, halfD + 0.02, 0);
    addWindow(width * 0.28, winY, halfD + 0.02, 0);
    addWindow(-halfW - 0.02, bodyTop + wallH * 0.45, 0, -Math.PI * 0.5);
    addWindow(halfW + 0.02, bodyTop + wallH * 0.45, 0, Math.PI * 0.5);

    // Atap & cerobong asap
    const wallTopY = bodyTop + wallH;
    const roofHeight = Math.max(1.85, depth * 0.46);
    const slopeLen = Math.hypot(halfD, roofHeight) + 0.5;
    const slopeAngle = Math.atan2(roofHeight, halfD);
    const slabGeom = new THREE.BoxGeometry(width + 0.72, 0.22, slopeLen);
    disposables.push(slabGeom);

    const slopeF = new THREE.Mesh(slabGeom, roofMat);
    slopeF.position.set(0, wallTopY + roofHeight * 0.48, halfD * 0.52);
    slopeF.rotation.x = slopeAngle;
    const slopeB = new THREE.Mesh(slabGeom, roofMat);
    slopeB.position.set(0, wallTopY + roofHeight * 0.48, -halfD * 0.52);
    slopeB.rotation.x = -slopeAngle;
    const ridge = makeMesh(new THREE.BoxGeometry(width + 0.78, 0.24, 0.28), ridgeMat);
    ridge.position.y = wallTopY + roofHeight + 0.04;
    const chimney = makeMesh(new THREE.BoxGeometry(0.68, 2.2, 0.68), stoneMat);
    chimney.position.set(width * 0.28, wallTopY + roofHeight * 0.85, -depth * 0.2);
    group.add(slopeF, slopeB, ridge, chimney);

    return group;
  }

  function createShopHouse(type) {
    const isSmith = type === 'blacksmith';
    const group = new THREE.Group();
    const wallMat = mat(isSmith ? 0xeadbc0 : 0xe9e1cf);
    const stoneMat = mat(config.palette.castleStoneDark);
    const timberMat = mat(config.palette.timber);
    const timberDark = mat(config.palette.timberDark);
    const roofMat = mat(isSmith ? config.palette.roofRed : 0x7b4e43);
    const ridgeMat = mat(isSmith ? config.palette.roofDark : 0x5c362e);
    const awningA = mat(isSmith ? 0xa63a2a : 0x5e3c7f);
    const awningB = mat(0xe6d6b8);

    const width = 4.4;
    const depth = 3.2;
    const plinth = makeMesh(new THREE.BoxGeometry(width + 0.35, 1.15, depth + 0.35), stoneMat);
    plinth.position.y = -0.325;
    group.add(plinth);

    const porchFloor = makeMesh(new THREE.BoxGeometry(width + 0.2, 0.28, 1.15), timberMat);
    porchFloor.position.set(0, 0.11, depth * 0.5 + 0.5);
    group.add(porchFloor);

    const body = makeMesh(new THREE.BoxGeometry(width, 2.85, depth), wallMat);
    body.position.set(0, 0.25 + 1.425, 0);
    group.add(body);

    const counter = makeMesh(new THREE.BoxGeometry(2.58, 0.84, 0.56), timberDark);
    counter.position.set(0, 0.67, 1.72);
    const counterTop = makeMesh(new THREE.BoxGeometry(2.74, 0.11, 0.68), mat(0x9e7448));
    counterTop.position.set(0, 1.13, 1.72);
    group.add(counter, counterTop);

    // Kanopi belang
    const stripes = 6;
    const awningW = 3.24;
    const stripeW = awningW / stripes;
    for (let i = 0; i < stripes; i++) {
      const s = makeMesh(new THREE.BoxGeometry(stripeW + 0.01, 0.11, 1.24), i % 2 === 0 ? awningA : awningB);
      s.position.set(-awningW * 0.5 + stripeW * (i + 0.5), 2.74, 2.08);
      s.rotation.x = 0.28;
      group.add(s);
    }

    // Atap
    const upperW = 4.76;
    const roofHeight = 2.05;
    const halfD = 1.78;
    const slopeLen = Math.hypot(halfD, roofHeight) + 0.48;
    const slopeAngle = Math.atan2(roofHeight, halfD);
    const slabGeom = new THREE.BoxGeometry(upperW + 0.68, 0.22, slopeLen);
    disposables.push(slabGeom);

    const slopeF = new THREE.Mesh(slabGeom, roofMat);
    slopeF.position.set(0, 3.1 + roofHeight * 0.48, halfD * 0.52);
    slopeF.rotation.x = slopeAngle;
    const slopeB = new THREE.Mesh(slabGeom, roofMat);
    slopeB.position.set(0, 3.1 + roofHeight * 0.48, -halfD * 0.52);
    slopeB.rotation.x = -slopeAngle;
    const ridge = makeMesh(new THREE.BoxGeometry(upperW + 0.74, 0.24, 0.28), ridgeMat);
    ridge.position.y = 3.1 + roofHeight + 0.03;
    group.add(slopeF, slopeB, ridge);

    // Cerobong & asap
    const chimX = isSmith ? -1.55 : 1.5;
    const chimZ = -0.68;
    const chimTopY = 3.1 + roofHeight + 0.85;
    const chimney = makeMesh(new THREE.BoxGeometry(0.76, 2.55, 0.76), stoneMat);
    chimney.position.set(chimX, chimTopY - 1.25, chimZ);
    group.add(chimney);

    const smokeGeom = new THREE.IcosahedronGeometry(0.28, 0);
    disposables.push(smokeGeom);
    for (let i = 0; i < 3; i++) {
      const sMat = new THREE.MeshStandardMaterial({
        color: 0xe6e4de,
        flatShading: true,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      });
      disposables.push(sMat);
      const puff = new THREE.Mesh(smokeGeom, sMat);
      puff.position.set(chimX, chimTopY + 0.25, chimZ);
      group.add(puff);
      smokePuffs.push({ mesh: puff, baseX: chimX, baseY: chimTopY + 0.28, baseZ: chimZ, phase: i * 0.33, speed: 0.24 });
    }

    // Papan nama toko
    const signTex = createShopSignTexture(type);
    const signBoard = makeMesh(new THREE.BoxGeometry(1.42, 0.68, 0.09), timberDark);
    signBoard.position.set(0, 3.16, 2.28);
    const signFaceMat = new THREE.MeshBasicMaterial({ map: signTex });
    disposables.push(signFaceMat);
    const signFront = makeMesh(new THREE.PlaneGeometry(1.32, 0.6), signFaceMat);
    signFront.position.set(0, 3.16, 2.33);
    group.add(signBoard, signFront);

    // Properti khas toko
    if (isSmith) {
      const ember = makeMesh(new THREE.OctahedronGeometry(0.22, 0), mat(0xe06424, { emissive: 0xc9420e, emissiveIntensity: 0.65 }));
      ember.position.set(-1.74, 1.24, 2.08);
      group.add(ember);
      animatedGlows.push(ember);
      const anvil = makeMesh(new THREE.BoxGeometry(0.56, 0.24, 0.28), mat(0x4b5258, { metalness: 0.55, roughness: 0.48 }));
      anvil.position.set(1.78, 0.78, 1.98);
      group.add(anvil);
    } else {
      const brew = makeMesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 8), mat(0x4ec96b, { emissive: 0x1d7533, emissiveIntensity: 0.55 }));
      brew.position.set(1.78, 0.81, 1.98);
      group.add(brew);
      animatedGlows.push(brew);
    }

    return group;
  }

  function createCastle() {
    const group = new THREE.Group();
    const stoneMat = mat(config.palette.castleStone, { roughness: 0.9 });
    const stoneDarkMat = mat(config.palette.castleStoneDark, { roughness: 0.92 });
    const roofRedMat = mat(config.palette.roofRed, { roughness: 0.78 });
    const roofOrangeMat = mat(config.palette.roofOrange, { roughness: 0.78 });
    const flagMat = mat(config.palette.castleFlag, { roughness: 0.72 });
    const timberMat = mat(config.palette.timberDark);

    const addTower = (tx, tz, radius, height, roofMat) => {
      const tower = makeMesh(new THREE.CylinderGeometry(radius, radius * 1.08, height, 8), stoneMat);
      tower.position.set(tx, height * 0.5, tz);
      const rim = makeMesh(new THREE.CylinderGeometry(radius * 1.18, radius * 1.1, 0.75, 8), stoneDarkMat);
      rim.position.set(tx, height + 0.25, tz);
      const spire = makeMesh(new THREE.ConeGeometry(radius * 1.36, radius * 2.35, 8), roofMat);
      spire.position.set(tx, height + 0.62 + radius * 1.15, tz);

      const poleY = height + 0.62 + radius * 2.3;
      const pole = makeMesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 5), timberMat);
      pole.position.set(tx, poleY + 0.95, tz);
      const flagPivot = new THREE.Group();
      flagPivot.position.set(tx, poleY + 1.75, tz);
      const cloth = makeMesh(new THREE.BoxGeometry(1.55, 0.65, 0.08), flagMat);
      cloth.position.set(0.78, 0, 0);
      flagPivot.add(cloth);
      animatedFlags.push(flagPivot);
      group.add(tower, rim, spire, pole, flagPivot);
    };

    const base = makeMesh(new THREE.BoxGeometry(20, 4.4, 15), stoneDarkMat);
    base.position.set(0, -0.6, 0);
    const keep = makeMesh(new THREE.BoxGeometry(12.2, 9.2, 8.8), stoneMat);
    keep.position.set(0, 6.2, -0.8);
    const frontWall = makeMesh(new THREE.BoxGeometry(16.8, 5.2, 1.4), stoneMat);
    frontWall.position.set(0, 3.8, 5.8);
    const gate = makeMesh(new THREE.BoxGeometry(3.2, 3.6, 0.45), timberMat);
    gate.position.set(0, 3.0, 6.45);
    group.add(base, keep, frontWall, gate);

    addTower(-6.2, -3.4, 1.95, 13.8, roofRedMat);
    addTower(6.2, -3.4, 1.95, 13.8, roofRedMat);
    addTower(-5.8, 3.6, 1.85, 12.6, roofOrangeMat);
    addTower(5.8, 3.6, 1.85, 12.6, roofOrangeMat);
    return group;
  }

  function createWell() {
    const group = new THREE.Group();
    const stone = mat(config.palette.castleStoneDark);
    const timber = mat(config.palette.timber);
    const roof = mat(config.palette.roofOrange);
    const wall = makeMesh(new THREE.CylinderGeometry(1.25, 1.32, 1.1, 8), stone);
    wall.position.y = 0.55;

    const waterMat = new THREE.ShaderMaterial({
      uniforms: { uTime: shaderUniforms.uTime },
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
          float caustic = smoothstep(0.45, 0.92, sin(c.x * 11.0 + uTime * 1.8) * sin(c.y * 11.0 - uTime * 1.5));
          vec3 col = mix(vec3(0.24, 0.66, 0.88), vec3(0.08, 0.36, 0.58), smoothstep(0.1, 0.95, r));
          col += vec3(0.45, 0.72, 0.92) * (caustic * 0.38 + ripple * 0.14);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    disposables.push(waterMat);
    const water = makeMesh(new THREE.CylinderGeometry(0.95, 0.95, 0.14, 16), waterMat);
    water.position.y = 0.95;

    const postL = makeMesh(new THREE.BoxGeometry(0.18, 2.4, 0.18), timber);
    postL.position.set(1.1, 1.8, 0);
    const postR = postL.clone();
    postR.position.x = -1.1;
    const roofCone = makeMesh(new THREE.ConeGeometry(1.95, 1.25, 4), roof);
    roofCone.rotation.y = Math.PI * 0.25;
    roofCone.position.y = 3.3;
    group.add(wall, water, postL, postR, roofCone);
    return group;
  }

  function createSimpleOakTree(scale = 1.0) {
    const g = new THREE.Group();
    const trunk = makeMesh(new THREE.CylinderGeometry(0.22, 0.34, 2.6, 6), mat(0x5c3e26));
    trunk.position.y = 1.3;
    const crown1 = makeMesh(new THREE.DodecahedronGeometry(1.6, 0), mat(0x3f7d32));
    crown1.position.y = 3.1;
    const crown2 = makeMesh(new THREE.DodecahedronGeometry(1.15, 0), mat(0x56993d));
    crown2.position.set(0.5, 4.0, 0.2);
    g.add(trunk, crown1, crown2);
    g.scale.setScalar(scale);
    return g;
  }

  return {
    name: 'world',

    init(game) {
      scene = game.scene;
      rootGroup = new THREE.Group();

      const castle = createCastle();
      castle.position.set(config.village.castle.x, 0, config.village.castle.z);
      rootGroup.add(castle);

      const well = createWell();
      well.position.set(config.village.well.x, 0, config.village.well.z);
      rootGroup.add(well);

      const smith = createShopHouse('blacksmith');
      smith.position.set(config.village.blacksmith.x, 0, config.village.blacksmith.z);
      smith.rotation.y = config.village.blacksmith.rotY;
      rootGroup.add(smith);

      const alchemy = createShopHouse('alchemy');
      alchemy.position.set(config.village.alchemy.x, 0, config.village.alchemy.z);
      alchemy.rotation.y = config.village.alchemy.rotY;
      rootGroup.add(alchemy);

      config.village.houses.forEach((h) => {
        const house = createHouse(h.w, h.d, h.h, h.roof);
        house.position.set(h.x, 0, h.z);
        house.rotation.y = h.rotY;
        rootGroup.add(house);
      });

      config.village.trees.forEach((t) => {
        const tree = createSimpleOakTree(t.scale);
        tree.position.set(t.x, 0, t.z);
        rootGroup.add(tree);
      });

      scene.add(rootGroup);
    },

    update(dt) {
      elapsedTime += dt;
      shaderUniforms.uTime.value = elapsedTime;

      animatedFlags.forEach((flag, idx) => {
        flag.rotation.y = Math.sin(elapsedTime * 3.2 + idx * 1.1) * 0.16;
      });

      animatedGlows.forEach((g, idx) => {
        const s = 0.92 + Math.sin(elapsedTime * 4.5 + idx) * 0.12;
        g.scale.setScalar(s);
      });

      smokePuffs.forEach((p) => {
        const t = (elapsedTime * p.speed + p.phase) % 1;
        p.mesh.position.set(
          p.baseX + Math.sin(elapsedTime + p.phase * 6) * 0.25,
          p.baseY + t * 2.8,
          p.baseZ + Math.cos(elapsedTime * 0.8 + p.phase * 4) * 0.15
        );
        p.mesh.scale.setScalar(0.7 + t * 1.2);
        p.mesh.material.opacity = clamp((1 - t) * 0.42, 0, 0.42);
      });
    },

    dispose() {
      if (rootGroup && scene) scene.remove(rootGroup);
      disposables.forEach((d) => d.dispose && d.dispose());
      disposables.length = 0;
      matCache.clear();
      animatedFlags.length = 0;
      animatedGlows.length = 0;
      smokePuffs.length = 0;
      rootGroup = null;
      scene = null;
    },
  };
}