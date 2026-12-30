import * as THREE from 'three';
import defaultConfig from './config.json' with { type: 'json' };

/**
 * Sistem hujan ringan berbasis LineSegments dalam 1 draw call.
 * Seluruh tetesan hujan dihitung dalam kotak lokal yang selalu mengikuti posisi kamera.
 */
export function createRainSystem(options = {}) {
  const config = structuredClone(options.config ?? defaultConfig);
  config.maxDrops = THREE.MathUtils.clamp(Math.floor(Number(config.maxDrops) || 1), 1, 1800);
  config.defaultIntensity = THREE.MathUtils.clamp(Number(config.defaultIntensity) || 0, 0, 1);
  config.area.radius = THREE.MathUtils.clamp(Number(config.area.radius) || 28, 1, 60);
  config.area.height = THREE.MathUtils.clamp(Number(config.area.height) || 22, 1, 60);
  config.drop.speed = THREE.MathUtils.clamp(Number(config.drop.speed) || 26, 0, 100);
  config.drop.length = THREE.MathUtils.clamp(Number(config.drop.length) || 0.75, 0.05, 5);
  config.drop.windX = THREE.MathUtils.clamp(Number(config.drop.windX) || 0, -30, 30);
  config.drop.windZ = THREE.MathUtils.clamp(Number(config.drop.windZ) || 0, -30, 30);
  config.drop.opacity = THREE.MathUtils.clamp(Number(config.drop.opacity) || 0, 0, 1);
  const recipe = options.recipe;
  const helpers = options.helpers ?? {};
  let scene = null;
  let camera = null;
  let events = null;

  let rainLines = null;
  let rainRoot = null;
  let rainGeo = null;
  let rainMat = null;

  let isEnabled = config.enabled;
  let intensity = config.defaultIntensity;
  let dropsData = null;

  let unsubToggle = null;
  let unsubIntensity = null;

  const { maxDrops, area, drop } = config;

  function initDrops() {
    const positions = new Float32Array(maxDrops * 2 * 3);
    dropsData = new Float32Array(maxDrops * 3);

    for (let i = 0; i < maxDrops; i++) {
      const x = (Math.random() - 0.5) * area.radius * 2;
      const y = Math.random() * area.height;
      const z = (Math.random() - 0.5) * area.radius * 2;

      dropsData[i * 3] = x;
      dropsData[i * 3 + 1] = y;
      dropsData[i * 3 + 2] = z;

      const idx = i * 6;
      positions[idx] = x;
      positions[idx + 1] = y;
      positions[idx + 2] = z;

      positions[idx + 3] = x + drop.windX * 0.03;
      positions[idx + 4] = y - drop.length;
      positions[idx + 5] = z + drop.windZ * 0.03;
    }

    rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    rainGeo.setDrawRange(0, Math.floor(maxDrops * intensity) * 2);

    rainMat = new THREE.LineBasicMaterial({
      color: drop.color,
      transparent: true,
      opacity: drop.opacity,
      depthWrite: false,
    });

    rainLines = new THREE.LineSegments(rainGeo, rainMat);
    rainLines.frustumCulled = false;
    rainLines.visible = isEnabled;
    rainRoot.add(rainLines);
  }

  return {
    name: 'rain',

    init(game) {
      scene = game.scene;
      camera = game.camera;
      events = game.events;
      rainRoot = new THREE.Group();

      initDrops();
      scene.add(rainRoot);
      if (recipe) recipe.apply(rainRoot, THREE, config, helpers);
      game.systems.validateAssetRoot(rainRoot);

      unsubToggle = events.on('rain:toggle', (flag) => {
        isEnabled = typeof flag === 'boolean' ? flag : !isEnabled;
        if (rainLines) {
          rainLines.visible = isEnabled;
        }
        events.emit('rain:state', { enabled: isEnabled, intensity });
      });

      unsubIntensity = events.on('rain:intensity', (val) => {
        intensity = THREE.MathUtils.clamp(Number(val), 0, 1);
        if (rainGeo) {
          rainGeo.setDrawRange(0, Math.floor(maxDrops * intensity) * 2);
        }
        events.emit('rain:state', { enabled: isEnabled, intensity });
      });
    },

    update(dt) {
      if (!isEnabled || !rainLines || !rainGeo || !camera) return;

      rainLines.position.set(camera.position.x, 0, camera.position.z);

      const activeCount = Math.floor(maxDrops * intensity);
      const posAttr = rainGeo.getAttribute('position');
      const arr = posAttr.array;

      const dy = drop.speed * dt;
      const dx = drop.windX * dt;
      const dz = drop.windZ * dt;
      const halfArea = area.radius;
      const slantX = drop.windX * 0.03;
      const slantZ = drop.windZ * 0.03;

      for (let i = 0; i < activeCount; i++) {
        const dIdx = i * 3;
        let x = dropsData[dIdx] + dx;
        let y = dropsData[dIdx + 1] - dy;
        let z = dropsData[dIdx + 2] + dz;

        if (y < 0) {
          y = area.height;
          x = (Math.random() - 0.5) * area.radius * 2;
          z = (Math.random() - 0.5) * area.radius * 2;
        } else {
          if (x < -halfArea) x += area.radius * 2;
          if (x > halfArea) x -= area.radius * 2;
          if (z < -halfArea) z += area.radius * 2;
          if (z > halfArea) z -= area.radius * 2;
        }

        dropsData[dIdx] = x;
        dropsData[dIdx + 1] = y;
        dropsData[dIdx + 2] = z;

        const pIdx = i * 6;
        arr[pIdx] = x;
        arr[pIdx + 1] = y;
        arr[pIdx + 2] = z;

        arr[pIdx + 3] = x + slantX;
        arr[pIdx + 4] = y - drop.length;
        arr[pIdx + 5] = z + slantZ;
      }

      posAttr.needsUpdate = true;
    },

    dispose() {
      if (unsubToggle) unsubToggle();
      if (unsubIntensity) unsubIntensity();

      if (rainRoot) scene.remove(rainRoot);
      if (rainGeo) rainGeo.dispose();
      if (rainMat) rainMat.dispose();
      if (helpers.disposeResources) helpers.disposeResources();

      dropsData = null;
      scene = null;
      camera = null;
      events = null;
    },
  };
}