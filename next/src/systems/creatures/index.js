import * as THREE from 'three';
import config from './config.json' with { type: 'json' };

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const distXZ = (x1, z1, x2, z2) => Math.hypot(x2 - x1, z2 - z1);

function createSeededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Sistem Monster / Makhluk Valoria v2.
 * Menggabungkan model & animasi dari 009a_model_goblin.js, 009c_golem.js,
 * 011b_mesh_monster.js, serta AI & spawner dari 015_6_enemyai_spawner.js.
 */
export function createCreaturesSystem() {
  let scene = null;
  let camera = null;
  let events = null;
  let overlayEl = null;

  const enemies = [];
  const effects = [];
  const disposables = [];

  let elapsedTime = 0;
  let unsubAttack = null;
  let playerPosRef = new THREE.Vector3(0, 0, 0);
  let unsubPlayerPos = null;

  const tempVec = new THREE.Vector3();

  function track(geo, mat) {
    if (geo) disposables.push(geo);
    if (mat) disposables.push(mat);
    return new THREE.Mesh(geo, mat);
  }

  function createContactShadow(radius) {
    const geo = new THREE.CircleGeometry(radius, 16);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    });
    const m = track(geo, mat);
    m.position.y = 0.03;
    return m;
  }

  function spawnGolemAttackEffect(x, z) {
    const ringGeo = new THREE.RingGeometry(0.25, 0.55, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.05, z);
    scene.add(ring);
    effects.push({ mesh: ring, type: 'ring', life: 0, maxLife: 0.55 });

    const rg = new THREE.DodecahedronGeometry(0.14, 0);
    const rm = new THREE.MeshStandardMaterial({ color: 0x6f7378, roughness: 0.9, flatShading: true });
    const gg = new THREE.OctahedronGeometry(0.09, 0);
    const gm = new THREE.MeshBasicMaterial({ color: 0x62f5ff });

    for (let i = 0; i < 12; i++) {
      const glow = i % 3 === 0;
      const p = new THREE.Mesh(glow ? gg : rg, glow ? gm : rm);
      const a = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.4;
      const v = 2.2 + Math.random() * 2.5;
      p.position.set(x, 0.25, z);
      scene.add(p);
      effects.push({
        mesh: p,
        type: 'particle',
        vx: Math.cos(a) * v,
        vy: 3 + Math.random() * 3,
        vz: Math.sin(a) * v,
        rotSpeed: (Math.random() - 0.5) * 10,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.3,
      });
    }
  }

  function spawnHitEffect(x, y, z, colorHex = 0xff6b6b) {
    const geo = new THREE.TetrahedronGeometry(0.12, 0);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < 8; i++) {
      const p = new THREE.Mesh(geo, mat);
      p.position.set(x + (Math.random() - 0.5) * 0.7, y + 1.1 + Math.random() * 0.6, z + (Math.random() - 0.5) * 0.7);
      scene.add(p);
      effects.push({
        mesh: p,
        type: 'particle',
        vx: (Math.random() - 0.5) * 4,
        vy: 1.5 + Math.random() * 2.5,
        vz: (Math.random() - 0.5) * 4,
        rotSpeed: (Math.random() - 0.5) * 12,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.2,
      });
    }
  }

  function updateEffects(dt) {
    for (let i = effects.length - 1; i >= 0; i--) {
      const e = effects[i];
      e.life += dt;
      const t = e.life / e.maxLife;
      if (e.type === 'ring') {
        const s = 1 + t * 5.8;
        e.mesh.scale.set(s, s, 1);
        e.mesh.material.opacity = Math.max(0, 1 - t);
      } else {
        e.vy -= 12 * dt;
        e.mesh.position.x += e.vx * dt;
        e.mesh.position.y += e.vy * dt;
        e.mesh.position.z += e.vz * dt;
        e.mesh.rotation.x += e.rotSpeed * dt;
        e.mesh.rotation.y += e.rotSpeed * dt;
        e.mesh.scale.setScalar(Math.max(0.01, 1 - t));
        if (e.mesh.position.y < 0.08) {
          e.mesh.position.y = 0.08;
          e.vy *= -0.35;
        }
      }
      if (e.life >= e.maxLife) {
        scene.remove(e.mesh);
        effects.splice(i, 1);
      }
    }
  }

  /**
   * Model Goblin detail dari 009a_model_goblin.js.
   */
  function createGoblinMesh() {
    const group = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x7aa346, roughness: 0.78, flatShading: true });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9, flatShading: true });
    const furMat = new THREE.MeshStandardMaterial({ color: 0x78563c, roughness: 0.95, flatShading: true });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x6f7780, metalness: 0.65, roughness: 0.4, flatShading: true });
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xbac3cc, metalness: 0.8, roughness: 0.28, flatShading: true });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.95, flatShading: true });
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xe6dac3, roughness: 0.72, flatShading: true });
    const mouthMat = new THREE.MeshStandardMaterial({ color: 0x1d1414, roughness: 1.0, flatShading: true });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xffb31a,
      emissiveIntensity: 1.5,
      roughness: 0.25,
      flatShading: true,
    });
    disposables.push(skinMat, leatherMat, furMat, metalMat, bladeMat, hairMat, boneMat, mouthMat, eyeMat);

    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.72, 0);

    const torsoCore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), skinMat);
    torsoCore.scale.set(1.0, 1.15, 0.74);
    torsoCore.position.y = 0.04;
    torsoGroup.add(torsoCore);

    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.32), leatherMat);
    vest.position.set(0, 0.08, 0);
    torsoGroup.add(vest);

    const furCollar = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), furMat);
    furCollar.scale.set(1.18, 0.42, 0.88);
    furCollar.position.set(0, 0.24, 0);
    torsoGroup.add(furCollar);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.27, 0.11, 8), leatherMat);
    belt.scale.set(1.06, 1, 0.78);
    belt.position.set(0, -0.17, 0);
    torsoGroup.add(belt);

    const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.06), metalMat);
    beltBuckle.position.set(0, -0.17, 0.21);
    torsoGroup.add(beltBuckle);

    group.add(torsoGroup);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.52, 0.04);

    const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), skinMat);
    skull.scale.set(1.06, 0.98, 0.96);
    skull.position.set(0, 0.12, 0);
    headGroup.add(skull);

    [
      [0, 0.44, 0.12, 0.1, 0.24, -0.12],
      [0, 0.48, 0.02, 0.11, 0.3, -0.36],
      [0, 0.44, -0.1, 0.1, 0.28, -0.68],
      [0, 0.36, -0.22, 0.085, 0.24, -1.02],
    ].forEach(([x, y, z, r, h, rx]) => {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(r, h, 4), hairMat);
      spike.scale.set(0.62, 1, 1.15);
      spike.position.set(x, y, z);
      spike.rotation.x = rx;
      headGroup.add(spike);
    });

    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.05), eyeMat);
      eye.position.set(side * 0.12, 0.15, 0.28);
      eye.rotation.z = side * 0.28;
      headGroup.add(eye);

      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.42, 4), skinMat);
      ear.scale.set(1, 1, 0.42);
      ear.position.set(side * 0.46, 0.21, -0.02);
      ear.rotation.z = side * -1.18;
      headGroup.add(ear);
    });

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.18, 4), skinMat);
    nose.position.set(0, 0.07, 0.33);
    nose.rotation.x = Math.PI / 2 + 0.35;
    headGroup.add(nose);

    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.12), mouthMat);
    mouth.position.set(0, -0.05, 0.25);
    headGroup.add(mouth);

    torsoGroup.add(headGroup);

    function createArm(side, hasWeapon) {
      const armGroup = new THREE.Group();
      armGroup.position.set(side * 0.34, 0.18, 0);

      const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), metalMat);
      pauldron.scale.set(1.1, 0.8, 1.0);
      pauldron.position.set(side * 0.04, 0.06, 0);
      armGroup.add(pauldron);

      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.14), skinMat);
      upper.position.set(side * 0.06, -0.14, 0);
      upper.rotation.z = side * 0.18;
      armGroup.add(upper);

      const bracer = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.16), hasWeapon ? leatherMat : metalMat);
      bracer.position.set(side * 0.08, -0.38, 0.01);
      armGroup.add(bracer);

      if (hasWeapon) {
        const sword = new THREE.Group();
        sword.position.set(side * 0.08, -0.52, 0.08);
        sword.rotation.x = Math.PI / 2 - 0.25;
        sword.add(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 6), leatherMat));
        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.06), metalMat);
        guard.position.y = 0.1;
        sword.add(guard);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.03), bladeMat);
        blade.position.y = 0.4;
        sword.add(blade);
        armGroup.add(sword);
      }

      return armGroup;
    }

    const armR = createArm(-1, true);
    const armL = createArm(1, false);
    torsoGroup.add(armR, armL);

    function createLeg(side) {
      const legGroup = new THREE.Group();
      legGroup.position.set(side * 0.18, 0.56, 0);
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.26, 0.16), skinMat);
      thigh.position.set(0, -0.12, 0.02);
      legGroup.add(thigh);
      const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.28, 6), leatherMat);
      calf.position.set(0, -0.34, -0.01);
      legGroup.add(calf);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.28), skinMat);
      foot.position.set(0, -0.51, 0.07);
      legGroup.add(foot);
      return legGroup;
    }

    const legR = createLeg(-1);
    const legL = createLeg(1);
    group.add(legR, legL);

    const root = new THREE.Group();
    root.add(group, createContactShadow(0.72));
    return {
      root,
      body: group,
      flashMats: [skinMat],
      parts: { torso: torsoGroup, head: headGroup, armR, armL, legR, legL },
    };
  }

  /**
   * Model Slime dan Stone Golem dari 011b_mesh_monster.js.
   */
  function createMonsterMesh(type) {
    if (type === 'goblin') return createGoblinMesh();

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
        emissive: opts.emissive ?? 0x000000,
        emissiveIntensity: opts.emissiveIntensity ?? 0,
        transparent: Boolean(opts.transparent),
        opacity: opts.opacity ?? 1,
      });
      flashMats.push(m);
      disposables.push(m);
      return m;
    };

    let parts = null;

    if (type === 'slime') {
      const slimeMat = cloneFlashMat(0x52d645, { roughness: 0.35, transparent: true, opacity: 0.9 });
      const coreMat = cloneFlashMat(0x289923, { roughness: 0.45 });
      const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.66, 1), slimeMat);
      blob.scale.set(1.12, 0.8, 1.08);
      blob.position.y = 0.45;
      const inner = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), coreMat);
      inner.position.y = 0.42;
      const eyeMat = new THREE.MeshStandardMaterial({ color: 0x132613 });
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.08), eyeMat);
      eyeL.position.set(0.22, 0.56, 0.62);
      const eyeR = eyeL.clone();
      eyeR.position.x = -0.22;
      const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 4), new THREE.MeshStandardMaterial({ color: 0x2ea634 }));
      sprout.position.set(0, 1.02, 0);
      sprout.rotation.z = 0.2;
      body.add(blob, inner, eyeL, eyeR, sprout);
    } else {
      const stoneMat = cloneFlashMat(0x7c7b78, { roughness: 0.94 });
      const mossMat = cloneFlashMat(0x4e8a42, { roughness: 0.95 });
      const runeMat = new THREE.MeshStandardMaterial({ color: 0x3ad6ff, emissive: 0x1ba8e0, emissiveIntensity: 0.8 });
      disposables.push(runeMat);

      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.85, 0.48), stoneMat);
      legL.position.set(0.38, 0.42, 0);
      const legR = legL.clone();
      legR.position.x = -0.38;

      const chest = new THREE.Mesh(new THREE.DodecahedronGeometry(0.88, 0), stoneMat);
      chest.scale.set(1.18, 0.95, 0.88);
      chest.position.y = 1.5;

      const mossCap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.18, 0.76), mossMat);
      mossCap.position.y = 2.18;
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), runeMat);
      core.position.set(0, 1.5, 0.74);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.58), stoneMat);
      head.position.set(0, 2.38, 0.18);
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.06), runeMat);
      eyeL.position.set(0.16, 2.4, 0.49);
      const eyeR = eyeL.clone();
      eyeR.position.x = -0.16;

      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.4, 0.48), stoneMat);
      armL.position.set(1.12, 1.32, 0.18);
      armL.rotation.z = -0.12;
      const armR = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.4, 0.48), stoneMat);
      armR.position.set(-1.12, 1.32, 0.18);
      armR.rotation.z = 0.12;

      body.add(legL, legR, chest, mossCap, core, head, eyeL, eyeR, armL, armR);
      parts = { legL, legR, armL, armR, chest, head, runeMat };
    }

    root.add(createContactShadow(type === 'golem' ? 1.25 : 0.82));
    return { root, body, flashMats, parts };
  }

  function spawnAllInitial() {
    const rand = createSeededRandom(config.spawn.seed);
    const types = ['slime', 'goblin', 'golem'];
    let idCounter = 1;

    types.forEach((type) => {
      const def = config.monsters[type];
      for (let i = 0; i < def.count; i++) {
        const angle = (i / def.count) * Math.PI * 2 + (type === 'goblin' ? 0.45 : type === 'golem' ? 1.1 : 0);
        const radius = config.spawn.minRadius + rand() * (config.spawn.maxRadius - config.spawn.minRadius);
        const x = clamp(Math.cos(angle) * radius, -config.playBoundary + 5, config.playBoundary - 5);
        const z = clamp(Math.sin(angle) * radius, -config.playBoundary + 5, config.playBoundary - 5);

        const built = createMonsterMesh(def.id);
        built.root.position.set(x, 0, z);
        scene.add(built.root);

        const hpWrap = document.createElement('div');
        hpWrap.style.cssText = 'position:fixed; display:none; flex-direction:column; align-items:center; transform:translate(-50%, -100%); pointer-events:none; z-index:15;';
        hpWrap.innerHTML = `
          <div style="font-size:10px; font-weight:700; color:#f8fafc; text-shadow:0 1px 2px #000; margin-bottom:2px;">${def.name}</div>
          <div style="width:46px; height:5px; border-radius:4px; background:rgba(15,23,42,0.85); border:1px solid rgba(255,255,255,0.25); overflow:hidden;">
            <div class="m-hp-fill" style="width:100%; height:100%; background:#ef4444;"></div>
          </div>
        `;
        overlayEl.appendChild(hpWrap);

        enemies.push({
          id: idCounter++,
          def,
          mesh: built.root,
          body: built.body,
          flashMats: built.flashMats,
          parts: built.parts,
          hpWrap,
          hpFill: hpWrap.querySelector('.m-hp-fill'),
          hp: def.hp,
          maxHp: def.hp,
          alive: true,
          respawnTimer: 0,
          x,
          z,
          homeX: x,
          homeZ: z,
          targetX: x,
          targetZ: z,
          idleWait: rand() * 2.5,
          attackCooldown: 0.4,
          telegraphTimer: 0,
          flashTimer: 0,
          knockVx: 0,
          knockVz: 0,
          knockTimer: 0,
          phase: rand() * Math.PI * 2,
        });
      }
    });
  }

  function handlePlayerAttack(payload) {
    const origin = payload?.position || playerPosRef;
    const yaw = payload?.facingYaw || 0;
    const dirX = Math.sin(yaw);
    const dirZ = Math.cos(yaw);
    const range = 2.6;
    const damage = 22;

    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.alive) continue;
      const dx = e.x - origin.x;
      const dz = e.z - origin.z;
      const dist = Math.hypot(dx, dz);
      if (dist > range + e.def.radius) continue;
      const dot = (dx / (dist || 1)) * dirX + (dz / (dist || 1)) * dirZ;
      if (dot < -0.15 && dist > 1.3) continue;

      e.hp = Math.max(0, e.hp - damage);
      e.flashTimer = 0.14;
      e.flashMats.forEach((m) => {
        m.emissive.setHex(0xffffff);
        m.emissiveIntensity = 0.65;
      });
      e.knockVx = (dx / (dist || 1)) * 7.0;
      e.knockVz = (dz / (dist || 1)) * 7.0;
      e.knockTimer = config.ai.knockbackDuration;
      spawnHitEffect(e.x, 0, e.z, e.def.id === 'golem' ? 0x62f5ff : 0xff6b6b);

      if (e.hp <= 0) {
        e.alive = false;
        e.mesh.visible = false;
        e.hpWrap.style.display = 'none';
        e.respawnTimer = e.def.respawnTime;
        const gold = e.def.goldMin + Math.floor(Math.random() * (e.def.goldMax - e.def.goldMin + 1));
        events.emit('inventory:addCoins', gold);
        events.emit('ui:toast', { message: `${e.def.name} dikalahkan! +${gold} Koin` });
      }
    }
  }

  function separateEnemies() {
    for (let i = 0; i < enemies.length; i++) {
      const a = enemies[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < enemies.length; j++) {
        const b = enemies[j];
        if (!b.alive) continue;
        let dx = b.x - a.x;
        let dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        const min = (a.def.radius + b.def.radius) * 0.85;
        if (d < min) {
          if (d < 0.001) dx = 0.01;
          const push = ((min - d) * 0.5) / (d || 0.01);
          a.x -= dx * push;
          a.z -= dz * push;
          b.x += dx * push;
          b.z += dz * push;
        }
      }
    }
  }

  function updateOverlayBars() {
    if (!camera) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.alive || e.hp >= e.maxHp || distXZ(camera.position.x, camera.position.z, e.x, e.z) > config.ai.hpBarMaxDistance) {
        e.hpWrap.style.display = 'none';
        continue;
      }
      tempVec.set(e.x, e.def.id === 'golem' ? 3.1 : 1.75, e.z);
      tempVec.project(camera);
      if (tempVec.z > 1 || tempVec.z < -1) {
        e.hpWrap.style.display = 'none';
        continue;
      }
      e.hpWrap.style.display = 'flex';
      e.hpWrap.style.left = `${(tempVec.x * 0.5 + 0.5) * w}px`;
      e.hpWrap.style.top = `${(-tempVec.y * 0.5 + 0.5) * h}px`;
      e.hpFill.style.width = `${clamp((e.hp / e.maxHp) * 100, 0, 100)}%`;
    }
  }

  return {
    name: 'creatures',

    init(game) {
      scene = game.scene;
      camera = game.camera;
      events = game.events;
      overlayEl = document.getElementById('ui-layer') || document.body;

      spawnAllInitial();

      unsubAttack = events.on('player:attack', handlePlayerAttack);
      unsubPlayerPos = events.on('player:position', (pos) => {
        if (pos) playerPosRef.copy(pos);
      });
    },

    update(dt) {
      elapsedTime += dt;
      updateEffects(dt);

      const px = playerPosRef.x;
      const pz = playerPosRef.z;

      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.alive) {
          e.respawnTimer -= dt;
          if (e.respawnTimer <= 0) {
            e.alive = true;
            e.hp = e.maxHp;
            e.x = e.homeX;
            e.z = e.homeZ;
            e.mesh.position.set(e.x, 0, e.z);
            e.mesh.visible = true;
          }
          continue;
        }

        if (e.flashTimer > 0) {
          e.flashTimer -= dt;
          if (e.flashTimer <= 0) {
            e.flashMats.forEach((m) => {
              m.emissive.setHex(0x000000);
              m.emissiveIntensity = 0;
            });
          }
        }
        if (e.attackCooldown > 0) e.attackCooldown -= dt;

        let moving = false;
        if (e.knockTimer > 0) {
          e.knockTimer -= dt;
          e.x += e.knockVx * dt;
          e.z += e.knockVz * dt;
        } else {
          const dPlayer = distXZ(e.x, e.z, px, pz);
          if (dPlayer < config.ai.chaseDistance) {
            const dx = px - e.x;
            const dz = pz - e.z;
            const d = Math.hypot(dx, dz) || 1;
            e.mesh.rotation.y = Math.atan2(dx, dz);

            if (d > config.ai.attackDistance) {
              e.x += (dx / d) * e.def.speed * dt;
              e.z += (dz / d) * e.def.speed * dt;
              moving = true;
            } else if (e.attackCooldown <= 0) {
              if (e.telegraphTimer <= 0) e.telegraphTimer = config.ai.telegraphDuration;
              e.telegraphTimer -= dt;
              e.flashMats.forEach((m) => {
                m.emissive.setHex(0xff2418);
                m.emissiveIntensity = 0.75;
              });
              if (e.telegraphTimer <= 0) {
                e.flashMats.forEach((m) => {
                  m.emissive.setHex(0x000000);
                  m.emissiveIntensity = 0;
                });
                e.attackCooldown = e.def.attackCooldown;
                if (e.def.id === 'golem') {
                  spawnGolemAttackEffect(e.x + Math.sin(e.mesh.rotation.y) * 1.2, e.z + Math.cos(e.mesh.rotation.y) * 1.2);
                }
              }
            }
          } else {
            e.idleWait -= dt;
            const dTarget = distXZ(e.x, e.z, e.targetX, e.targetZ);
            if (e.idleWait <= 0 && dTarget < 0.7) {
              const a = Math.random() * Math.PI * 2;
              const r = Math.random() * config.ai.patrolRadius;
              e.targetX = e.homeX + Math.cos(a) * r;
              e.targetZ = e.homeZ + Math.sin(a) * r;
              e.idleWait = 1.6 + Math.random() * 2.2;
            }
            if (dTarget >= 0.7) {
              const dx = e.targetX - e.x;
              const dz = e.targetZ - e.z;
              e.mesh.rotation.y = Math.atan2(dx, dz);
              e.x += (dx / dTarget) * (e.def.speed * 0.45) * dt;
              e.z += (dz / dTarget) * (e.def.speed * 0.45) * dt;
              moving = true;
            }
          }
        }

        e.x = clamp(e.x, -config.playBoundary, config.playBoundary);
        e.z = clamp(e.z, -config.playBoundary, config.playBoundary);
        e.mesh.position.set(e.x, 0, e.z);

        // Animasi per jenis monster
        if (e.def.id === 'slime') {
          const hop = Math.abs(Math.sin(elapsedTime * (moving ? 5.2 : 3.6) + e.phase));
          e.body.position.y = hop * 0.46;
          e.body.scale.set(1.06 - hop * 0.14, 0.88 + hop * 0.24, 1.06 - hop * 0.14);
        } else if (e.def.id === 'goblin' && e.parts) {
          const b = Math.sin(elapsedTime * (moving ? 9.5 : 3.0) + e.phase);
          e.body.position.y = moving ? Math.abs(b) * 0.08 : 0;
          e.parts.legL.rotation.x = moving ? b * 0.5 : 0;
          e.parts.legR.rotation.x = moving ? -b * 0.5 : 0;
          e.parts.armL.rotation.x = moving ? -b * 0.55 : 0;
          e.parts.armR.rotation.x = moving ? b * 0.55 : 0;
        } else if (e.def.id === 'golem' && e.parts) {
          const b = Math.sin(elapsedTime * (moving ? 4.8 : 2.2) + e.phase);
          e.body.position.y = moving ? Math.abs(b) * 0.1 : 0;
          e.parts.legL.rotation.x = moving ? b * 0.4 : 0;
          e.parts.legR.rotation.x = moving ? -b * 0.4 : 0;
          e.parts.armL.rotation.x = moving ? -b * 0.45 : 0;
          e.parts.armR.rotation.x = moving ? b * 0.45 : 0;
          if (e.parts.runeMat) {
            e.parts.runeMat.emissiveIntensity = 0.85 + Math.sin(elapsedTime * 4 + e.phase) * 0.35;
          }
        }
      }

      separateEnemies();
      updateOverlayBars();
    },

    dispose() {
      if (unsubAttack) unsubAttack();
      if (unsubPlayerPos) unsubPlayerPos();
      enemies.forEach((e) => {
        if (scene) scene.remove(e.mesh);
        if (e.hpWrap && e.hpWrap.parentNode) e.hpWrap.parentNode.removeChild(e.hpWrap);
      });
      effects.forEach((fx) => scene && scene.remove(fx.mesh));
      enemies.length = 0;
      effects.length = 0;
      disposables.forEach((d) => d.dispose && d.dispose());
      disposables.length = 0;
      scene = null;
      camera = null;
      events = null;
    },
  };
}