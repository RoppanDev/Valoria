import * as THREE from 'three';
import { EventBus } from './core/eventBus.js';
import { SystemLoader } from './core/systemLoader.js';
import { createFpsSystem } from './systems/fps/index.js';
import { createSkySystem } from './systems/sky/index.js';
import { createEnvironmentSystem } from './systems/environment/index.js';
import { createWorldSystem } from './systems/world/index.js';
import { createGrassSystem } from './systems/grass/index.js';
import { createBushesSystem } from './systems/bushes/index.js';
import { createRainSystem } from './systems/rain/index.js';
import { createPlayerSystem } from './systems/player/index.js';
import { createCreaturesSystem } from './systems/creatures/index.js';
import { createInventorySystem } from './systems/inventory/index.js';
import { createShopSystem } from './systems/shop/index.js';
import { createUiSystem } from './systems/ui/index.js';
import { createDemoUiSystem } from './systems/demoUi/index.js';
import { createLiveEditorSystem } from './systems/liveEditor/index.js';
import { createExcaliburGameBridge } from './systems/weapons/excalibur/excaliburBridge.js';
import { initExcaliburWeapon } from './systems/weapons/excalibur/excaliburWeapon.js';
import bushesConfigSource from './systems/bushes/config.json?raw';
import bushesRecipeSource from './systems/bushes/recipe.js?raw';
import grassConfigSource from './systems/grass/config.json?raw';
import grassRecipeSource from './systems/grass/recipe.js?raw';
import creaturesConfigSource from './systems/creatures/config.json?raw';
import creaturesRecipeSource from './systems/creatures/recipe.js?raw';
import playerConfigSource from './systems/player/config.json?raw';
import playerRecipeSource from './systems/player/recipe.js?raw';
import worldConfigSource from './systems/world/config.json?raw';
import worldRecipeSource from './systems/world/recipe.js?raw';
import skyConfigSource from './systems/sky/config.json?raw';
import skyRecipeSource from './systems/sky/recipe.js?raw';
import environmentConfigSource from './systems/environment/config.json?raw';
import environmentRecipeSource from './systems/environment/recipe.js?raw';
import rainConfigSource from './systems/rain/config.json?raw';
import rainRecipeSource from './systems/rain/recipe.js?raw';

const container = document.getElementById('app');
const events = new EventBus();
const loadingOverlay = document.getElementById('loading-overlay');
const loadingStatus = document.getElementById('loading-status');
if (!loadingOverlay || !loadingStatus) {
  throw new Error('Elemen loading overlay tidak ditemukan di index.html.');
}

const initialGrassReady = new Promise((resolve) => {
  events.once('grass:initialReady', resolve);
});

const isMobile =
  /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
  Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

