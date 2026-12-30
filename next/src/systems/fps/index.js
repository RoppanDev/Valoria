import * as THREE from 'three';

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

function formatCompact(n) {
  const num = Number(n) || 0;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 10_000) return `${(num / 1_000).toFixed(1)}k`;
  return String(Math.round(num));
}

function formatInt(n) {
  return Math.round(Number(n) || 0).toLocaleString('en-US');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fpsColor(fps) {
  if (fps >= 50) return '#4ade80';
  if (fps >= 30) return '#facc15';
  return '#f87171';
}

function isDebugHelper(obj) {
  return (
    obj.type === 'CameraHelper' ||
    Boolean(obj.isCameraHelper) ||
    Boolean(obj.userData && obj.userData.isDebugHelper)
  );
}

function getGeometryTris(geo) {
  if (!geo) return 0;
  if (geo.index) return geo.index.count / 3;
  const pos = geo.attributes && geo.attributes.position;
  return pos ? pos.count / 3 : 0;
}

function getMaterialSummary(mat) {
  const list = Array.isArray(mat) ? mat : mat ? [mat] : [];
  let std = 0;
  let lam = 0;
  let phong = 0;
  let basic = 0;
  let shader = 0;
  let transp = 0;
  let other = 0;

  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    if (!m) continue;
    if ((m.transparent && (m.opacity === undefined || m.opacity < 1)) || m.alphaTest > 0) {
      transp++;
    }
    if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) std++;
    else if (m.isMeshLambertMaterial) lam++;
    else if (m.isMeshPhongMaterial) phong++;
    else if (m.isMeshBasicMaterial) basic++;
    else if (m.isShaderMaterial || m.isRawShaderMaterial) shader++;
    else other++;
  }
  return { std, lam, phong, basic, shader, transp, other };
}

function pickDominantMat(mc) {
  const pairs = [
    ['Std', mc.std],
    ['Lam', mc.lam],
    ['Phong', mc.phong],
    ['Basic', mc.basic],
    ['Shader', mc.shader],
    ['Other', mc.other],
  ];
  let best = '-';
  let max = 0;
  for (let i = 0; i < pairs.length; i++) {
    if (pairs[i][1] > max) {
      max = pairs[i][1];
      best = pairs[i][0];
    }
  }
  return best;
}

function inferLabel(obj, b) {
  if (obj.name && obj.name.trim()) return obj.name.trim();
  if (obj.userData && obj.userData.systemName) return String(obj.userData.systemName);

  if (obj.isInstancedMesh) {
    const g = obj.geometry?.type?.replace('Geometry', '') || 'Mesh';
    return `${g} x${formatCompact(obj.count || 0)}`;
  }
  if (obj.isMesh || obj.isPoints || obj.isLine || obj.isSprite) {
    return obj.geometry?.type?.replace('Geometry', '') || obj.type;
  }
  if (obj.isLight) return obj.type;
  if (obj.isGroup || obj.type === 'Object3D') {
    if (b.lights > 0 && b.total === 1) return `Tanah+Light (${b.lights}L)`;
    if (b.lights > 0 && b.total === 0) return `Lights (${b.lights})`;
    if (b.instanced > 0) return `Group · Inst (${formatCompact(b.instances)})`;
    if (b.total === 0) return `Group (kosong) #${obj.uuid.slice(0, 4)}`;
    return `Group (${b.total} mesh) #${obj.uuid.slice(0, 4)}`;
  }
  return obj.type || 'Object';
}

function copyTextFallback(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed; left:-9999px; top:0;';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return Promise.resolve(ok);
  } catch {
    return Promise.resolve(false);
  }
}

/**
 * Sistem FPS + Overlay Debug F3 untuk Valoria v2.
 * - Default tampil pill ringkas di kiri atas (tap di HP atau tekan F3 di PC).
 * - Menampilkan FPS, frame ms, Draw Calls, Triangles, Objects Culled (Manual vs Frustum),
 *   ringkasan material, memori GPU/JS, dan Object Detail per grup/objek top-level.
 */
