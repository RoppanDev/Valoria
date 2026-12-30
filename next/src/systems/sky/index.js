import * as THREE from 'three';
import defaultConfig from './config.json' with { type: 'json' };

/**
 * Sistem langit prosedural ringan berbasis Sky Dome (ShaderMaterial):
 * - Gradasi langit dinamis (zenith ke horizon)
 * - Matahari & glow halo
 * - Bulan & cahaya lembut di sisi berlawanan matahari
 * - Awan prosedural bergerak
 * - Bintang berkelip saat malam
 * Seluruh elemen digambar dalam 1 draw call tanpa tekstur eksternal.
 */
export function createSkySystem(options = {}) {
  const config = structuredClone(options.config ?? defaultConfig);
  config.dome.radius = THREE.MathUtils.clamp(Number(config.dome.radius) || 220, 50, 500);
  config.dome.widthSegments = THREE.MathUtils.clamp(Math.floor(Number(config.dome.widthSegments) || 24), 8, 64);
  config.dome.heightSegments = THREE.MathUtils.clamp(Math.floor(Number(config.dome.heightSegments) || 16), 8, 64);
  config.sun.size = THREE.MathUtils.clamp(Number(config.sun.size) || 0.996, 0.8, 0.9999);
  config.sun.haloPower = THREE.MathUtils.clamp(Number(config.sun.haloPower) || 24, 1, 100);
  config.moon.size = THREE.MathUtils.clamp(Number(config.moon.size) || 0.9972, 0.8, 0.9999);
  config.moon.haloPower = THREE.MathUtils.clamp(Number(config.moon.haloPower) || 42, 1, 100);
  config.clouds.scale = THREE.MathUtils.clamp(Number(config.clouds.scale) || 2.8, 0.1, 20);
  config.stars.scale = THREE.MathUtils.clamp(Number(config.stars.scale) || 140, 1, 500);
  const recipe = options.recipe;
  const helpers = options.helpers ?? {};
  let scene = null;
  let camera = null;
  let events = null;

  let assetRoot = null;
  let skyMesh = null;
  let skyGeo = null;
  let skyMat = null;

  let unsubAtmosphere = null;
  let elapsed = 0;

  const colDayZenith = new THREE.Color(config.colors.dayZenith);
  const colDayHorizon = new THREE.Color(config.colors.dayHorizon);
  const colDawnZenith = new THREE.Color(config.colors.dawnZenith);
  const colDawnHorizon = new THREE.Color(config.colors.dawnHorizon);
  const colDuskZenith = new THREE.Color(config.colors.duskZenith);
  const colDuskHorizon = new THREE.Color(config.colors.duskHorizon);
  const colNightZenith = new THREE.Color(config.colors.nightZenith);
  const colNightHorizon = new THREE.Color(config.colors.nightHorizon);

  const colCloudDay = new THREE.Color(config.colors.cloudDay);
  const colCloudDusk = new THREE.Color(config.colors.cloudDusk);
  const colCloudNight = new THREE.Color(config.colors.cloudNight);
  const colSun = new THREE.Color(config.colors.sunColor);
  const colMoon = new THREE.Color(config.colors.moonColor);

  const tempZenith = new THREE.Color();
  const tempHorizon = new THREE.Color();
  const tempCloud = new THREE.Color();
  const tempSunDir = new THREE.Vector3(0, 1, 0);

  function createSkyMaterial() {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uZenithColor: { value: colDayZenith.clone() },
        uHorizonColor: { value: colDayHorizon.clone() },
        uSunColor: { value: colSun.clone() },
        uSunDir: { value: tempSunDir.clone() },
        uSunSize: { value: config.sun.size },
        uSunHaloPower: { value: config.sun.haloPower },
        uMoonColor: { value: colMoon.clone() },
        uMoonSize: { value: config.moon.size },
        uMoonHaloPower: { value: config.moon.haloPower },
        uCloudColor: { value: colCloudDay.clone() },
        uCloudSpeed: { value: config.clouds.speed },
        uCloudScale: { value: config.clouds.scale },
        uCloudThreshold: { value: config.clouds.threshold },
        uCloudSoftness: { value: config.clouds.softness },
        uStarIntensity: { value: 0.0 },
        uStarScale: { value: config.stars.scale },
        uStarTwinkle: { value: config.stars.twinkleSpeed },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldDir;

        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uZenithColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        uniform float uSunSize;
        uniform float uSunHaloPower;
        uniform vec3 uMoonColor;
        uniform float uMoonSize;
        uniform float uMoonHaloPower;
        uniform vec3 uCloudColor;
        uniform float uCloudSpeed;
        uniform float uCloudScale;
        uniform float uCloudThreshold;
        uniform float uCloudSoftness;
        uniform float uStarIntensity;
        uniform float uStarScale;
        uniform float uStarTwinkle;

        varying vec3 vWorldDir;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);

          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));

          return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }

        float fbm(vec2 p) {
          float value = 0.0;
          float amp = 0.5;
          for (int i = 0; i < 3; i++) {
            value += amp * noise(p);
            p *= 2.05;
            amp *= 0.5;
          }
          return value;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          vec3 sunDir = normalize(uSunDir);
          vec3 moonDir = -sunDir;
          float h = clamp(dir.y, 0.0, 1.0);

          // 1. Gradasi langit dari horizon ke zenith
          float grad = pow(h, 0.55);
          vec3 skyCol = mix(uHorizonColor, uZenithColor, grad);

          // 2. Matahari dan glow halo
          float sunDot = max(dot(dir, sunDir), 0.0);
          float sunHalo = pow(sunDot, uSunHaloPower) * 0.45 * smoothstep(-0.08, 0.15, sunDir.y);
          float sunDisc = smoothstep(uSunSize - 0.002, uSunSize + 0.001, sunDot) * smoothstep(-0.04, 0.05, sunDir.y);
          skyCol += uSunColor * (sunHalo + sunDisc * 1.15);

          // 3. Bulan dan cahaya lembut di seberang matahari
          float moonDot = max(dot(dir, moonDir), 0.0);
          float moonVisible = smoothstep(-0.04, 0.08, moonDir.y);
          float moonHalo = pow(moonDot, uMoonHaloPower) * 0.32 * moonVisible;
          float moonDisc = smoothstep(uMoonSize - 0.0015, uMoonSize + 0.0008, moonDot) * moonVisible;
          skyCol += uMoonColor * (moonHalo + moonDisc * 0.95);

          // 4. Bintang saat malam
          if (uStarIntensity > 0.01 && dir.y > 0.02) {
            vec2 starUv = floor(dir.xz / max(dir.y, 0.08) * uStarScale);
            float starVal = hash21(starUv);
            if (starVal > 0.992) {
              float twinkle = 0.65 + 0.35 * sin(uTime * uStarTwinkle + starVal * 100.0);
              float starFade = smoothstep(0.02, 0.3, dir.y);
              skyCol += vec3(0.95, 0.97, 1.0) * twinkle * starFade * uStarIntensity;
            }
          }

          // 5. Awan prosedural tipis dan ringan
          if (dir.y > 0.01) {
            vec2 cloudUv = dir.xz / (dir.y + 0.22) * uCloudScale + vec2(uTime * uCloudSpeed, uTime * uCloudSpeed * 0.35);
            float n = fbm(cloudUv);
            float cloudMask = smoothstep(uCloudThreshold, uCloudThreshold + uCloudSoftness, n);
            float horizonFade = smoothstep(0.01, 0.22, dir.y);
            skyCol = mix(skyCol, uCloudColor, cloudMask * horizonFade * 0.72);
          }

          gl_FragColor = vec4(skyCol, 1.0);
        }
      `,
    });
  }

  function updateColorsFromAtmosphere(info) {
    if (!skyMat) return;

    const { timeOfDay, sunHeight } = info;
    const angle = timeOfDay * Math.PI * 2 - Math.PI / 2;
    const isMorning = Math.cos(angle) >= 0;

    tempSunDir.set(Math.cos(angle), Math.sin(angle), 0.38).normalize();
    skyMat.uniforms.uSunDir.value.copy(tempSunDir);

    if (sunHeight < -0.15) {
      tempZenith.copy(colNightZenith);
      tempHorizon.copy(colNightHorizon);
      tempCloud.copy(colCloudNight);
      skyMat.uniforms.uStarIntensity.value = 1.0;
    } else if (sunHeight < 0.2) {
      const t = (sunHeight + 0.15) / 0.35;
      const targetZenith = isMorning ? colDawnZenith : colDuskZenith;
      const targetHorizon = isMorning ? colDawnHorizon : colDuskHorizon;

      tempZenith.copy(colNightZenith).lerp(targetZenith, t);
      tempHorizon.copy(colNightHorizon).lerp(targetHorizon, t);
      tempCloud.copy(colCloudNight).lerp(colCloudDusk, t);
      skyMat.uniforms.uStarIntensity.value = 1.0 - t;
    } else {
      const t = Math.min((sunHeight - 0.2) / 0.45, 1.0);
      const startZenith = isMorning ? colDawnZenith : colDuskZenith;
      const startHorizon = isMorning ? colDawnHorizon : colDuskHorizon;

      tempZenith.copy(startZenith).lerp(colDayZenith, t);
      tempHorizon.copy(startHorizon).lerp(colDayHorizon, t);
      tempCloud.copy(colCloudDusk).lerp(colCloudDay, t);
      skyMat.uniforms.uStarIntensity.value = 0.0;
    }

    skyMat.uniforms.uZenithColor.value.copy(tempZenith);
    skyMat.uniforms.uHorizonColor.value.copy(tempHorizon);
    skyMat.uniforms.uCloudColor.value.copy(tempCloud);
  }

  return {
    name: 'sky',

    init(game) {
      scene = game.scene;
      camera = game.camera;
      events = game.events;
      assetRoot = new THREE.Group();

      skyGeo = new THREE.SphereGeometry(
        config.dome.radius,
        config.dome.widthSegments,
        config.dome.heightSegments
      );
      skyMat = createSkyMaterial();

      skyMesh = new THREE.Mesh(skyGeo, skyMat);
      skyMesh.frustumCulled = false;
      skyMesh.renderOrder = -10;
      assetRoot.add(skyMesh);
      scene.add(assetRoot);
      if (recipe) recipe.apply(assetRoot, THREE, config, helpers);
      game.systems.validateAssetRoot(assetRoot);

      unsubAtmosphere = events.on('environment:atmosphere', updateColorsFromAtmosphere);
    },

    update(dt) {
      elapsed += dt;
      if (skyMat) {
        skyMat.uniforms.uTime.value = elapsed;
      }
      if (skyMesh && camera) {
        skyMesh.position.copy(camera.position);
      }
    },

    dispose() {
      if (unsubAtmosphere) {
        unsubAtmosphere();
        unsubAtmosphere = null;
      }
      if (assetRoot) scene.remove(assetRoot);
      if (skyGeo) skyGeo.dispose();
      if (skyMat) skyMat.dispose();
      if (helpers.disposeResources) helpers.disposeResources();

      assetRoot = null;
      scene = null;
      camera = null;
      events = null;
    },
  };
}