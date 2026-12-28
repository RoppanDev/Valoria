import * as THREE from 'three';
import config from './config.json' with { type: 'json' };

/**
 * Sistem lingkungan: tanah, kabut, pencahayaan, dan siklus siang-malam.
 */
export function createEnvironmentSystem() {
  let scene = null;
  let events = null;

  let groundMesh = null;
  let groundGeo = null;
  let groundMat = null;

  let sunLight = null;
  let hemiLight = null;
  let fog = null;

  let timeOfDay = config.dayNight.initialTime;
  let autoCycle = config.dayNight.autoCycle;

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
    });
  }

  return {
    name: 'environment',

    init(game) {
      scene = game.scene;
      events = game.events;

      fog = new THREE.Fog(config.dayNight.colors.daySky, config.fog.near, config.fog.far);
      scene.fog = fog;

      groundGeo = new THREE.PlaneGeometry(
        config.ground.size,
        config.ground.size,
        config.ground.segments,
        config.ground.segments
      );
      groundGeo.rotateX(-Math.PI / 2);

      groundMat = new THREE.MeshStandardMaterial({
        color: config.ground.color,
        roughness: 0.95,
        metalness: 0.0,
      });

      groundMesh = new THREE.Mesh(groundGeo, groundMat);
      groundMesh.receiveShadow = false;
      groundMesh.castShadow = false;
      scene.add(groundMesh);

      hemiLight = new THREE.HemisphereLight('#ffffff', '#1e3a1e', 0.7);
      scene.add(hemiLight);

      sunLight = new THREE.DirectionalLight('#fff7e6', 1.8);
      sunLight.castShadow = false;
      scene.add(sunLight);

      unsubSetTime = events.on('daynight:set', (val) => {
        if (typeof val === 'number') {
          timeOfDay = ((val % 1) + 1) % 1;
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
        applyAtmosphere();
      }
    },

    dispose() {
      if (unsubSetTime) unsubSetTime();
      if (unsubToggleAuto) unsubToggleAuto();

      if (groundMesh) scene.remove(groundMesh);
      if (groundGeo) groundGeo.dispose();
      if (groundMat) groundMat.dispose();
      if (hemiLight) scene.remove(hemiLight);
      if (sunLight) scene.remove(sunLight);
      if (scene) scene.fog = null;

      scene = null;
      events = null;
    },
  };
}