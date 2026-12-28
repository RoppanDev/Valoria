import * as THREE from 'three';
import { EventBus } from './core/eventBus.js';
import { SystemLoader } from './core/systemLoader.js';
import { createFpsSystem } from './systems/fps/index.js';
import { createSkySystem } from './systems/sky/index.js';
import { createEnvironmentSystem } from './systems/environment/index.js';
import { createWorldSystem } from './systems/world/index.js';
import { createGrassSystem } from './systems/grass/index.js';
import { createRainSystem } from './systems/rain/index.js';
import { createPlayerSystem } from './systems/player/index.js';
import { createCreaturesSystem } from './systems/creatures/index.js';
import { createInventorySystem } from './systems/inventory/index.js';
import { createShopSystem } from './systems/shop/index.js';
import { createUiSystem } from './systems/ui/index.js';
import { createDemoUiSystem } from './systems/demoUi/index.js';

const container = document.getElementById('app');
const events = new EventBus();

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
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

const fpsSystem = createFpsSystem();
systems.register(fpsSystem);
systems.register(createSkySystem());
systems.register(createEnvironmentSystem());
systems.register(createWorldSystem());
systems.register(createGrassSystem());
systems.register(createRainSystem());
systems.register(createPlayerSystem());
systems.register(createCreaturesSystem());
systems.register(createInventorySystem());
systems.register(createShopSystem());
systems.register(createUiSystem());
systems.register(createDemoUiSystem());

function onResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  events.emit('window:resize', { width, height });
}

window.addEventListener('resize', onResize);

let lastTime = performance.now();
let animationFrameId = null;

function animate(now) {
  animationFrameId = requestAnimationFrame(animate);

  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  fpsSystem.begin();
  systems.updateAll(dt);
  renderer.render(scene, camera);
  fpsSystem.end();
}

function dispose() {
  if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
  window.removeEventListener('resize', onResize);
  systems.disposeAll();
  renderer.dispose();
  events.clear();
}

window.addEventListener('beforeunload', dispose);

systems.initAll().then(() => {
  lastTime = performance.now();
  animate(lastTime);
});