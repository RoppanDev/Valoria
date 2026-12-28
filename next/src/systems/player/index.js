import * as THREE from 'three';
import config from './config.json' with { type: 'json' };

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

/**
 * Sistem Karakter Pemain + Kontroler (PC & Mobile).
 * Logika pergerakan, stamina, block/parry, jump (coyote + buffer),
 * animasi rig articulated, dan kamera third-person dipindahkan dari
 * 010b_player_rig.js, 014b_player_movement_camera.js, dan 018b_game_input.js.
 */
export function createPlayerSystem() {
  let scene = null;
  let camera = null;
  let events = null;
  let canvas = null;

  // State fisika & posisi
  const position = new THREE.Vector3(0, 0, 0);
  let velocityY = 0;
  let isGrounded = true;
  let facingYaw = 0;

  // State kamera
  let camYaw = 0;
  let camPitch = config.camera.defaultPitch;
  let camDistance = config.camera.defaultDistance;
  let camTargetDistance = config.camera.defaultDistance;

  // State stamina & aksi
  let stamina = config.maxStamina;
  let sprintToggle = false;
  let sprintStaminaDepleted = false;
  let isSprinting = false;
  let isBlocking = false;
  let blockBlend = 0;
  let blockHoldTime = 0;
  let parryPulseTimer = 0;
  let blockImpactTimer = 0;
  let guardBreakTimer = 0;
  let swingAnimTimer = 0;
  let attackCooldownTimer = 0;
  let jumpBufferTimer = 0;
  let coyoteTimer = 0;
  let landingSquash = 0;
  let walkCycle = 0;
  let elapsedTime = 0;

  // Input state
  const keys = new Set();
  const input = {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    block: false,
  };
  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let dragMoved = 0;

  // Touch state
  let touchUi = null;
  const touchState = {
    joyId: null,
    joyStartX: 0,
    joyStartY: 0,
    joyX: 0,
    joyY: 0,
    camId: null,
    camLastX: 0,
    camLastY: 0,
  };

  // Rig references
  let rig = null;
  const disposables = [];

  function trackGeoMat(geo, mat) {
    disposables.push(geo, mat);
    return new THREE.Mesh(geo, mat);
  }

  function makeMat(color, roughness = 0.78, metalness = 0.05) {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    disposables.push(m);
    return m;
  }

  /**
   * Membangun rig articulated kompatibel dengan nama pivot 010b_player_rig.js.
   */
  function buildPlayerRig() {
    const root = new THREE.Group();
    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    const matSkin = makeMat(config.colors.skin, 0.72, 0.0);
    const matTunic = makeMat(config.colors.tunic, 0.8, 0.05);
    const matPants = makeMat(config.colors.pants, 0.85, 0.02);
    const matBoots = makeMat(config.colors.boots, 0.8, 0.05);
    const matCape = makeMat(config.colors.cape, 0.9, 0.0);
    matCape.side = THREE.DoubleSide;

    // Torso (upper body)
    const upper = new THREE.Group();
    upper.position.set(0, 0.95, 0);
    bodyPivot.add(upper);

    const torsoGeo = new THREE.BoxGeometry(0.46, 0.54, 0.26);
    const torsoMesh = new THREE.Mesh(torsoGeo, matTunic);
    torsoMesh.position.set(0, 0.27, 0);
    upper.add(torsoMesh);
    disposables.push(torsoGeo);

    // Head
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.56, 0);
    const headGeo = new THREE.BoxGeometry(0.32, 0.34, 0.32);
    const headMesh = new THREE.Mesh(headGeo, matSkin);
    headMesh.position.set(0, 0.17, 0);
    headGroup.add(headMesh);
    disposables.push(headGeo);

    // Mata sederhana menghadap +Z
    const eyeGeo = new THREE.BoxGeometry(0.05, 0.05, 0.02);
    const eyeMat = makeMat('#111827', 0.2, 0.0);
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(0.075, 0.19, 0.165);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(-0.075, 0.19, 0.165);
    headGroup.add(eyeL, eyeR);
    disposables.push(eyeGeo);
    upper.add(headGroup);

    // Jubah (cape)
    const capePivot = new THREE.Group();
    capePivot.position.set(0, 0.52, -0.14);
    const capeGeo = new THREE.PlaneGeometry(0.44, 0.72);
    const capeMesh = new THREE.Mesh(capeGeo, matCape);
    capeMesh.position.set(0, -0.36, 0);
    capePivot.add(capeMesh);
    upper.add(capePivot);
    disposables.push(capeGeo);

    // Helper build kaki
    function buildLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.13, 0.92, 0);

      const thighGeo = new THREE.BoxGeometry(0.18, 0.44, 0.18);
      const thigh = new THREE.Mesh(thighGeo, matPants);
      thigh.position.set(0, -0.22, 0);
      hip.add(thigh);
      disposables.push(thighGeo);

      const knee = new THREE.Group();
      knee.position.set(0, -0.44, 0);
      const shinGeo = new THREE.BoxGeometry(0.16, 0.36, 0.16);
      const shin = new THREE.Mesh(shinGeo, matPants);
      shin.position.set(0, -0.18, 0);
      knee.add(shin);
      disposables.push(shinGeo);

      const bootGeo = new THREE.BoxGeometry(0.17, 0.14, 0.24);
      const boot = new THREE.Mesh(bootGeo, matBoots);
      boot.position.set(0, -0.41, 0.04);
      knee.add(boot);
      disposables.push(bootGeo);

      hip.add(knee);
      bodyPivot.add(hip);
      return { hip, knee };
    }

    // Helper build lengan
    function buildArm(side) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.32, 0.48, 0);

      const uArmGeo = new THREE.BoxGeometry(0.15, 0.34, 0.15);
      const uArm = new THREE.Mesh(uArmGeo, matTunic);
      uArm.position.set(0, -0.16, 0);
      shoulder.add(uArm);
      disposables.push(uArmGeo);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.34, 0);
      const fArmGeo = new THREE.BoxGeometry(0.13, 0.32, 0.13);
      const fArm = new THREE.Mesh(fArmGeo, matSkin);
      fArm.position.set(0, -0.15, 0);
      elbow.add(fArm);
      disposables.push(fArmGeo);

      shoulder.add(elbow);
      upper.add(shoulder);
      return { shoulder, elbow };
    }

    const leftLeg = buildLeg(1);
    const rightLeg = buildLeg(-1);
    const leftArm = buildArm(1);
    const rightArm = buildArm(-1);

    // Perisai di tangan kiri
    const shieldGroup = new THREE.Group();
    shieldGroup.position.set(0.08, -0.28, 0.06);
    const shieldPlate = new THREE.Group();
    const sBody = trackGeoMat(
      new THREE.BoxGeometry(0.06, 0.56, 0.42),
      makeMat(config.colors.shieldWood, 0.85, 0.05)
    );
    const sRim = trackGeoMat(
      new THREE.BoxGeometry(0.05, 0.62, 0.48),
      makeMat(config.colors.shieldGold, 0.35, 0.65)
    );
    shieldPlate.add(sRim, sBody);
    shieldGroup.add(shieldPlate);
    leftArm.elbow.add(shieldGroup);

    // Pedang di tangan kanan
    const weaponMount = new THREE.Group();
    weaponMount.position.set(0, -0.3, 0.08);
    weaponMount.rotation.x = Math.PI * 0.42;
    const hilt = trackGeoMat(
      new THREE.BoxGeometry(0.06, 0.24, 0.06),
      makeMat(config.colors.boots, 0.8, 0.1)
    );
    const guard = trackGeoMat(
      new THREE.BoxGeometry(0.24, 0.04, 0.06),
      makeMat(config.colors.shieldGold, 0.35, 0.7)
    );
    guard.position.set(0, 0.12, 0);
    const blade = trackGeoMat(
      new THREE.BoxGeometry(0.07, 0.92, 0.025),
      makeMat(config.colors.blade, 0.25, 0.8)
    );
    blade.position.set(0, 0.6, 0);
    weaponMount.add(hilt, guard, blade);
    rightArm.elbow.add(weaponMount);

    // Contact shadow ringan (pengganti shadowMap)
    const shadowGeo = new THREE.CircleGeometry(0.55, 16);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.position.y = 0.03;
    root.add(contactShadow);
    disposables.push(shadowGeo, shadowMat);

    return {
      root,
      bodyPivot,
      upper,
      headGroup,
      capePivot,
      leftLeg: leftLeg.hip,
      rightLeg: rightLeg.hip,
      leftKnee: leftLeg.knee,
      rightKnee: rightLeg.knee,
      leftArm: leftArm.shoulder,
      rightArm: rightArm.shoulder,
      leftElbow: leftArm.elbow,
      rightElbow: rightArm.elbow,
      shieldGroup,
      shieldPlate,
      weaponMount,
      contactShadow,
    };
  }

  function triggerJump() {
    jumpBufferTimer = 0.14;
  }

  function executeJump() {
    velocityY = config.jumpVelocity;
    isGrounded = false;
    coyoteTimer = 0;
    jumpBufferTimer = 0;
  }

  function triggerAttack() {
    if (attackCooldownTimer > 0 || isBlocking || guardBreakTimer > 0) return;
    swingAnimTimer = config.swingDuration;
    attackCooldownTimer = config.attackCooldown;
    events.emit('player:attack', { position: position.clone(), facingYaw });
  }

  function syncKeyboardInput() {
    let mx = 0;
    let mz = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) mz -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) mz += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;

    if (Math.abs(touchState.joyX) > 0.05 || Math.abs(touchState.joyY) > 0.05) {
      input.moveX = touchState.joyX;
      input.moveZ = touchState.joyY;
    } else {
      input.moveX = mx;
      input.moveZ = mz;
    }
    input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  }

  // Event listeners
  function onKeyDown(e) {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) return;
    if (e.code === 'Space') {
      e.preventDefault();
      triggerJump();
    }
    if (e.code === 'KeyF') triggerAttack();
    if (e.code === 'KeyQ') input.block = true;
    keys.add(e.code);
  }

  function onKeyUp(e) {
    keys.delete(e.code);
    if (e.code === 'KeyQ') input.block = false;
  }

  function onMouseDown(e) {
    if (e.target !== canvas) return;
    if (e.button === 2) {
      input.block = true;
      return;
    }
    if (e.button !== 0) return;
    isDragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    dragMoved = 0;
  }

  function onMouseMove(e) {
    if (!isDragging) return;
    const sens = 0.0052 * config.camera.sensitivity;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    dragMoved += Math.abs(dx) + Math.abs(dy);
    camYaw -= dx * sens;
    camPitch = clamp(camPitch + dy * sens, config.camera.minPitch, config.camera.maxPitch);
  }

  function onMouseUp(e) {
    if (e.button === 2) {
      input.block = false;
      return;
    }
    if (!isDragging) return;
    isDragging = false;
    if (dragMoved < 6) triggerAttack();
  }

  function onWheel(e) {
    if (e.target !== canvas) return;
    camTargetDistance = clamp(
      camTargetDistance + e.deltaY * 0.008,
      config.camera.minDistance,
      config.camera.maxDistance
    );
  }

  function onContextMenu(e) {
    if (e.target === canvas) e.preventDefault();
  }

  /**
   * Membuat kontrol sentuh ringan otomatis untuk perangkat layar sentuh / HP.
   */
  function buildTouchControls() {
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (!isTouch) return;

    const uiLayer = document.getElementById('ui-layer') || document.body;
    touchUi = document.createElement('div');
    touchUi.style.cssText = 'position:fixed; inset:0; pointer-events:none; z-index:20;';
    touchUi.innerHTML = `
      <div id="v-joy-zone" style="position:fixed; left:18px; bottom:74px; width:104px; height:104px; border-radius:50%; background:rgba(15,23,42,0.45); border:2px solid rgba(148,163,184,0.4); pointer-events:auto; touch-action:none;">
        <div id="v-joy-knob" style="position:absolute; left:30px; top:30px; width:40px; height:40px; border-radius:50%; background:rgba(241,245,249,0.75);"></div>
      </div>
      <div style="position:fixed; right:18px; bottom:74px; display:grid; grid-template-columns:repeat(2, 54px); gap:10px; pointer-events:auto;">
        <button id="v-btn-atk" style="width:54px; height:54px; border-radius:50%; border:none; background:rgba(239,68,68,0.82); color:#fff; font-weight:700; font-size:11px; touch-action:none;">ATK</button>
        <button id="v-btn-jmp" style="width:54px; height:54px; border-radius:50%; border:none; background:rgba(59,130,246,0.82); color:#fff; font-weight:700; font-size:11px; touch-action:none;">JMP</button>
        <button id="v-btn-blk" style="width:54px; height:54px; border-radius:50%; border:none; background:rgba(234,179,8,0.82); color:#111; font-weight:700; font-size:11px; touch-action:none;">BLK</button>
        <button id="v-btn-run" style="width:54px; height:54px; border-radius:50%; border:none; background:rgba(34,197,94,0.82); color:#fff; font-weight:700; font-size:11px; touch-action:none;">RUN</button>
      </div>
    `;
    uiLayer.appendChild(touchUi);

    const joyZone = touchUi.querySelector('#v-joy-zone');
    const joyKnob = touchUi.querySelector('#v-joy-knob');

    joyZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      touchState.joyId = t.identifier;
      const rect = joyZone.getBoundingClientRect();
      touchState.joyStartX = rect.left + rect.width * 0.5;
      touchState.joyStartY = rect.top + rect.height * 0.5;
    }, { passive: false });

    joyZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier !== touchState.joyId) continue;
        const maxR = 32;
        let dx = t.clientX - touchState.joyStartX;
        let dy = t.clientY - touchState.joyStartY;
        const len = Math.hypot(dx, dy);
        if (len > maxR) { dx = (dx / len) * maxR; dy = (dy / len) * maxR; }
        joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
        touchState.joyX = dx / maxR;
        touchState.joyY = dy / maxR;
      }
    }, { passive: false });

    const endJoy = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== touchState.joyId) continue;
        touchState.joyId = null;
        touchState.joyX = 0;
        touchState.joyY = 0;
        joyKnob.style.transform = 'translate(0px, 0px)';
      }
    };
    joyZone.addEventListener('touchend', endJoy);
    joyZone.addEventListener('touchcancel', endJoy);

    touchUi.querySelector('#v-btn-atk').addEventListener('touchstart', (e) => { e.preventDefault(); triggerAttack(); }, { passive: false });
    touchUi.querySelector('#v-btn-jmp').addEventListener('touchstart', (e) => { e.preventDefault(); triggerJump(); }, { passive: false });
    const blkBtn = touchUi.querySelector('#v-btn-blk');
    blkBtn.addEventListener('touchstart', (e) => { e.preventDefault(); input.block = true; }, { passive: false });
    blkBtn.addEventListener('touchend', () => { input.block = false; });
    blkBtn.addEventListener('touchcancel', () => { input.block = false; });
    touchUi.querySelector('#v-btn-run').addEventListener('touchstart', (e) => { e.preventDefault(); sprintToggle = !sprintToggle; }, { passive: false });

    canvas.addEventListener('touchstart', (e) => {
      if (touchState.camId !== null) return;
      const t = e.changedTouches[0];
      touchState.camId = t.identifier;
      touchState.camLastX = t.clientX;
      touchState.camLastY = t.clientY;
    }, { passive: true });

    canvas.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== touchState.camId) continue;
        const dx = t.clientX - touchState.camLastX;
        const dy = t.clientY - touchState.camLastY;
        touchState.camLastX = t.clientX;
        touchState.camLastY = t.clientY;
        camYaw -= dx * 0.0068 * config.camera.sensitivity;
        camPitch = clamp(camPitch + dy * 0.0055 * config.camera.sensitivity, config.camera.minPitch, config.camera.maxPitch);
      }
    }, { passive: true });

    const endCam = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === touchState.camId) touchState.camId = null;
      }
    };
    canvas.addEventListener('touchend', endCam);
    canvas.addEventListener('touchcancel', endCam);
  }

  function animateRig(dt, moving) {
    const r = rig;
    const runFreq = isSprinting ? 14.5 : 10.2;
    const swingAmp = isSprinting ? 0.78 : 0.56;

    if (moving && isGrounded) {
      walkCycle += dt * runFreq;
      const s = Math.sin(walkCycle);
      const c = Math.cos(walkCycle);
      r.leftLeg.rotation.x = s * swingAmp;
      r.rightLeg.rotation.x = -s * swingAmp;
      r.leftKnee.rotation.x = Math.max(0, -c) * 0.68;
      r.rightKnee.rotation.x = Math.max(0, c) * 0.68;
      r.leftArm.rotation.x = -s * (swingAmp * 0.72);
      r.leftElbow.rotation.x = -0.25 - Math.max(0, s) * 0.25;
      r.bodyPivot.position.y = Math.abs(c) * (isSprinting ? 0.08 : 0.05);
      r.bodyPivot.rotation.x = isSprinting ? 0.16 : 0.06;
      r.capePivot.rotation.x = 0.28 + Math.abs(s) * 0.18 + (isSprinting ? 0.25 : 0);
    } else {
      r.leftLeg.rotation.x *= 0.82;
      r.rightLeg.rotation.x *= 0.82;
      r.leftKnee.rotation.x *= 0.8;
      r.rightKnee.rotation.x *= 0.8;
      r.leftArm.rotation.x *= 0.82;
      r.leftElbow.rotation.x += (-0.18 - r.leftElbow.rotation.x) * 0.18;
      r.bodyPivot.position.y = 0;
      r.bodyPivot.rotation.x *= 0.84;
      r.capePivot.rotation.x = 0.09 + Math.sin(elapsedTime * 2.1) * 0.04;
    }

    if (landingSquash > 0.01) {
      const sq = landingSquash * 0.14;
      r.bodyPivot.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6);
    } else {
      r.bodyPivot.scale.set(1, 1, 1);
    }

    // Lengan kiri & perisai (block stance)
    const bb = blockBlend;
    if (bb > 0.01) {
      r.leftArm.rotation.x = r.leftArm.rotation.x * (1 - bb) + (-0.65) * bb;
      r.leftArm.rotation.z = -0.28 * bb;
      r.leftElbow.rotation.x = r.leftElbow.rotation.x * (1 - bb) + (-1.45) * bb;
      r.shieldGroup.rotation.y = 0.85 * bb;
    } else {
      r.leftArm.rotation.z *= 0.8;
      r.shieldGroup.rotation.y *= 0.82;
    }

    // Ayunan serangan tangan kanan
    if (swingAnimTimer > 0) {
      const p = 1 - swingAnimTimer / config.swingDuration;
      let ax, az, el;
      const L = (a, b, t) => a + (b - a) * t;
      if (p < 0.3) {
        const t = 1 - (1 - p / 0.3) ** 2;
        ax = L(0.08, -2.2, t);
        az = L(0, -0.4, t);
        el = L(-0.22, -1.2, t);
      } else if (p < 0.55) {
        const t = ((p - 0.3) / 0.25) ** 2;
        ax = L(-2.2, 0.55, t);
        az = L(-0.4, 0.45, t);
        el = L(-1.2, -0.2, t);
      } else {
        const t = 1 - (1 - (p - 0.55) / 0.45) ** 2;
        ax = L(0.55, 0.08, t);
        az = L(0.45, 0, t);
        el = L(-0.2, -0.22, t);
      }
      r.rightArm.rotation.x = ax;
      r.rightArm.rotation.z = az;
      r.rightElbow.rotation.x = el;
    } else {
      r.rightArm.rotation.x = moving ? Math.sin(walkCycle) * (swingAmp * 0.65) : 0.08 + Math.sin(elapsedTime * 2) * 0.04;
      r.rightArm.rotation.z *= 0.8;
      r.rightElbow.rotation.x = -0.22;
    }

    // Update contact shadow mengikuti ketinggian lompat
    const airH = Math.max(0, position.y);
    r.contactShadow.position.y = -airH + 0.03;
    r.contactShadow.scale.setScalar(clamp(1.0 - airH * 0.14, 0.35, 1.0));
  }

  function updateCamera(dt) {
    camDistance += (camTargetDistance - camDistance) * clamp(dt * 9, 0, 1);
    const cp = Math.cos(camPitch);
    const sp = Math.sin(camPitch);
    const desiredX = position.x + Math.sin(camYaw) * cp * camDistance;
    const desiredZ = position.z + Math.cos(camYaw) * cp * camDistance;
    const desiredY = Math.max(1.2, position.y + 1.55 + sp * camDistance);

    camera.position.set(desiredX, desiredY, desiredZ);
    camera.lookAt(position.x, position.y + 1.35, position.z);
  }

  return {
    name: 'player',

    init(game) {
      scene = game.scene;
      camera = game.camera;
      events = game.events;
      canvas = game.renderer.domElement;

      rig = buildPlayerRig();
      scene.add(rig.root);

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
      canvas.addEventListener('mousedown', onMouseDown);
      canvas.addEventListener('wheel', onWheel, { passive: true });
      canvas.addEventListener('contextmenu', onContextMenu);

      buildTouchControls();
      updateCamera(0.016);
    },

    update(dt) {
      elapsedTime += dt;
      syncKeyboardInput();

      attackCooldownTimer = Math.max(0, attackCooldownTimer - dt);
      swingAnimTimer = Math.max(0, swingAnimTimer - dt);
      landingSquash = Math.max(0, landingSquash - dt * 5.2);
      guardBreakTimer = Math.max(0, guardBreakTimer - dt);
      parryPulseTimer = Math.max(0, parryPulseTimer - dt);
      blockImpactTimer = Math.max(0, blockImpactTimer - dt);

      const canBlock = guardBreakTimer <= 0 && swingAnimTimer <= 0 && stamina >= 4;
      if (input.block && canBlock) {
        if (!isBlocking) blockHoldTime = 0;
        isBlocking = true;
        blockHoldTime += dt;
        if (sprintToggle) sprintToggle = false;
      } else {
        isBlocking = false;
        blockHoldTime = 0;
      }
      blockBlend += ((isBlocking ? 1 : 0) - blockBlend) * clamp(dt * 16, 0, 1);

      let moveX = input.moveX;
      let moveZ = input.moveZ;
      const inputMag = Math.hypot(moveX, moveZ);
      if (inputMag > 1) {
        moveX /= inputMag;
        moveZ /= inputMag;
      }
      const moving = inputMag > 0.04;

      if (stamina <= 0.5) {
        sprintStaminaDepleted = true;
        if (sprintToggle) sprintToggle = false;
      } else if (stamina >= 20) {
        sprintStaminaDepleted = false;
      }

      const wantsSprint = Boolean(input.sprint || sprintToggle) && !isBlocking && guardBreakTimer <= 0;
      isSprinting = moving && wantsSprint && !sprintStaminaDepleted && stamina > 0.5;
      if (isSprinting) {
        stamina = Math.max(0, stamina - config.sprintStaminaPerSec * dt);
      } else if (guardBreakTimer <= 0) {
        const regen = isBlocking
          ? config.staminaRegenPerSec * config.blockStaminaRegenMult
          : config.staminaRegenPerSec;
        stamina = Math.min(config.maxStamina, stamina + regen * dt);
      }

      let speed = config.moveSpeed * (isSprinting ? config.sprintMultiplier : 1);
      if (isBlocking) speed *= config.blockMoveMultiplier;

      const fwdX = -Math.sin(camYaw);
      const fwdZ = -Math.cos(camYaw);
      const rightX = Math.cos(camYaw);
      const rightZ = -Math.sin(camYaw);
      const worldDX = fwdX * (-moveZ) + rightX * moveX;
      const worldDZ = fwdZ * (-moveZ) + rightZ * moveX;

      if (moving) {
        position.x = clamp(position.x + worldDX * speed * dt, -config.playBoundary, config.playBoundary);
        position.z = clamp(position.z + worldDZ * speed * dt, -config.playBoundary, config.playBoundary);
        const targetYaw = Math.atan2(worldDX, worldDZ);
        let diff = targetYaw - facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        facingYaw += diff * clamp(dt * 12.5, 0, 1);
      }

      if (jumpBufferTimer > 0) jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);
      if (isGrounded) coyoteTimer = config.coyoteTime;
      else coyoteTimer = Math.max(0, coyoteTimer - dt);
      if (jumpBufferTimer > 0 && (isGrounded || coyoteTimer > 0)) executeJump();

      if (!isGrounded || position.y > 0.01) {
        velocityY -= config.gravity * dt;
        position.y += velocityY * dt;
        if (position.y <= 0) {
          position.y = 0;
          if (velocityY < -4.2) landingSquash = 1.0;
          velocityY = 0;
          isGrounded = true;
        }
      } else {
        position.y = 0;
        velocityY = 0;
        isGrounded = true;
      }

      animateRig(dt, moving);
      rig.root.position.copy(position);
      rig.root.rotation.y = facingYaw;
      updateCamera(dt);
    },

    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      if (canvas) {
        canvas.removeEventListener('mousedown', onMouseDown);
        canvas.removeEventListener('wheel', onWheel);
        canvas.removeEventListener('contextmenu', onContextMenu);
      }
      if (touchUi && touchUi.parentNode) {
        touchUi.parentNode.removeChild(touchUi);
      }
      if (rig && scene) {
        scene.remove(rig.root);
      }
      for (let i = 0; i < disposables.length; i++) {
        disposables[i].dispose();
      }
      disposables.length = 0;
      rig = null;
      scene = null;
      camera = null;
      events = null;
      canvas = null;
    },
  };
}