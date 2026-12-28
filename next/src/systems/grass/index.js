import * as THREE from 'three';
import config from './config.json' with { type: 'json' };

/**
 * Menghasilkan angka pseudo-acak deterministik berdasarkan seed.
 */
function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Membuat geometri sehelai rumput low-poly berbentuk segitiga meruncing.
 */
function createBladeGeometry(width, height) {
  const geo = new THREE.BufferGeometry();
  const half = width * 0.5;

  const positions = new Float32Array([
    -half, 0, 0,
     half, 0, 0,
     0, height, 0,
  ]);

  const uvs = new Float32Array([
    0, 0,
    1, 0,
    0.5, 1,
  ]);

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sistem rumput InstancedMesh per chunk dengan angin di vertex shader,
 * LOD otomatis berdasarkan jarak kamera, dan tanpa bayangan.
 */
export function createGrassSystem() {
  let scene = null;
  let camera = null;
  let events = null;

  let bladeGeo = null;
  let grassMat = null;
  let chunks = [];

  let density = config.defaultDensity;
  let elapsed = 0;

  let unsubDensity = null;
  let unsubAtmosphere = null;

  const tempChunkCenter = new THREE.Vector3();
  const baseColor = new THREE.Color(config.blade.baseColor);
  const tipColor = new THREE.Color(config.blade.tipColor);
  const fogColor = new THREE.Color('#8ecae6');

  function createShaderMaterial() {
    return new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uWindSpeed: { value: config.wind.speed },
        uWindStrength: { value: config.wind.strength },
        uWindFreq: { value: config.wind.frequency },
        uBaseColor: { value: baseColor.clone() },
        uTipColor: { value: tipColor.clone() },
        uLightIntensity: { value: 1.0 },
        uFogColor: { value: fogColor.clone() },
        uFogNear: { value: 22.0 },
        uFogFar: { value: 78.0 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uWindSpeed;
        uniform float uWindStrength;
        uniform float uWindFreq;

        varying float vHeight;
        varying float vFogDepth;

        void main() {
          vHeight = uv.y;

          vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
          float swayPhase = uTime * uWindSpeed + worldPos.x * uWindFreq + worldPos.z * uWindFreq;
          float sway = sin(swayPhase) * uWindStrength * vHeight * vHeight;
          worldPos.x += sway;
          worldPos.z += sway * 0.45;

          vec4 mvPosition = viewMatrix * worldPos;
          vFogDepth = -mvPosition.z;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uBaseColor;
        uniform vec3 uTipColor;
        uniform float uLightIntensity;
        uniform vec3 uFogColor;
        uniform float uFogNear;
        uniform float uFogFar;

        varying float vHeight;
        varying float vFogDepth;

        void main() {
          vec3 col = mix(uBaseColor, uTipColor, vHeight) * uLightIntensity;
          float fogFactor = smoothstep(uFogNear, uFogFar, vFogDepth);
          col = mix(col, uFogColor, fogFactor);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }

  function buildChunks() {
    const dummy = new THREE.Object3D();
    const { chunkSize, gridRadius, maxInstancesPerChunk } = config;

    for (let cx = -gridRadius; cx <= gridRadius; cx++) {
      for (let cz = -gridRadius; cz <= gridRadius; cz++) {
        const mesh = new THREE.InstancedMesh(bladeGeo, grassMat, maxInstancesPerChunk);
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.frustumCulled = true;

        const rand = seededRandom((cx + 100) * 73856093 ^ (cz + 100) * 19349663);
        const originX = cx * chunkSize;
        const originZ = cz * chunkSize;

        for (let i = 0; i < maxInstancesPerChunk; i++) {
          const x = originX + (rand() - 0.5) * chunkSize;
          const z = originZ + (rand() - 0.5) * chunkSize;
          const scale = 0.75 + rand() * 0.65;

          dummy.position.set(x, 0, z);
          dummy.rotation.set(0, rand() * Math.PI * 2, (rand() - 0.5) * 0.15);
          dummy.scale.set(scale, scale, scale);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        }

        mesh.instanceMatrix.needsUpdate = true;
        mesh.count = Math.floor(maxInstancesPerChunk * density);
        scene.add(mesh);

        chunks.push({
          mesh,
          centerX: originX,
          centerZ: originZ,
        });
      }
    }
  }

  function emitStats(totalVisible) {
    events.emit('grass:stats', {
      chunks: chunks.length,
      instances: totalVisible,
      density,
    });
  }

  return {
    name: 'grass',

    init(game) {
      scene = game.scene;
      camera = game.camera;
      events = game.events;

      bladeGeo = createBladeGeometry(config.blade.width, config.blade.height);
      grassMat = createShaderMaterial();

      if (scene.fog) {
        grassMat.uniforms.uFogNear.value = scene.fog.near;
        grassMat.uniforms.uFogFar.value = scene.fog.far;
        grassMat.uniforms.uFogColor.value.copy(scene.fog.color);
      }

      buildChunks();

      unsubDensity = events.on('grass:density', (val) => {
        density = THREE.MathUtils.clamp(Number(val), 0, 1);
      });

      unsubAtmosphere = events.on('environment:atmosphere', (info) => {
        if (!grassMat) return;
        grassMat.uniforms.uFogColor.value.copy(info.skyColor);
        const lightFactor = THREE.MathUtils.clamp(info.ambientFactor + 0.35, 0.35, 1.25);
        grassMat.uniforms.uLightIntensity.value = lightFactor;
      });
    },

    update(dt) {
      if (!grassMat || !camera) return;

      elapsed += dt;
      grassMat.uniforms.uTime.value = elapsed;

      let totalInstances = 0;
      const baseCount = Math.floor(config.maxInstancesPerChunk * density);
      const { nearDistance, farDistance, farRatio } = config.lod;

      for (let i = 0; i < chunks.length; i++) {
        const c = chunks[i];
        tempChunkCenter.set(c.centerX, 0, c.centerZ);
        const dist = camera.position.distanceTo(tempChunkCenter);

        let lodFactor = 1.0;
        if (dist > farDistance) {
          lodFactor = 0.0;
        } else if (dist > nearDistance) {
          const t = (dist - nearDistance) / (farDistance - nearDistance);
          lodFactor = THREE.MathUtils.lerp(1.0, farRatio, t);
        }

        const count = Math.floor(baseCount * lodFactor);
        c.mesh.count = count;
        c.mesh.visible = count > 0;
        totalInstances += count;
      }

      emitStats(totalInstances);
    },

    dispose() {
      if (unsubDensity) unsubDensity();
      if (unsubAtmosphere) unsubAtmosphere();

      for (let i = 0; i < chunks.length; i++) {
        scene.remove(chunks[i].mesh);
        chunks[i].mesh.dispose();
      }
      chunks = [];

      if (bladeGeo) bladeGeo.dispose();
      if (grassMat) grassMat.dispose();

      scene = null;
      camera = null;
      events = null;
    },
  };
}