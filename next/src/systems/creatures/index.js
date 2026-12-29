import * as THREE from 'three';
import defaultConfig from './config.json' with { type: 'json' };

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
 * Menggabungkan beberapa geometri menjadi 1 BufferGeometry non-indexed
 * dengan vertex color dan flat normal (tanpa perlu flatShading dFdx di shader HP).
 */
function mergeColoredParts(parts) {
  const positions = [];
  const normals = [];
  const colors = [];
  const mat4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const color = new THREE.Color();

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const rawGeo = part.geo;
    const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();

    pos.set(part.x || 0, part.y || 0, part.z || 0);
    euler.set(part.rx || 0, part.ry || 0, part.rz || 0);
    quat.setFromEuler(euler);
    scl.set(part.sx ?? 1, part.sy ?? 1, part.sz ?? 1);
    mat4.compose(pos, quat, scl);
    if (part.parentMatrix) {
      mat4.premultiply(part.parentMatrix);
    }

    g.applyMatrix4(mat4);
    g.computeVertexNormals();

    const pAttr = g.getAttribute('position');
    const nAttr = g.getAttribute('normal');
    color.setHex(part.color);

    for (let v = 0; v < pAttr.count; v++) {
      positions.push(pAttr.getX(v), pAttr.getY(v), pAttr.getZ(v));
      normals.push(nAttr.getX(v), nAttr.getY(v), nAttr.getZ(v));
      colors.push(color.r, color.g, color.b);
    }

    g.dispose();
    if (part.disposeGeo !== false) rawGeo.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Sistem Monster / Makhluk Valoria v2 (Optimized untuk mobile & PC).
 * - Merged BufferGeometry + shared materials (180 -> ~57 draw calls)
 * - MeshLambertMaterial flat-normal (tanpa shader PBR mahal)
 * - Frustum & fog-synced distance culling + animation throttling
 * - Pooling/sharing geometri efek (bebas memory leak)
 * - HP bar GPU transform translate3d + cache DOM
 */
import { VisibilityCuller } from '../../core/visibilityCuller.js';

export function createCreaturesSystem(options = {}) {
  const config = structuredClone(options.config ?? defaultConfig);
  config.playBoundary = THREE.MathUtils.clamp(Number(config.playBoundary) || 68, 10, 100);
  config.spawn.minRadius = THREE.MathUtils.clamp(Number(config.spawn.minRadius) || 14, 0, config.playBoundary);
  config.spawn.maxRadius = THREE.MathUtils.clamp(Number(config.spawn.maxRadius) || 46, config.spawn.minRadius, config.playBoundary);
  config.ai.chaseDistance = THREE.MathUtils.clamp(Number(config.ai.chaseDistance) || 18, 1, 100);
  config.ai.attackDistance = THREE.MathUtils.clamp(Number(config.ai.attackDistance) || 2.1, 0.5, 10);
  Object.values(config.monsters).forEach((monster) => {
    monster.count = THREE.MathUtils.clamp(Math.floor(Number(monster.count) || 0), 0, 20);
    monster.radius = THREE.MathUtils.clamp(Number(monster.radius) || 0.7, 0.2, 4);
    monster.hp = THREE.MathUtils.clamp(Number(monster.hp) || 1, 1, 10000);
  });

  const recipe = options.recipe;
  const helpers = options.helpers ?? {};
  let scene = null;
  let camera = null;
  let events = null;
  let overlayEl = null;

  const enemies = [];
  const effects = [];
  const disposables = [];
  const hitMatCache = new Map();

  let sharedAssets = null;
  let fxCache = null;

  let elapsedTime = 0;
  let frameCount = 0;
  let cullerStatsLogTime = 0;
  let cullDistance = Math.max(Number(config.ai?.cullDistance) || 80, 20);
  const animThrottleDistance = 26;
  const maxActiveEffects = 48;

  let unsubAttack = null;
  let unsubPlayerPos = null;
  let unsubAtmosphere = null;
  let unsubCullOccluders = null;
  const playerPosRef = new THREE.Vector3(0, 0, 0);
  const visibilityCuller = new VisibilityCuller({
    hideDistance: Math.max(cullDistance, 75),
    showDistance: 68,
    nearDistance: 28,
    mediumDistance: 52,
    alwaysCheckDistance: 6,
    aggroActiveDistance: 12,
    hiddenHitsRequired: 3,
    maxOcclusionChecksPerFrame: 20,
  });

  const tempVec = new THREE.Vector3();
  const tempSphere = new THREE.Sphere();
  const projScreenMatrix = new THREE.Matrix4();
  const frustum = new THREE.Frustum();

  function trackDisposable(obj) {
    if (obj) disposables.push(obj);
    return obj;
  }

  function buildSharedAssets() {
    if (sharedAssets) return sharedAssets;

    const bodyMat = trackDisposable(new THREE.MeshLambertMaterial({ vertexColors: true }));
    const slimeBlobMat = trackDisposable(new THREE.MeshLambertMaterial({
      color: 0x52d645,
      transparent: true,
      opacity: 0.9,
    }));
    const goblinEyeMat = trackDisposable(new THREE.MeshBasicMaterial({ color: 0xffe066 }));
    const golemRuneMat = trackDisposable(new THREE.MeshLambertMaterial({
      color: 0x3ad6ff,
      emissive: 0x1ba8e0,
      emissiveIntensity: 0.85,
    }));
    const shadowMat = trackDisposable(new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    }));

    const flashWhiteMat = trackDisposable(new THREE.MeshLambertMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.65,
    }));
    const flashRedMat = trackDisposable(new THREE.MeshLambertMaterial({
      color: 0xff5a4f,
      emissive: 0xff2418,
      emissiveIntensity: 0.75,
    }));
    const slimeFlashWhiteMat = trackDisposable(new THREE.MeshLambertMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.92,
    }));
    const slimeFlashRedMat = trackDisposable(new THREE.MeshLambertMaterial({
      color: 0xff5a4f,
      emissive: 0xff2418,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.92,
    }));

    const shadowGeo = trackDisposable(new THREE.CircleGeometry(1, 10));
    shadowGeo.rotateX(-Math.PI / 2);

    // ===== GOBLIN (shared across all goblins) =====
    const G_SKIN = 0x7aa346;
    const G_LEATHER = 0x5c3a21;
    const G_FUR = 0x78563c;
    const G_METAL = 0x808994;
    const G_BLADE = 0xc9d2db;
    const G_HAIR = 0x3b3532;
    const G_MOUTH = 0x1d1414;

    const headMatrix = new THREE.Matrix4().makeTranslation(0, 0.52, 0.04);
    const goblinTorsoParts = [
      { geo: new THREE.DodecahedronGeometry(0.28, 0), sx: 1.0, sy: 1.15, sz: 0.74, y: 0.04, color: G_SKIN },
      { geo: new THREE.BoxGeometry(0.46, 0.34, 0.32), y: 0.08, color: G_LEATHER },
      { geo: new THREE.DodecahedronGeometry(0.26, 0), sx: 1.18, sy: 0.42, sz: 0.88, y: 0.24, color: G_FUR },
      { geo: new THREE.CylinderGeometry(0.26, 0.27, 0.11, 8), sx: 1.06, sy: 1, sz: 0.78, y: -0.17, color: G_LEATHER },
      { geo: new THREE.BoxGeometry(0.11, 0.1, 0.06), y: -0.17, z: 0.21, color: G_METAL },
      // Kepala di dalam torsoGroup
      { geo: new THREE.DodecahedronGeometry(0.32, 0), sx: 1.06, sy: 0.98, sz: 0.96, y: 0.12, color: G_SKIN, parentMatrix: headMatrix },
      { geo: new THREE.ConeGeometry(0.1, 0.24, 4), sx: 0.62, sy: 1, sz: 1.15, x: 0, y: 0.44, z: 0.12, rx: -0.12, color: G_HAIR, parentMatrix: headMatrix },
      { geo: new THREE.ConeGeometry(0.11, 0.3, 4), sx: 0.62, sy: 1, sz: 1.15, x: 0, y: 0.48, z: 0.02, rx: -0.36, color: G_HAIR, parentMatrix: headMatrix },
      { geo: new THREE.ConeGeometry(0.1, 0.28, 4), sx: 0.62, sy: 1, sz: 1.15, x: 0, y: 0.44, z: -0.1, rx: -0.68, color: G_HAIR, parentMatrix: headMatrix },
      { geo: new THREE.ConeGeometry(0.085, 0.24, 4), sx: 0.62, sy: 1, sz: 1.15, x: 0, y: 0.36, z: -0.22, rx: -1.02, color: G_HAIR, parentMatrix: headMatrix },
      { geo: new THREE.ConeGeometry(0.095, 0.42, 4), sx: 1, sy: 1, sz: 0.42, x: -0.46, y: 0.21, z: -0.02, rz: 1.18, color: G_SKIN, parentMatrix: headMatrix },
      { geo: new THREE.ConeGeometry(0.095, 0.42, 4), sx: 1, sy: 1, sz: 0.42, x: 0.46, y: 0.21, z: -0.02, rz: -1.18, color: G_SKIN, parentMatrix: headMatrix },
      { geo: new THREE.ConeGeometry(0.056, 0.18, 4), x: 0, y: 0.07, z: 0.33, rx: Math.PI / 2 + 0.35, color: G_SKIN, parentMatrix: headMatrix },
      { geo: new THREE.BoxGeometry(0.28, 0.11, 0.12), x: 0, y: -0.05, z: 0.25, color: G_MOUTH, parentMatrix: headMatrix },
    ];
    const goblinTorsoGeo = trackDisposable(mergeColoredParts(goblinTorsoParts));

    const goblinEyeGeo = trackDisposable(mergeColoredParts([
      { geo: new THREE.BoxGeometry(0.11, 0.055, 0.05), x: -0.12, y: 0.15, z: 0.28, rz: -0.28, color: 0xffe066, parentMatrix: headMatrix },
      { geo: new THREE.BoxGeometry(0.11, 0.055, 0.05), x: 0.12, y: 0.15, z: 0.28, rz: 0.28, color: 0xffe066, parentMatrix: headMatrix },
    ]));

    function buildGoblinArmGeo(side, hasWeapon) {
      const parts = [
        { geo: new THREE.DodecahedronGeometry(0.16, 0), sx: 1.1, sy: 0.8, sz: 1.0, x: side * 0.04, y: 0.06, color: G_METAL },
        { geo: new THREE.BoxGeometry(0.14, 0.28, 0.14), x: side * 0.06, y: -0.14, rz: side * 0.18, color: G_SKIN },
        { geo: new THREE.BoxGeometry(0.16, 0.26, 0.16), x: side * 0.08, y: -0.38, z: 0.01, color: hasWeapon ? G_LEATHER : G_METAL },
      ];
      if (hasWeapon) {
        const swordMatrix = new THREE.Matrix4().compose(
          new THREE.Vector3(side * 0.08, -0.52, 0.08),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - 0.25, 0, 0)),
          new THREE.Vector3(1, 1, 1)
        );
        parts.push(
          { geo: new THREE.CylinderGeometry(0.032, 0.032, 0.22, 6), color: G_LEATHER, parentMatrix: swordMatrix },
          { geo: new THREE.BoxGeometry(0.18, 0.04, 0.06), y: 0.1, color: G_METAL, parentMatrix: swordMatrix },
          { geo: new THREE.BoxGeometry(0.1, 0.56, 0.03), y: 0.4, color: G_BLADE, parentMatrix: swordMatrix }
        );
      }
      return trackDisposable(mergeColoredParts(parts));
    }

    const goblinArmRGeo = buildGoblinArmGeo(-1, true);
    const goblinArmLGeo = buildGoblinArmGeo(1, false);
    const goblinLegGeo = trackDisposable(mergeColoredParts([
      { geo: new THREE.BoxGeometry(0.15, 0.26, 0.16), y: -0.12, z: 0.02, color: G_SKIN },
      { geo: new THREE.CylinderGeometry(0.095, 0.085, 0.28, 6), y: -0.34, z: -0.01, color: G_LEATHER },
      { geo: new THREE.BoxGeometry(0.18, 0.1, 0.28), y: -0.51, z: 0.07, color: G_SKIN },
    ]));

    // ===== SLIME (shared across all slimes) =====
    const rawBlob = new THREE.IcosahedronGeometry(0.66, 1);
    const slimeBlobGeo = rawBlob.toNonIndexed();
    rawBlob.dispose();
    slimeBlobGeo.scale(1.12, 0.8, 1.08);
    slimeBlobGeo.translate(0, 0.45, 0);
    slimeBlobGeo.computeVertexNormals();
    slimeBlobGeo.computeBoundingSphere();
    trackDisposable(slimeBlobGeo);

    const slimeCoreGeo = trackDisposable(mergeColoredParts([
      { geo: new THREE.OctahedronGeometry(0.32, 0), y: 0.42, color: 0x289923 },
      { geo: new THREE.BoxGeometry(0.11, 0.14, 0.08), x: 0.22, y: 0.56, z: 0.62, color: 0x132613 },
      { geo: new THREE.BoxGeometry(0.11, 0.14, 0.08), x: -0.22, y: 0.56, z: 0.62, color: 0x132613 },
      { geo: new THREE.ConeGeometry(0.12, 0.28, 4), y: 1.02, rz: 0.2, color: 0x2ea634 },
    ]));

    // ===== GOLEM (shared across all golems) =====
    const S_STONE = 0x7c7b78;
    const S_MOSS = 0x4e8a42;
    const golemBodyGeo = trackDisposable(mergeColoredParts([
      { geo: new THREE.DodecahedronGeometry(0.88, 0), sx: 1.18, sy: 0.95, sz: 0.88, y: 1.5, color: S_STONE },
      { geo: new THREE.BoxGeometry(1.18, 0.18, 0.76), y: 2.18, color: S_MOSS },
      { geo: new THREE.BoxGeometry(0.68, 0.52, 0.58), y: 2.38, z: 0.18, color: S_STONE },
    ]));
    const golemRuneGeo = trackDisposable(mergeColoredParts([
      { geo: new THREE.OctahedronGeometry(0.28, 0), y: 1.5, z: 0.74, color: 0x3ad6ff },
      { geo: new THREE.BoxGeometry(0.14, 0.08, 0.06), x: 0.16, y: 2.4, z: 0.49, color: 0x3ad6ff },
      { geo: new THREE.BoxGeometry(0.14, 0.08, 0.06), x: -0.16, y: 2.4, z: 0.49, color: 0x3ad6ff },
    ]));
    const golemLegGeo = trackDisposable(mergeColoredParts([
      { geo: new THREE.BoxGeometry(0.46, 0.85, 0.48), color: S_STONE },
    ]));
    const golemArmGeo = trackDisposable(mergeColoredParts([
      { geo: new THREE.BoxGeometry(0.46, 1.4, 0.48), color: S_STONE },
    ]));

    sharedAssets = {
      bodyMat,
      slimeBlobMat,
      goblinEyeMat,
      golemRuneMat,
      shadowMat,
      flashWhiteMat,
      flashRedMat,
      slimeFlashWhiteMat,
      slimeFlashRedMat,
      shadowGeo,
      goblinTorsoGeo,
      goblinEyeGeo,
      goblinArmRGeo,
      goblinArmLGeo,
      goblinLegGeo,
      slimeBlobGeo,
      slimeCoreGeo,
      golemBodyGeo,
      golemRuneGeo,
      golemLegGeo,
      golemArmGeo,
    };
    return sharedAssets;
  }

  function ensureFxCache() {
    if (fxCache) return fxCache;
    fxCache = {
      ringGeo: trackDisposable(new THREE.RingGeometry(0.25, 0.55, 16)),
      rockGeo: trackDisposable(new THREE.DodecahedronGeometry(0.14, 0)),
      rockMat: trackDisposable(new THREE.MeshLambertMaterial({ color: 0x6f7378 })),
      glowGeo: trackDisposable(new THREE.OctahedronGeometry(0.09, 0)),
      glowMat: trackDisposable(new THREE.MeshBasicMaterial({ color: 0x62f5ff })),
      hitGeo: trackDisposable(new THREE.TetrahedronGeometry(0.12, 0)),
    };
    return fxCache;
  }

  function getHitMat(colorHex) {
    let m = hitMatCache.get(colorHex);
    if (!m) {
      m = trackDisposable(new THREE.MeshBasicMaterial({ color: colorHex }));
      hitMatCache.set(colorHex, m);
    }
    return m;
  }

  function createContactShadow(radius) {
    const a = buildSharedAssets();
    const m = new THREE.Mesh(a.shadowGeo, a.shadowMat);
    m.scale.set(radius, 1, radius);
    m.position.y = 0.03;
    return m;
  }

  function trimEffectsPool(needed) {
    while (effects.length + needed > maxActiveEffects && effects.length > 0) {
      const old = effects.shift();
      if (scene) scene.remove(old.mesh);
      if (old.disposeMat && old.mesh.material) old.mesh.material.dispose();
    }
  }

  function spawnGolemAttackEffect(x, z) {
    if (!scene) return;
    const fx = ensureFxCache();
    trimEffectsPool(11);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(fx.ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.05, z);
    scene.add(ring);
    effects.push({ mesh: ring, type: 'ring', disposeMat: true, life: 0, maxLife: 0.55 });

    for (let i = 0; i < 10; i++) {
      const glow = i % 3 === 0;
      const p = new THREE.Mesh(glow ? fx.glowGeo : fx.rockGeo, glow ? fx.glowMat : fx.rockMat);
      const a = (Math.PI * 2 * i) / 10 + (Math.random() - 0.5) * 0.4;
      const v = 2.2 + Math.random() * 2.5;
      p.position.set(x, 0.25, z);
      scene.add(p);
      effects.push({
        mesh: p,
        type: 'particle',
        disposeMat: false,
        vx: Math.cos(a) * v,
        vy: 3 + Math.random() * 3,
        vz: Math.sin(a) * v,
        rotSpeed: (Math.random() - 0.5) * 10,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.25,
      });
    }
  }

  function spawnHitEffect(x, y, z, colorHex = 0xff6b6b) {
    if (!scene) return;
    const fx = ensureFxCache();
    const mat = getHitMat(colorHex);
    trimEffectsPool(6);

    for (let i = 0; i < 6; i++) {
      const p = new THREE.Mesh(fx.hitGeo, mat);
      p.position.set(
        x + (Math.random() - 0.5) * 0.7,
        y + 1.1 + Math.random() * 0.6,
        z + (Math.random() - 0.5) * 0.7
      );
      scene.add(p);
      effects.push({
        mesh: p,
        type: 'particle',
        disposeMat: false,
        vx: (Math.random() - 0.5) * 4,
        vy: 1.5 + Math.random() * 2.5,
        vz: (Math.random() - 0.5) * 4,
        rotSpeed: (Math.random() - 0.5) * 12,
        life: 0,
        maxLife: 0.38 + Math.random() * 0.18,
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
        if (e.disposeMat && e.mesh.material) e.mesh.material.dispose();
        effects.splice(i, 1);
      }
    }
  }

  function createMonsterMesh(type) {
    const a = buildSharedAssets();
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    if (type === 'goblin') {
      const torsoGroup = new THREE.Group();
      torsoGroup.position.set(0, 0.72, 0);

      const torsoMesh = new THREE.Mesh(a.goblinTorsoGeo, a.bodyMat);
      const eyeMesh = new THREE.Mesh(a.goblinEyeGeo, a.goblinEyeMat);
      const armR = new THREE.Mesh(a.goblinArmRGeo, a.bodyMat);
      armR.position.set(-0.34, 0.18, 0);
      const armL = new THREE.Mesh(a.goblinArmLGeo, a.bodyMat);
      armL.position.set(0.34, 0.18, 0);
      torsoGroup.add(torsoMesh, eyeMesh, armR, armL);

      const legR = new THREE.Mesh(a.goblinLegGeo, a.bodyMat);
      legR.position.set(-0.18, 0.56, 0);
      const legL = new THREE.Mesh(a.goblinLegGeo, a.bodyMat);
      legL.position.set(0.18, 0.56, 0);

      body.add(torsoGroup, legR, legL);
      root.add(createContactShadow(0.72));

      return {
        root,
        body,
        parts: { torso: torsoGroup, armR, armL, legR, legL },
        flashOpaque: [torsoMesh, armR, armL, legR, legL],
        flashSlime: [],
      };
    }

    if (type === 'slime') {
      const coreMesh = new THREE.Mesh(a.slimeCoreGeo, a.bodyMat);
      const blobMesh = new THREE.Mesh(a.slimeBlobGeo, a.slimeBlobMat);
      body.add(coreMesh, blobMesh);
      root.add(createContactShadow(0.82));

      return {
        root,
        body,
        parts: null,
        flashOpaque: [coreMesh],
        flashSlime: [blobMesh],
      };
    }

    // Golem
    const bodyMesh = new THREE.Mesh(a.golemBodyGeo, a.bodyMat);
    const runeMesh = new THREE.Mesh(a.golemRuneGeo, a.golemRuneMat);
    const legL = new THREE.Mesh(a.golemLegGeo, a.bodyMat);
    legL.position.set(0.38, 0.42, 0);
    const legR = new THREE.Mesh(a.golemLegGeo, a.bodyMat);
    legR.position.set(-0.38, 0.42, 0);
    const armL = new THREE.Mesh(a.golemArmGeo, a.bodyMat);
    armL.position.set(1.12, 1.32, 0.18);
    armL.rotation.z = -0.12;
    const armR = new THREE.Mesh(a.golemArmGeo, a.bodyMat);
    armR.position.set(-1.12, 1.32, 0.18);
    armR.rotation.z = 0.12;

    body.add(legL, legR, bodyMesh, runeMesh, armL, armR);
    root.add(createContactShadow(1.25));

    return {
      root,
      body,
      parts: { legL, legR, armL, armR },
      flashOpaque: [legL, legR, bodyMesh, armL, armR],
      flashSlime: [],
    };
  }

  function setEnemyFlash(e, mode) {
    if (e.flashMode === mode) return;
    e.flashMode = mode;
    const a = sharedAssets;
    if (!a) return;

    const opaqueMat = mode === 1 ? a.flashWhiteMat : mode === 2 ? a.flashRedMat : a.bodyMat;
    const slimeMat = mode === 1 ? a.slimeFlashWhiteMat : mode === 2 ? a.slimeFlashRedMat : a.slimeBlobMat;

    for (let i = 0; i < e.flashOpaque.length; i++) e.flashOpaque[i].material = opaqueMat;
    for (let i = 0; i < e.flashSlime.length; i++) e.flashSlime[i].material = slimeMat;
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
        if (recipe) recipe.apply(built.root, THREE, config, helpers);
        built.root.position.set(x, 0, z);
        scene.add(built.root);

        const hpWrap = document.createElement('div');
        hpWrap.style.cssText = 'position:fixed; left:0; top:0; display:none; flex-direction:column; align-items:center; transform:translate3d(-9999px,-9999px,0); pointer-events:none; z-index:15; will-change:transform;';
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
          parts: built.parts,
          flashOpaque: built.flashOpaque,
          flashSlime: built.flashSlime,
          flashMode: 0,
          cullRadius: def.id === 'golem' ? 3.2 : 2.2,
          hpWrap,
          hpFill: hpWrap.querySelector('.m-hp-fill'),
          hpVisible: false,
          lastBarX: -9999,
          lastBarY: -9999,
          lastHpPct: 100,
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
      events.emit('combat:hit', {
        hitPos: new THREE.Vector3(e.x, e.def.id === 'golem' ? 1.8 : 1.1, e.z),
        comboIndex: payload?.combo,
        hitNormal: new THREE.Vector3(-dirX, 0, -dirZ),
        swingDir: new THREE.Vector3(dirX, 0, dirZ),
      });
      e.flashTimer = 0.14;
      setEnemyFlash(e, 1);
      e.knockVx = (dx / (dist || 1)) * 7.0;
      e.knockVz = (dz / (dist || 1)) * 7.0;
      e.knockTimer = config.ai.knockbackDuration;
      spawnHitEffect(e.x, 0, e.z, e.def.id === 'golem' ? 0x62f5ff : 0xff6b6b);

      if (e.hp <= 0) {
        e.alive = false;
        e.mesh.visible = false;
        if (e.hpVisible) {
          e.hpWrap.style.display = 'none';
          e.hpVisible = false;
        }
        setEnemyFlash(e, 0);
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

  function hideHpBar(e) {
    if (e.hpVisible) {
      e.hpWrap.style.display = 'none';
      e.hpVisible = false;
    }
  }

  function updateOverlayBars() {
    if (!camera) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const maxHpDist = config.ai.hpBarMaxDistance;

    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.alive || !e.mesh.visible || e.hp >= e.maxHp || distXZ(camera.position.x, camera.position.z, e.x, e.z) > maxHpDist) {
        hideHpBar(e);
        continue;
      }

      tempVec.set(e.x, e.def.id === 'golem' ? 3.1 : 1.75, e.z);
      tempVec.project(camera);
      if (tempVec.z > 1 || tempVec.z < -1) {
        hideHpBar(e);
        continue;
      }

      if (!e.hpVisible) {
        e.hpWrap.style.display = 'flex';
        e.hpVisible = true;
      }

      const sx = Math.round((tempVec.x * 0.5 + 0.5) * w);
      const sy = Math.round((-tempVec.y * 0.5 + 0.5) * h);
      if (sx !== e.lastBarX || sy !== e.lastBarY) {
        e.lastBarX = sx;
        e.lastBarY = sy;
        e.hpWrap.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
      }

      const pct = Math.round(clamp((e.hp / e.maxHp) * 100, 0, 100));
      if (pct !== e.lastHpPct) {
        e.lastHpPct = pct;
        e.hpFill.style.width = `${pct}%`;
      }
    }
  }

  return {
    name: 'creatures',

    init(game) {
      scene = game.scene;
      camera = game.camera;
      events = game.events;
      overlayEl = document.getElementById('ui-layer') || document.body;

      buildSharedAssets();
      const worldSystem = game.systems?.get?.('world');
      const worldOccluders = worldSystem?.getCullOccluders?.();
      visibilityCuller.loadWorldOccluders(worldOccluders ? config.village : null, worldOccluders);
      spawnAllInitial();
      enemies.forEach((enemy) => game.systems.validateAssetRoot(enemy.mesh));

      unsubAttack = events.on('player:attack', handlePlayerAttack);
      unsubPlayerPos = events.on('player:position', (pos) => {
        if (pos) playerPosRef.copy(pos);
      });
      unsubAtmosphere = events.on('environment:atmosphere', (info) => {
        if (typeof info?.fogFar === 'number') {
          cullDistance = Math.max(info.fogFar + 6, 20);
          visibilityCuller.hideDistance = cullDistance;
        }
      });
      unsubCullOccluders = events.on('world:cullOccluders', (occluders) => {
        visibilityCuller.loadWorldOccluders(config, occluders);
      });
    },

    update(dt) {
      elapsedTime += dt;
      frameCount++;
      updateEffects(dt);

      const px = playerPosRef.x;
      const pz = playerPosRef.z;

      // Hitung frustum kamera pemain 1x per frame
      let hasFrustum = false;
      if (camera) {
        camera.updateMatrixWorld();
        projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        frustum.setFromProjectionMatrix(projScreenMatrix);
        hasFrustum = true;
      }

      if (sharedAssets) {
        sharedAssets.golemRuneMat.emissiveIntensity = 0.85 + Math.sin(elapsedTime * 4) * 0.35;
      }

      const cullerStats = visibilityCuller.update(camera, enemies);
      if (elapsedTime - cullerStatsLogTime >= 1) {
        cullerStatsLogTime = elapsedTime;
        window.__valoriaCullerStats = cullerStats;
        console.debug('[VisibilityCuller]', cullerStats);
      }

      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.alive) {
          e.respawnTimer -= dt;
          if (e.respawnTimer <= 0) {
            e.alive = true;
            e.hp = e.maxHp;
            e.x = e.homeX;
            e.z = e.homeZ;
            e.lastHpPct = 100;
            e.hpFill.style.width = '100%';
            setEnemyFlash(e, 0);
            e.mesh.position.set(e.x, 0, e.z);
            e.mesh.visible = true;
          }
          continue;
        }

        const dAggro = distXZ(e.x, e.z, px, pz);
        const cullStatus = e._cull;
        if (cullStatus?.aiTier === 2 && dAggro >= 12 && ((frameCount + e.id) % 30 !== 0)) {
          continue;
        }

        if (e.flashTimer > 0) e.flashTimer -= dt;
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
              e.telegraphTimer = 0;
            } else if (e.attackCooldown <= 0) {
              if (e.telegraphTimer <= 0) e.telegraphTimer = config.ai.telegraphDuration;
              e.telegraphTimer -= dt;
              if (e.telegraphTimer <= 0) {
                e.attackCooldown = e.def.attackCooldown;
                if (e.def.id === 'golem') {
                  spawnGolemAttackEffect(
                    e.x + Math.sin(e.mesh.rotation.y) * 1.2,
                    e.z + Math.cos(e.mesh.rotation.y) * 1.2
                  );
                }
              }
            }
          } else {
            e.telegraphTimer = 0;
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

        const flashMode = e.flashTimer > 0 ? 1 : e.telegraphTimer > 0 ? 2 : 0;
        setEnemyFlash(e, flashMode);

        e.x = clamp(e.x, -config.playBoundary, config.playBoundary);
        e.z = clamp(e.z, -config.playBoundary, config.playBoundary);
        e.mesh.position.set(e.x, 0, e.z);

        const visible = e._cull?.visible ?? true;
        const camDist = distXZ(camera.position.x, camera.position.z, e.x, e.z);

        if (!visible) continue;
        if (camDist > animThrottleDistance && ((frameCount + e.id) % 3 !== 0)) continue;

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
        }
      }

      separateEnemies();
      updateOverlayBars();
    },

    dispose() {
      if (unsubAttack) unsubAttack();
      if (unsubPlayerPos) unsubPlayerPos();
      if (unsubAtmosphere) unsubAtmosphere();
      if (unsubCullOccluders) unsubCullOccluders();
      unsubAttack = null;
      unsubPlayerPos = null;
      unsubAtmosphere = null;
      unsubCullOccluders = null;

      enemies.forEach((e) => {
        if (scene) scene.remove(e.mesh);
        if (e.hpWrap && e.hpWrap.parentNode) e.hpWrap.parentNode.removeChild(e.hpWrap);
      });
      effects.forEach((fx) => {
        if (scene) scene.remove(fx.mesh);
        if (fx.disposeMat && fx.mesh.material) fx.mesh.material.dispose();
      });
      enemies.length = 0;
      effects.length = 0;

      disposables.forEach((d) => d.dispose && d.dispose());
      disposables.length = 0;
      hitMatCache.clear();
      sharedAssets = null;
      fxCache = null;

      if (helpers.disposeResources) helpers.disposeResources();
      scene = null;
      camera = null;
      events = null;
      overlayEl = null;
    },
  };
}