const renderer = new THREE.WebGLRenderer({
  antialias: !isMobile,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = false;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0f172a');

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  300
);
camera.position.set(0, 5, 11);
camera.lookAt(0, 1.35, 0);

// Mode debug Frustum Culling ala split-screen (tekan F4)
const debugCamera = new THREE.PerspectiveCamera(58, 1, 0.5, 400);
const frustumHelper = new THREE.CameraHelper(camera);
frustumHelper.userData.isDebugHelper = true;
frustumHelper.visible = false;
scene.add(frustumHelper);

const dbgBack = new THREE.Vector3();
const dbgLook = new THREE.Vector3();
let debugFrustum = false;
let lastBadgeUpdate = 0;

const debugBadge = document.createElement('div');
debugBadge.style.cssText =
  'position:fixed; left:10px; bottom:10px; display:none; padding:6px 10px; border-radius:6px; background:rgba(15,23,42,0.85); color:#f8fafc; font:600 11px/1.35 monospace; pointer-events:none; z-index:9999; border:1px solid rgba(250,204,21,0.5);';
document.body.appendChild(debugBadge);

function setDebugFrustum(enabled) {
  debugFrustum = Boolean(enabled);
  debugBadge.style.display = debugFrustum ? 'block' : 'none';
  if (!debugFrustum) {
    frustumHelper.visible = false;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
}

function onKeyDown(e) {
  if (e.code === 'F4') {
    e.preventDefault();
    setDebugFrustum(!debugFrustum);
  }
}
window.addEventListener('keydown', onKeyDown);
window.toggleFrustumDebug = () => setDebugFrustum(!debugFrustum);

let excaliburBridge = null;
let excaliburOldChildren = [];
let combatHitUnsub = null;

const game = {
  THREE,
  renderer,
  scene,
  camera,
  events,
  container,
  systems: null,
};

const systems = new SystemLoader(game);
game.systems = systems;
const startupSystemLabels = new Map([
  ['fps', 'panel performa'],
  ['sky', 'langit'],
  ['environment', 'terrain dan lingkungan'],
  ['world', 'dunia'],
  ['grass', 'rumput'],
  ['bushes', 'semak'],
  ['rain', 'cuaca'],
  ['player', 'pemain'],
  ['creatures', 'makhluk'],
  ['inventory', 'inventaris'],
  ['shop', 'toko'],
  ['ui', 'antarmuka'],
  ['demoUi', 'panel demo'],
]);
const unsubscribeStartupProgress = events.on('system:initialized', ({ name }) => {
  loadingStatus.textContent = `Memuat ${startupSystemLabels.get(name) ?? name}...`;
});

const visualDefinitions = [
  { id: 'bushes', label: 'Semak', createSystem: createBushesSystem, configText: bushesConfigSource, recipeCode: bushesRecipeSource },
  { id: 'grass', label: 'Rumput', createSystem: createGrassSystem, configText: grassConfigSource, recipeCode: grassRecipeSource },
  { id: 'creatures', label: 'Makhluk', createSystem: createCreaturesSystem, configText: creaturesConfigSource, recipeCode: creaturesRecipeSource },
  { id: 'player', label: 'Pemain', createSystem: createPlayerSystem, configText: playerConfigSource, recipeCode: playerRecipeSource },
  { id: 'world', label: 'Bangunan dan pohon', createSystem: createWorldSystem, configText: worldConfigSource, recipeCode: worldRecipeSource },
  { id: 'sky', label: 'Langit', createSystem: createSkySystem, configText: skyConfigSource, recipeCode: skyRecipeSource },
  { id: 'environment', label: 'Lingkungan', createSystem: createEnvironmentSystem, configText: environmentConfigSource, recipeCode: environmentRecipeSource },
  { id: 'rain', label: 'Hujan', createSystem: createRainSystem, configText: rainConfigSource, recipeCode: rainRecipeSource },
];

function createVisualSystem(definition) {
  const config = JSON.parse(definition.configText);
  const { recipe, helpers } = import.meta.env.DEV
    ? systems.compileAssetRecipe(definition.recipeCode)
    : { recipe: null, helpers: {} };
  return definition.createSystem({ config, recipe, helpers });
}

const fpsSystem = createFpsSystem();
if (import.meta.env.DEV) systems.register(createLiveEditorSystem(visualDefinitions));
systems.register(fpsSystem);
systems.register(createVisualSystem(visualDefinitions[5]));
systems.register(createVisualSystem(visualDefinitions[6]));
systems.register(createVisualSystem(visualDefinitions[4]));
systems.register(createVisualSystem(visualDefinitions[1]));
systems.register(createVisualSystem(visualDefinitions[0]));
systems.register(createVisualSystem(visualDefinitions[7]));
systems.register(createVisualSystem(visualDefinitions[3]));
systems.register(createVisualSystem(visualDefinitions[2]));
systems.register(createInventorySystem());
systems.register(createShopSystem());
systems.register(createUiSystem());
systems.register(createDemoUiSystem());

function onResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  if (!debugFrustum) {
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setViewport(0, 0, width, height);
  }
  renderer.setSize(width, height);
  events.emit('window:resize', { width, height });
}

window.addEventListener('resize', onResize);

function renderFrame(now) {
  const width = window.innerWidth;
  const height = window.innerHeight;

  if (!debugFrustum) {
    renderer.render(scene, camera);
    fpsSystem.setRenderStats(renderer.info.render);
    return;
  }

  const halfH = Math.max(1, Math.floor(height / 2));
  const topH = Math.max(1, height - halfH);
  renderer.setScissorTest(true);

  // Panel ATAS: tampilan kamera pemain
  frustumHelper.visible = false;
  renderer.setViewport(0, halfH, width, topH);
  renderer.setScissor(0, halfH, width, topH);
  const topAspect = width / topH;
  if (Math.abs(camera.aspect - topAspect) > 0.001) {
    camera.aspect = topAspect;
    camera.updateProjectionMatrix();
  }
  renderer.render(scene, camera);
  const playerCalls = renderer.info.render.calls;
  const playerTris = renderer.info.render.triangles;
  fpsSystem.setRenderStats(renderer.info.render);

  // Panel BAWAH: kamera pengintai + frustum wireframe (kabut dimatikan agar batas culling jelas)
  camera.updateMatrixWorld();
  frustumHelper.update();
  frustumHelper.visible = true;

  dbgBack.set(0, 0, 1).applyQuaternion(camera.quaternion);
  dbgBack.y = 0;
  if (dbgBack.lengthSq() < 0.001) dbgBack.set(0, 0, 1);
  else dbgBack.normalize();

  debugCamera.position.copy(camera.position).addScaledVector(dbgBack, 28);
  debugCamera.position.y = Math.max(camera.position.y + 18, 22);
  dbgLook.copy(camera.position).addScaledVector(dbgBack, -14);
  debugCamera.lookAt(dbgLook);

  const dbgAspect = width / halfH;
  if (Math.abs(debugCamera.aspect - dbgAspect) > 0.001) {
    debugCamera.aspect = dbgAspect;
    debugCamera.updateProjectionMatrix();
  }

  const prevFog = scene.fog;
  scene.fog = null;
  renderer.setViewport(0, 0, width, halfH);
  renderer.setScissor(0, 0, width, halfH);
  renderer.render(scene, debugCamera);
  scene.fog = prevFog;

  if (now - lastBadgeUpdate > 180) {
    lastBadgeUpdate = now;
    debugBadge.textContent =
      `[F4] Tutup | Calls: ${playerCalls} | Tris: ${playerTris} | Geos: ${renderer.info.memory.geometries} | Tex: ${renderer.info.memory.textures}`;
  }
}

let lastTime = performance.now();
let animationFrameId = null;

function animate(now) {
  animationFrameId = requestAnimationFrame(animate);

  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  fpsSystem.begin();
  systems.updateAll(dt);
  renderFrame(now);
  fpsSystem.end();
}

async function setupExcalibur() {
  const playerSystem = systems.get('player');
  if (!playerSystem) return;

  const characterModel = playerSystem.getRig?.()?.root ?? null;
  const weaponSocket = playerSystem.getWeaponSocket?.() ?? null;
  if (!characterModel || !weaponSocket) return;

  excaliburOldChildren = [...weaponSocket.children];
  excaliburOldChildren.forEach((child) => {
    child.visible = false;
  });

  excaliburBridge = createExcaliburGameBridge({
    characterModel,
    weaponSocket,
    originalWeaponMesh: null,
    camera,
    getGroundHeight: () => 0,
    getSfxVolume: () => 1,
    isMobile,
  });

  await initExcaliburWeapon(excaliburBridge.ctx, excaliburBridge.model);
  excaliburBridge.finalizeSetup('diamond_blue');
  playerSystem.setWeaponBridge(excaliburBridge);
  playerSystem.weaponBridge = excaliburBridge;

  combatHitUnsub = events.on('combat:hit', (payload) => {
    if (!excaliburBridge || !payload?.hitPos) return;
    excaliburBridge.triggerHit(payload.hitPos, {
      comboIndex: payload.comboIndex,
      hitNormal: payload.hitNormal,
      swingDir: payload.swingDir,
    });
  });
}

async function compileStartupShaders() {
  const fxPool = scene.getObjectByName('__valoriaExcaliburFXPool');
  const hiddenFxMeshes = [];
  if (fxPool) {
    fxPool.traverse((object) => {
      if (object.isMesh && !object.visible) {
        object.visible = true;
        hiddenFxMeshes.push(object);
      }
    });
  }

  try {
    if (typeof renderer.compileAsync === 'function') {
      await renderer.compileAsync(scene, camera);
    } else if (typeof renderer.compile === 'function') {
      renderer.compile(scene, camera);
    } else {
      throw new Error('Renderer tidak mendukung kompilasi shader.');
    }
  } finally {
    hiddenFxMeshes.forEach((mesh) => {
      mesh.visible = false;
    });
  }
}

function dispose() {
  if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
  window.removeEventListener('resize', onResize);
  window.removeEventListener('keydown', onKeyDown);
  delete window.toggleFrustumDebug;
  if (combatHitUnsub) combatHitUnsub();
  combatHitUnsub = null;
  unsubscribeStartupProgress();
  if (excaliburBridge) excaliburBridge.dispose();
  excaliburBridge = null;
  excaliburOldChildren.forEach((child) => {
    child.visible = true;
  });
  excaliburOldChildren = [];
  if (debugBadge.parentNode) debugBadge.parentNode.removeChild(debugBadge);
  scene.remove(frustumHelper);
  if (frustumHelper.dispose) frustumHelper.dispose();
  systems.disposeAll();
  renderer.dispose();
  events.clear();
}

window.addEventListener('beforeunload', dispose);

async function startGame() {
  try {
    loadingStatus.textContent = 'Memuat sistem permainan...';
    await systems.initAll();
    loadingStatus.textContent = 'Menyiapkan senjata...';
    await setupExcalibur();

    lastTime = performance.now();
    animate(lastTime);

    loadingStatus.textContent = 'Membangun rumput terdekat...';
    await initialGrassReady;
    loadingStatus.textContent = 'Menyiapkan shader...';
    await compileStartupShaders();
    loadingOverlay.hidden = true;
  } catch (error) {
    loadingStatus.textContent = `Startup gagal: ${error.message}`;
    console.error('Valoria gagal dimulai.', error);
  }
}

startGame();