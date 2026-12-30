import * as THREE from 'three';
import defaultConfig from './config.json' with { type: 'json' };

/**
 * Sistem lingkungan: tanah, kabut, pencahayaan, dan siklus siang-malam.
 */
export function createEnvironmentSystem(options = {}) {
  const config = structuredClone(options.config ?? defaultConfig);
  config.ground.size = THREE.MathUtils.clamp(Number(config.ground.size) || 160, 20, 320);
  config.ground.segments = THREE.MathUtils.clamp(Math.floor(Number(config.ground.segments) || 16), 1, 64);
  config.fog.near = THREE.MathUtils.clamp(Number(config.fog.near) || 20, 0, 200);
  config.fog.far = THREE.MathUtils.clamp(Number(config.fog.far) || 74, config.fog.near + 1, 400);
  config.dayNight.initialTime = THREE.MathUtils.clamp(Number(config.dayNight.initialTime) || 0, 0, 1);
  config.dayNight.cycleSpeed = THREE.MathUtils.clamp(Number(config.dayNight.cycleSpeed) || 0, 0, 1);
  config.dayNight.sunDistance = THREE.MathUtils.clamp(Number(config.dayNight.sunDistance) || 60, 10, 300);

  const recipe = options.recipe;
  const helpers = options.helpers ?? {};
  let scene = null;
  let events = null;

  let assetRoot = null;
  let groundMesh = null;
  let groundGeo = null;
  let groundMat = null;

  let sunLight = null;
  let hemiLight = null;
  let fog = null;
  let previousFog = null;
  let previousBackground = null;

  let timeOfDay = config.dayNight.initialTime;
  let autoCycle = config.dayNight.autoCycle;
  let atmoTimer = 0;

  let unsubSetTime = null;
  let unsubToggleAuto = null;

  const colNightSky = new THREE.Color(config.dayNight.colors.nightSky);
  const colDawnSky = new THREE.Color(config.dayNight.colors.dawnSky);
  const colDaySky = new THREE.Color(config.dayNight.colors.daySky);
  const colDuskSky = new THREE.Color(config.dayNight.colors.duskSky);
  const colNightSun = new THREE.Color(config.dayNight.colors.nightSun);
  const colDaySun = new THREE.Color(config.dayNight.colors.daySun);
  const colDawnSun = new THREE.Color(config.dayNight.colors.dawnSun);

  const currentSky = new THREE.Color();
  const currentSun = new THREE.Color();

  /**
   * Menghitung warna langit, warna matahari, posisi, dan intensitas berdasarkan timeOfDay (0..1).
   */
  function applyAtmosphere() {
    const angle = timeOfDay * Math.PI * 2 - Math.PI / 2;
    const sunHeight = Math.sin(angle);
    const sunX = Math.cos(angle) * config.dayNight.sunDistance;
    const sunY = sunHeight * config.dayNight.sunDistance;

    sunLight.position.set(sunX, Math.max(sunY, 6), 24);

    if (sunHeight < -0.15) {
      currentSky.copy(colNightSky);
      currentSun.copy(colNightSun);
      sunLight.intensity = 0.35;
      hemiLight.intensity = 0.25;
    } else if (sunHeight < 0.2) {
      const t = (sunHeight + 0.15) / 0.35;
      const horizonCol = Math.cos(angle) >= 0 ? colDawnSky : colDuskSky;
      currentSky.copy(colNightSky).lerp(horizonCol, t);
      currentSun.copy(colNightSun).lerp(colDawnSun, t);
      sunLight.intensity = THREE.MathUtils.lerp(0.35, 1.35, t);
      hemiLight.intensity = THREE.MathUtils.lerp(0.25, 0.55, t);
    } else {
      const t = Math.min((sunHeight - 0.2) / 0.5, 1);
      const horizonCol = Math.cos(angle) >= 0 ? colDawnSky : colDuskSky;
      currentSky.copy(horizonCol).lerp(colDaySky, t);
      currentSun.copy(colDawnSun).lerp(colDaySun, t);
      sunLight.intensity = THREE.MathUtils.lerp(1.35, 2.0, t);
      hemiLight.intensity = THREE.MathUtils.lerp(0.55, 0.85, t);
    }

    scene.background = currentSky;
    fog.color.copy(currentSky);
    sunLight.color.copy(currentSun);

    events.emit('environment:atmosphere', {
      timeOfDay,
      sunHeight,
      skyColor: currentSky,
      sunColor: currentSun,
      ambientFactor: hemiLight.intensity,
      fogNear: fog.near,
      fogFar: fog.far,
    });
  }

  return {
    name: 'environment',

    init(game) {
      scene = game.scene;
      events = game.events;
      assetRoot = new THREE.Group();
      previousFog = scene.fog;
      previousBackground = scene.background;

      fog = new THREE.Fog(config.dayNight.colors.daySky, config.fog.near, config.fog.far);
      scene.fog = fog;

      groundGeo = new THREE.PlaneGeometry(
        config.ground.size,
        config.ground.size,
        config.ground.segments,
        config.ground.segments
      );
      groundGeo.rotateX(-Math.PI / 2);

      groundMat = new THREE.MeshLambertMaterial({
        color: config.ground.color,
      });

      groundMesh = new THREE.Mesh(groundGeo, groundMat);
      groundMesh.receiveShadow = false;
      groundMesh.castShadow = false;
      assetRoot.add(groundMesh);

      hemiLight = new THREE.HemisphereLight('#ffffff', '#1e3a1e', 0.7);
      assetRoot.add(hemiLight);

      sunLight = new THREE.DirectionalLight('#fff7e6', 1.8);
      sunLight.castShadow = false;
      assetRoot.add(sunLight);
      scene.add(assetRoot);
      if (recipe) recipe.apply(assetRoot, THREE, config, helpers);
      game.systems.validateAssetRoot(assetRoot);

      unsubSetTime = events.on('daynight:set', (val) => {
        if (typeof val === 'number') {
          timeOfDay = ((val % 1) + 1) % 1;
          atmoTimer = 0;
          applyAtmosphere();
        }
      });

      unsubToggleAuto = events.on('daynight:auto', (flag) => {
        autoCycle = Boolean(flag);
      });

      applyAtmosphere();
    },

    update(dt) {
      if (autoCycle) {
        timeOfDay = (timeOfDay + dt * config.dayNight.cycleSpeed) % 1;
        atmoTimer += dt;
        if (atmoTimer >= 0.1) {
          atmoTimer = 0;
          applyAtmosphere();
        }
      }
    },

    dispose() {
      if (unsubSetTime) unsubSetTime();
      if (unsubToggleAuto) unsubToggleAuto();

      if (assetRoot) scene.remove(assetRoot);
      if (groundGeo) groundGeo.dispose();
      if (groundMat) groundMat.dispose();
      if (scene && scene.fog === fog) {
        scene.fog = previousFog;
        scene.background = previousBackground;
      }
      if (helpers.disposeResources) helpers.disposeResources();

      atmoTimer = 0;
      assetRoot = null;
      previousFog = null;
      previousBackground = null;
      scene = null;
      events = null;
    },
  };
}