export function createFpsSystem(options = {}) {
  let scene = null;
  let camera = null;
  let renderer = null;

  let expanded = Boolean(options.startExpanded);
  let showDetails = true;
  let sortMode = 'tris'; // 'tris' | 'mesh' | 'culled'

  // Statistik frame
  const maxSamples = 60;
  const deltaSamples = [];
  let frameStartTime = 0;
  let lastEndTime = 0;
  let lastWorkMs = 0;
  let lastCompactUpdate = 0;
  let lastAuditUpdate = 0;
  let lastAudit = null;
  let externalRenderStats = null;

  // Scratch objek agar bebas GC
  const projScreenMatrix = new THREE.Matrix4();
  const frustum = new THREE.Frustum();
  const tempSphere = new THREE.Sphere();
  const tempVec = new THREE.Vector3();

  // Elemen DOM
  let rootEl = null;
  let pillEl = null;
  let pillTextEl = null;
  let panelEl = null;
  let summaryEl = null;
  let matRowEl = null;
  let detailWrapEl = null;
  let detailListEl = null;
  let detailCountEl = null;
  let copyBtnEl = null;
  let detailBtnEl = null;
  let sortBtnEl = null;
  let lastReportText = '';
  let copyTimer = null;

  function blockPointer(el) {
    ['pointerdown', 'pointerup', 'mousedown', 'touchstart', 'click'].forEach((evt) => {
      el.addEventListener(evt, (e) => e.stopPropagation());
    });
  }

  function buildUI() {
    if (rootEl) return;

    rootEl = document.createElement('div');
    rootEl.id = 'valoria-f3-debug';
    rootEl.style.cssText = [
      'position:fixed',
      'top:8px',
      'left:8px',
      'z-index:9998',
      'font:600 11px/1.35 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      'font-variant-numeric:tabular-nums',
      'color:#e2e8f0',
      'pointer-events:none',
      'user-select:none',
      '-webkit-user-select:none',
      'max-width:min(330px, calc(100vw - 16px))',
    ].join(';');

    // Pill ringkas kiri atas
    pillEl = document.createElement('button');
    pillEl.type = 'button';
    pillEl.style.cssText = [
      'pointer-events:auto',
      'display:inline-flex',
      'align-items:center',
      'gap:6px',
      'padding:4px 8px',
      'border-radius:6px',
      'border:1px solid rgba(148,163,184,0.35)',
      'background:rgba(15,23,42,0.72)',
      'color:#f8fafc',
      'font:inherit',
      'cursor:pointer',
      'backdrop-filter:blur(4px)',
      '-webkit-backdrop-filter:blur(4px)',
    ].join(';');

    pillTextEl = document.createElement('span');
    pillTextEl.textContent = '-- FPS · F3';
    pillEl.appendChild(pillTextEl);
    blockPointer(pillEl);
    pillEl.addEventListener('click', () => toggle(true));

    // Panel penuh F3
    panelEl = document.createElement('div');
    panelEl.style.cssText = [
      'pointer-events:auto',
      'display:none',
      'flex-direction:column',
      'gap:6px',
      'padding:8px 9px',
      'border-radius:8px',
      'border:1px solid rgba(148,163,184,0.38)',
      'background:rgba(15,23,42,0.84)',
      'box-shadow:0 6px 20px rgba(0,0,0,0.4)',
      'max-height:calc(100vh - 20px)',
      'overflow-y:auto',
      'backdrop-filter:blur(6px)',
      '-webkit-backdrop-filter:blur(6px)',
    ].join(';');
    blockPointer(panelEl);

    const header = document.createElement('div');
    header.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:8px; border-bottom:1px solid rgba(148,163,184,0.22); padding-bottom:5px;';

    const title = document.createElement('span');
    title.style.cssText = 'font-weight:700; color:#f8fafc; letter-spacing:0.2px;';
    title.textContent = 'F3 Debug · Valoria';

    const btnWrap = document.createElement('div');
    btnWrap.style.cssText = 'display:flex; gap:4px; align-items:center;';

    const makeBtn = (label) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.style.cssText = 'padding:2px 6px; border-radius:4px; border:1px solid rgba(148,163,184,0.35); background:rgba(30,41,59,0.9); color:#e2e8f0; font:600 10px/1.2 inherit; cursor:pointer;';
      return b;
    };

    copyBtnEl = makeBtn('Salin');
    copyBtnEl.addEventListener('click', () => {
      if (!lastReportText) return;
      copyTextFallback(lastReportText).then((ok) => {
        copyBtnEl.textContent = ok ? 'Tersalin!' : 'Gagal';
        if (copyTimer) clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
          if (copyBtnEl) copyBtnEl.textContent = 'Salin';
        }, 1200);
      });
    });

    const closeBtn = makeBtn('Tutup');
    closeBtn.addEventListener('click', () => toggle(false));

    btnWrap.append(copyBtnEl, closeBtn);
    header.append(title, btnWrap);

    summaryEl = document.createElement('div');
    summaryEl.style.cssText = 'display:flex; flex-direction:column; gap:2px; font-size:10.5px;';

    matRowEl = document.createElement('div');
    matRowEl.style.cssText = 'display:flex; flex-wrap:wrap; gap:4px; padding-top:4px; border-top:1px solid rgba(148,163,184,0.18);';

    // Kontrol Object Detail
    const detailHeader = document.createElement('div');
    detailHeader.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:6px; padding-top:4px; border-top:1px solid rgba(148,163,184,0.18);';

    detailCountEl = document.createElement('span');
    detailCountEl.style.cssText = 'font-weight:700; color:#cbd5e1; font-size:10.5px;';
    detailCountEl.textContent = 'Object Detail';

    const detailControls = document.createElement('div');
    detailControls.style.cssText = 'display:flex; gap:4px;';

    sortBtnEl = makeBtn('Urut: Tris');
    sortBtnEl.addEventListener('click', () => {
      sortMode = sortMode === 'tris' ? 'mesh' : sortMode === 'mesh' ? 'culled' : 'tris';
      sortBtnEl.textContent = sortMode === 'tris' ? 'Urut: Tris' : sortMode === 'mesh' ? 'Urut: Mesh' : 'Urut: Culled';
      renderDetailList();
    });

    detailBtnEl = makeBtn('Sembunyi');
    detailBtnEl.addEventListener('click', () => {
      showDetails = !showDetails;
      detailBtnEl.textContent = showDetails ? 'Sembunyi' : 'Tampil';
      detailWrapEl.style.display = showDetails ? 'block' : 'none';
      if (showDetails) renderDetailList();
    });

    detailControls.append(sortBtnEl, detailBtnEl);
    detailHeader.append(detailCountEl, detailControls);

    detailWrapEl = document.createElement('div');
    detailWrapEl.style.cssText = 'display:block; max-height:210px; overflow-y:auto; padding-right:2px;';

    detailListEl = document.createElement('div');
    detailListEl.style.cssText = 'display:flex; flex-direction:column; gap:3px;';
    detailWrapEl.appendChild(detailListEl);

    panelEl.append(header, summaryEl, matRowEl, detailHeader, detailWrapEl);
    rootEl.append(pillEl, panelEl);
    document.body.appendChild(rootEl);

    applyExpandedState();
  }

  function applyExpandedState() {
    if (!pillEl || !panelEl) return;
    pillEl.style.display = expanded ? 'none' : 'inline-flex';
    panelEl.style.display = expanded ? 'flex' : 'none';
  }

  function toggle(force) {
    expanded = typeof force === 'boolean' ? force : !expanded;
    applyExpandedState();
    if (expanded) {
      lastAuditUpdate = 0;
      updatePanel(performance.now());
    }
  }

  function onKeyDown(e) {
    if (e.code === 'F3') {
      e.preventDefault();
      toggle();
    }
  }

  function getFpsStats() {
    if (deltaSamples.length === 0) {
      return { avgFps: 0, minFps: 0, maxFps: 0, avgDelta: 0 };
    }
    let sum = 0;
    let minD = Infinity;
    let maxD = 0;
    for (let i = 0; i < deltaSamples.length; i++) {
      const d = deltaSamples[i];
      sum += d;
      if (d < minD) minD = d;
      if (d > maxD) maxD = d;
    }
    const avgDelta = sum / deltaSamples.length;
    return {
      avgFps: avgDelta > 0 ? 1000 / avgDelta : 0,
      minFps: maxD > 0 ? 1000 / maxD : 0,
      maxFps: minD > 0 ? 1000 / minD : 0,
      avgDelta,
    };
  }

  function auditScene() {
    const empty = {
      totalObjects: 0,
      drawnObjects: 0,
      culledManual: 0,
      culledFrustum: 0,
      culledTotal: 0,
      totalTrisEst: 0,
      culledTrisEst: 0,
      totalInstances: 0,
      shadowCasters: 0,
      matTotals: { std: 0, lam: 0, phong: 0, basic: 0, shader: 0, transp: 0, other: 0 },
      buckets: [],
    };
    if (!scene || !camera) return empty;

    projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projScreenMatrix);

    const matTotals = empty.matTotals;

    function visitNode(obj, parentVisible, bucket) {
      if (isDebugHelper(obj)) return;
      const effectiveVisible = parentVisible && obj.visible;

      if (obj.isLight) {
        bucket.lights++;
        return;
      }

      const isRenderable =
        obj.isMesh ||
        obj.isInstancedMesh ||
        obj.isSkinnedMesh ||
        obj.isPoints ||
        obj.isLine ||
        obj.isSprite;

      if (isRenderable) {
        const instanceCount = obj.isInstancedMesh ? (obj.count || 0) : 1;
        const baseTris = obj.isSprite ? 2 : obj.isLine || obj.isPoints ? 0 : getGeometryTris(obj.geometry);
        const tris = Math.round(baseTris * instanceCount);

        empty.totalObjects++;
        empty.totalTrisEst += tris;
        bucket.total++;
        bucket.tris += tris;
        if (obj.isInstancedMesh) {
          bucket.instanced++;
          bucket.instances += instanceCount;
          empty.totalInstances += instanceCount;
        }
        if (obj.castShadow && effectiveVisible) {
          empty.shadowCasters++;
          bucket.shadows++;
        }

        const ms = getMaterialSummary(obj.material);
        bucket.mat.std += ms.std;
        bucket.mat.lam += ms.lam;
        bucket.mat.phong += ms.phong;
        bucket.mat.basic += ms.basic;
        bucket.mat.shader += ms.shader;
        bucket.mat.transp += ms.transp;
        bucket.mat.other += ms.other;

        if (!effectiveVisible) {
          empty.culledManual++;
          empty.culledTotal++;
          empty.culledTrisEst += tris;
          bucket.culledManual++;
          bucket.culled++;
          return;
        }

        let inFrustum = true;
        if (obj.isInstancedMesh) {
          if (obj.frustumCulled && obj.boundingSphere) {
            tempSphere.copy(obj.boundingSphere).applyMatrix4(obj.matrixWorld);
            inFrustum = frustum.intersectsSphere(tempSphere);
          }
        } else if (obj.isSprite) {
          if (obj.frustumCulled) {
            tempVec.setFromMatrixPosition(obj.matrixWorld);
            const maxScale = Math.max(Math.abs(obj.scale.x), Math.abs(obj.scale.y));
            tempSphere.set(tempVec, maxScale * 0.71);
            inFrustum = frustum.intersectsSphere(tempSphere);
          }
        } else if (obj.frustumCulled && obj.geometry) {
          if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
          if (obj.geometry.boundingSphere && obj.geometry.boundingSphere.radius >= 0) {
            tempSphere.copy(obj.geometry.boundingSphere).applyMatrix4(obj.matrixWorld);
            inFrustum = frustum.intersectsSphere(tempSphere);
          }
        }

        if (!inFrustum) {
          empty.culledFrustum++;
          empty.culledTotal++;
          empty.culledTrisEst += tris;
          bucket.culledFrustum++;
          bucket.culled++;
        } else {
          empty.drawnObjects++;
          bucket.drawn++;
          bucket.drawnTris += tris;
          matTotals.std += ms.std;
          matTotals.lam += ms.lam;
          matTotals.phong += ms.phong;
          matTotals.basic += ms.basic;
          matTotals.shader += ms.shader;
          matTotals.transp += ms.transp;
          matTotals.other += ms.other;
        }
        return;
      }

      const kids = obj.children;
      for (let i = 0; i < kids.length; i++) {
        visitNode(kids[i], effectiveVisible, bucket);
      }
    }

    const topChildren = scene.children;
    for (let i = 0; i < topChildren.length; i++) {
      const child = topChildren[i];
      if (isDebugHelper(child) || child.isLight) continue;
      const bucket = {
        label: '',
        total: 0,
        drawn: 0,
        culled: 0,
        culledManual: 0,
        culledFrustum: 0,
        tris: 0,
        drawnTris: 0,
        instanced: 0,
        instances: 0,
        lights: 0,
        shadows: 0,
        mat: { std: 0, lam: 0, phong: 0, basic: 0, shader: 0, transp: 0, other: 0 },
      };
      visitNode(child, scene.visible, bucket);
      if (bucket.total === 0 && bucket.lights === 0) continue;
      bucket.label = inferLabel(child, bucket);
      empty.buckets.push(bucket);
    }

    return empty;
  }

  function renderDetailList() {
    if (!detailListEl || !lastAudit || !showDetails) return;
    const items = lastAudit.buckets.slice();
    items.sort((a, b) => {
      if (sortMode === 'mesh') return b.total - a.total || b.tris - a.tris;
      if (sortMode === 'culled') return b.culled - a.culled || b.tris - a.tris;
      return b.drawnTris - a.drawnTris || b.tris - a.tris;
    });

    detailCountEl.textContent = `Object Detail (${items.length} grup)`;
    const shown = items.slice(0, 14);
    const html = shown
      .map((b) => {
        const status =
          b.total === 0
            ? 'LGT'
            : b.drawn === 0
            ? 'OFF'
            : b.culled > 0
            ? 'PART'
            : 'IN';
        const statusCol =
          status === 'IN' ? '#4ade80' : status === 'PART' ? '#facc15' : status === 'OFF' ? '#94a3b8' : '#60a5fa';
        const domMat = pickDominantMat(b.mat);
        const warnStd = domMat === 'Std' && b.drawn > 0;
        const matCol = warnStd ? '#fb923c' : '#94a3b8';

        return `<div style="display:flex; flex-direction:column; gap:1px; padding:3px 5px; border-radius:4px; background:rgba(30,41,59,0.55); border-left:2px solid ${statusCol};">
          <div style="display:flex; justify-content:space-between; gap:6px; align-items:center;">
            <span style="color:#f1f5f9; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(b.label)}</span>
            <span style="color:${statusCol}; font-size:9.5px; flex-shrink:0;">${status}</span>
          </div>
          <div style="display:flex; justify-content:space-between; font-size:9.5px; color:#94a3b8;">
            <span>Mesh ${b.drawn}/${b.total}${b.culled ? ` (c:${b.culled})` : ''}</span>
            <span>${formatCompact(b.drawnTris)}/${formatCompact(b.tris)} tris · <span style="color:${matCol};">${domMat}${b.mat.transp ? '+T' : ''}</span></span>
          </div>
        </div>`;
      })
      .join('');

    const more = items.length > shown.length
      ? `<div style="font-size:9.5px; color:#64748b; text-align:center; padding-top:2px;">+${items.length - shown.length} grup lainnya</div>`
      : '';
    detailListEl.innerHTML = html + more;
  }

  function updatePanel(now) {
    if (!expanded || !summaryEl) return;
    const fpsStats = getFpsStats();
    const renderInfo = externalRenderStats || (renderer ? renderer.info.render : { calls: 0, triangles: 0, lines: 0, points: 0 });
    const memInfo = renderer ? renderer.info.memory : { geometries: 0, textures: 0 };
    const programs = renderer && renderer.info.programs ? renderer.info.programs.length : 0;

    if (!lastAudit || now - lastAuditUpdate >= 350) {
      lastAuditUpdate = now;
      lastAudit = auditScene();
      if (showDetails) renderDetailList();
    }

    const a = lastAudit;
    const culledPct = a.totalObjects > 0 ? Math.round((a.culledTotal / a.totalObjects) * 100) : 0;
    const fCol = fpsColor(fpsStats.avgFps);

    const bufW = renderer?.domElement?.width || window.innerWidth;
    const bufH = renderer?.domElement?.height || window.innerHeight;
    const dpr = renderer?.getPixelRatio ? renderer.getPixelRatio() : 1;

    const camText = camera
      ? `${camera.position.x.toFixed(1)}, ${camera.position.y.toFixed(1)}, ${camera.position.z.toFixed(1)} · far:${camera.far}`
      : '-';
    const fogText = scene?.fog
      ? scene.fog.isFog
        ? `${scene.fog.near}..${scene.fog.far}m`
        : `Exp2(${scene.fog.density.toFixed(3)})`
      : 'off';

    const jsMem =
      performance && performance.memory
        ? `${(performance.memory.usedJSHeapSize / 1048576).toFixed(0)}MB`
        : null;

    const row = (k, v, valColor = '#f8fafc') =>
      `<div style="display:flex; justify-content:space-between; gap:8px;"><span style="color:#94a3b8;">${k}</span><span style="color:${valColor}; text-align:right;">${v}</span></div>`;

    summaryEl.innerHTML = [
      row('FPS (Avg | Min/Max)', `${fpsStats.avgFps.toFixed(0)} | ${fpsStats.minFps.toFixed(0)}/${fpsStats.maxFps.toFixed(0)}`, fCol),
      row('Frame Time (JS / Δ)', `${lastWorkMs.toFixed(2)}ms / ${fpsStats.avgDelta.toFixed(1)}ms`),
      row('Draw Calls', `${formatInt(renderInfo.calls)}${programs ? ` (${programs} prog)` : ''}`, renderInfo.calls > 150 ? '#fb923c' : '#f8fafc'),
      row('Triangles (Drawn)', `${formatInt(renderInfo.triangles)}${a.culledTrisEst > 0 ? ` (skip ~${formatCompact(a.culledTrisEst)})` : ''}`),
      row('Objects Culled', `${a.culledTotal}/${a.totalObjects} (${culledPct}%)`, culledPct >= 30 ? '#4ade80' : '#f8fafc'),
      row('↳ Hide/Dist | Frustum', `${a.culledManual} | ${a.culledFrustum} · In:${a.drawnObjects}`, '#cbd5e1'),
      a.totalInstances > 0 ? row('Instanced Total', `${formatInt(a.totalInstances)} inst`, '#cbd5e1') : '',
      row('Memory (Geo / Tex)', `${memInfo.geometries} / ${memInfo.textures}${jsMem ? ` · JS ${jsMem}` : ''}`, '#cbd5e1'),
      row('Render Buffer', `${bufW}×${bufH} (DPR ${dpr.toFixed(2)})`, '#cbd5e1'),
      row('Cam / Fog', `${camText}`, '#cbd5e1'),
      row('Fog Range', fogText, '#cbd5e1'),
    ].join('');

    const mt = a.matTotals;
    const chip = (label, count, color) =>
      `<span style="padding:1px 5px; border-radius:4px; background:rgba(30,41,59,0.8); color:${count > 0 ? color : '#475569'}; font-size:9.5px;">${label}:${count}</span>`;

    matRowEl.innerHTML = [
      chip('Std', mt.std, '#fb923c'),
      chip('Lam', mt.lam, '#4ade80'),
      chip('Basic', mt.basic, '#38bdf8'),
      chip('Shader', mt.shader, '#c084fc'),
      chip('Transp', mt.transp, '#facc15'),
      chip('Shadow', a.shadowCasters, '#f87171'),
    ].join('');

    lastReportText = [
      `[Valoria F3] FPS ${fpsStats.avgFps.toFixed(1)} (min ${fpsStats.minFps.toFixed(0)} / max ${fpsStats.maxFps.toFixed(0)}) | JS ${lastWorkMs.toFixed(2)}ms`,
      `Draw Calls: ${renderInfo.calls} | Tris: ${renderInfo.triangles} | SkipEst: ~${Math.round(a.culledTrisEst)}`,
      `Objects: ${a.drawnObjects} drawn / ${a.totalObjects} total | Culled: ${a.culledTotal} (${culledPct}%) [hide:${a.culledManual}, frustum:${a.culledFrustum}]`,
      `Materials (drawn): Std=${mt.std} Lam=${mt.lam} Basic=${mt.basic} Shader=${mt.shader} Transp=${mt.transp} Shadow=${a.shadowCasters}`,
      `Mem: Geo=${memInfo.geometries} Tex=${memInfo.textures}${jsMem ? ` JS=${jsMem}` : ''} | Buf: ${bufW}x${bufH} DPR=${dpr.toFixed(2)}`,
      `Cam: ${camText} | Fog: ${fogText}`,
      'Top Objects:',
      ...a.buckets
        .slice()
        .sort((x, y) => y.drawnTris - x.drawnTris)
        .slice(0, 8)
        .map((b) => `- ${b.label}: ${b.drawn}/${b.total} mesh, ${b.drawnTris} tris (${pickDominantMat(b.mat)})`),
    ].join('\n');
  }

  return {
    name: 'fps',

    init(game) {
      scene = game.scene;
      camera = game.camera;
      renderer = game.renderer;
      buildUI();
      window.addEventListener('keydown', onKeyDown);
      window.toggleF3Debug = (force) => toggle(force);
    },

    begin() {
      frameStartTime = performance.now();
    },

    setRenderStats(stats) {
      if (!stats) {
        externalRenderStats = null;
        return;
      }
      externalRenderStats = {
        calls: Number(stats.calls) || 0,
        triangles: Number(stats.triangles) || 0,
        lines: Number(stats.lines) || 0,
        points: Number(stats.points) || 0,
      };
    },

    end() {
      const now = performance.now();
      if (frameStartTime > 0) {
        lastWorkMs = now - frameStartTime;
      }
      if (lastEndTime > 0) {
        const dtMs = now - lastEndTime;
        // Abaikan jeda pindah tab agar Min FPS tidak rusak
        if (dtMs > 0 && dtMs < 500) {
          deltaSamples.push(dtMs);
          if (deltaSamples.length > maxSamples) deltaSamples.shift();
        }
      }
      lastEndTime = now;

      if (now - lastCompactUpdate >= 250) {
        lastCompactUpdate = now;
        const { avgFps } = getFpsStats();
        if (pillTextEl && !expanded) {
          pillTextEl.style.color = fpsColor(avgFps);
          pillTextEl.textContent = `${avgFps.toFixed(0)} FPS · F3`;
        }
        if (expanded) updatePanel(now);
      }
    },

    toggle,

    update() {},

    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = null;
      delete window.toggleF3Debug;
      if (rootEl && rootEl.parentNode) rootEl.parentNode.removeChild(rootEl);
      rootEl = null;
      pillEl = null;
      pillTextEl = null;
      panelEl = null;
      summaryEl = null;
      matRowEl = null;
      detailWrapEl = null;
      detailListEl = null;
      detailCountEl = null;
      copyBtnEl = null;
      detailBtnEl = null;
      sortBtnEl = null;
      deltaSamples.length = 0;
      lastAudit = null;
      externalRenderStats = null;
      scene = null;
      camera = null;
      renderer = null;
    },
  };
}