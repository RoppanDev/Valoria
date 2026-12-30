// Jalur Path: next/src/systems/weapons/excalibur/excaliburWeapon.js
// Status: UPDATE FILE (Opsi A: Merged Sword + Instanced Motes + 1 Texture Atlas + Global InstancedMesh VFX Pools)

/**
 * Modul senjata Excalibur (Opsi A - Draw Call Optimized).
 * - Model pedang digabung per material (19 mesh -> 6 mesh, shadow caster 19 -> 4).
 * - Motes di sekitar bilah memakai 1 InstancedMesh global.
 * - Partikel 2D (flame, smoke, spark, crossFlare, shockRing) dikemas ke 1 Texture Atlas 1024x1024.
 * - Seluruh VFX (slash, flame, smoke, spark, ring, flare, rock, spike, crack) memakai
 *   pool InstancedMesh global agar draw call tetap flat saat kombo bertumpuk.
 * Kompatibel penuh dengan excaliburBridge.js, Three.js r128, dan Three.js 0.187.0.
 */

import * as THREE from 'three';

/**
 * Membangun model, tekstur prosedural, Texture Atlas, pool InstancedMesh VFX global,
 * serta Web Audio foley Excalibur pada node model.userData.parts.weaponMesh.
 *
 * @param {Object} ctx Konteks integrasi resmi dari createExcaliburGameBridge.
 * @param {THREE.Object3D} model Objek akar (root) karakter pemain.
 */
export async function initExcaliburWeapon(ctx, model) {
    if (!ctx || typeof ctx.hideOriginal !== 'function') {
        return;
    }

    ctx.hideOriginal();
    const P = (model && model.userData && model.userData.parts) ? model.userData.parts : null;
    if (!P || !P.weaponMesh) {
        return;
    }

    const isMobile = Boolean(ctx.isMobile);
    const useReverb = !isMobile;
    const yieldToBrowser = () => new Promise((resolve) => requestAnimationFrame(resolve));

    // Kapasitas pool global VFX (disesuaikan agar aman saat spam kombo beruntun).
    const MAX_EFFECTS = isMobile ? 3 : 6;
    const ADD_QUAD_CAP = isMobile ? 48 : 192;
    const NORMAL_QUAD_CAP = isMobile ? 0 : 128;
    const SPARK_CAP = isMobile ? 48 : 256;
    const ROCK_PER_FINISHER = isMobile ? 14 : 44;
    const ROCK_CAP = isMobile ? 48 : 180;
    const SPIKE_PER_FINISHER = isMobile ? 6 : 14;
    const SPIKE_CAP = isMobile ? 24 : 64;
    const CRACK_CAP = isMobile ? 4 : 8;

    if (model && model.userData && typeof model.userData._excaliburFXDispose === 'function') {
        try {
            model.userData._excaliburFXDispose();
        } catch (err) {}
        model.userData._excaliburFXDispose = null;
    }

    const oldLocalFX = (typeof P.weaponMesh.getObjectByName === 'function')
        ? P.weaponMesh.getObjectByName('excaliburLocalFX')
        : null;
    if (oldLocalFX) {
        P.weaponMesh.remove(oldLocalFX);
    }

    let activeTheme = 'diamond_blue';
    const THEMES = {
        diamond_blue: {
            bladeAura: '#66f2ff',
            moteA: '#ffffff',
            moteB: '#2cb8ff',
            trailGlow: '#7ff8ff',
            trailDark: '#020b24',
            colDark: '#042a88',
            colMid: '#1298ff',
            colHot: '#7cf6ff',
            colEdge: '#f8ffff',
            smokeColor: '#1b3556',
            sparkA: '#ffffff',
            sparkB: '#38d2ff',
            rockBase: '#1b2638',
            rockEmissive: '#2ce0ff',
            spikeBase: '#1f88f2',
            spikeEmissive: '#80f6ff',
            ringColor: '#66efff',
            ring2Color: '#ffffff',
            flashColor: '#eaffff',
            lightMain: '#36cfff',
            lightAlt: '#b8fcff'
        },
        fire_cinder: {
            bladeAura: '#ff7a1f',
            moteA: '#ffe184',
            moteB: '#ff4812',
            trailGlow: '#ff962e',
            trailDark: '#1c0602',
            colDark: '#690900',
            colMid: '#e83d00',
            colHot: '#ffaa1d',
            colEdge: '#fff5bf',
            smokeColor: '#1f1614',
            sparkA: '#fff4bd',
            sparkB: '#ff6a14',
            rockBase: '#332522',
            rockEmissive: '#ff4508',
            spikeBase: '#c93800',
            spikeEmissive: '#ff9e2c',
            ringColor: '#ff9c38',
            ring2Color: '#fff0be',
            flashColor: '#fff8d4',
            lightMain: '#ff6b1a',
            lightAlt: '#ffb84d'
        },
        void_violet: {
            bladeAura: '#cc4dff',
            moteA: '#f278ff',
            moteB: '#7a2bff',
            trailGlow: '#e87aff',
            trailDark: '#130426',
            colDark: '#2f0078',
            colMid: '#961fff',
            colHot: '#eb6bff',
            colEdge: '#fff0ff',
            smokeColor: '#1a0c26',
            sparkA: '#ffffff',
            sparkB: '#d94cff',
            rockBase: '#241a30',
            rockEmissive: '#b833ff',
            spikeBase: '#721cd9',
            spikeEmissive: '#f28cff',
            ringColor: '#df78ff',
            ring2Color: '#ffffff',
            flashColor: '#fff0ff',
            lightMain: '#c044ff',
            lightAlt: '#ff7ef2'
        }
    };

    const sharedTextures = [];
    const sharedGeometries = [];
    const sharedMaterials = [];
    const instancedMeshes = [];

    function trackTex(t) { if (t) sharedTextures.push(t); return t; }
    function trackGeo(g) { if (g) sharedGeometries.push(g); return g; }
    function trackMat(m) { if (m) sharedMaterials.push(m); return m; }
    function trackInst(im) { if (im) instancedMeshes.push(im); return im; }

    function setDynamicUsage(attr) {
        if (attr && THREE.DynamicDrawUsage !== undefined && typeof attr.setUsage === 'function') {
            attr.setUsage(THREE.DynamicDrawUsage);
        }
    }

    function makeCanvas(w, h) {
        if (typeof document === 'undefined' || !document.createElement) return null;
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return c;
    }

    function setColorSpaceSRGB(tex) {
        if (THREE.SRGBColorSpace !== undefined) {
            tex.colorSpace = THREE.SRGBColorSpace;
        } else if (THREE.sRGBEncoding !== undefined) {
            tex.encoding = THREE.sRGBEncoding;
        }
    }

    function canvasToTex(canvas, isColor, wrapMode, noMipmaps) {
        if (!canvas) return null;
        const tex = new THREE.CanvasTexture(canvas);
        if (isColor) setColorSpaceSRGB(tex);
        if (wrapMode === 'repeat') {
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
        } else if (wrapMode === 'repeatX') {
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
        } else {
            tex.wrapS = THREE.ClampToEdgeWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
        }
        if (noMipmaps) {
            tex.generateMipmaps = false;
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
        }
        tex.needsUpdate = true;
        return trackTex(tex);
    }

    // Helper merge geometri statis agar 19 part pedang dan 4 layer slash arc bisa disatukan.
    function mergeTransformedGeos(entries) {
        let totalVerts = 0;
        const parts = [];
        const m4 = new THREE.Matrix4();
        const eu = new THREE.Euler();
        const q = new THREE.Quaternion();
        const p = new THREE.Vector3();
        const s = new THREE.Vector3();
        const nm = new THREE.Matrix3();
        const tv = new THREE.Vector3();

        for (let i = 0; i < entries.length; i++) {
            const e = entries[i];
            const src = e.geo;
            const nonIdx = src.index ? src.toNonIndexed() : src.clone();
            const posAttr = nonIdx.getAttribute('position');
            if (!posAttr) {
                try { nonIdx.dispose(); } catch (err) {}
                continue;
            }
            const count = posAttr.count;
            p.set(e.x || 0, e.y || 0, e.z || 0);
            eu.set(e.rx || 0, e.ry || 0, e.rz || 0);
            q.setFromEuler(eu);
            s.set(
                (typeof e.sx === 'number') ? e.sx : 1,
                (typeof e.sy === 'number') ? e.sy : 1,
                (typeof e.sz === 'number') ? e.sz : 1
            );
            m4.compose(p, q, s);
            nonIdx.applyMatrix4(m4);

            if (e.forceFlat) {
                nonIdx.computeVertexNormals();
            } else if (!nonIdx.getAttribute('normal')) {
                nonIdx.computeVertexNormals();
            }

            const nAttr = nonIdx.getAttribute('normal');
            const uvAttr = nonIdx.getAttribute('uv');
            const outN = new Float32Array(count * 3);
            if (nAttr && !e.forceFlat) {
                nm.getNormalMatrix(m4);
                for (let k = 0; k < count; k++) {
                    tv.set(nAttr.getX(k), nAttr.getY(k), nAttr.getZ(k));
                    // Normal sudah ikut transform applyMatrix4; normalisasi ulang agar aman terhadap skala.
                    if (tv.lengthSq() > 1e-8) tv.normalize();
                    outN[k * 3] = tv.x;
                    outN[k * 3 + 1] = tv.y;
                    outN[k * 3 + 2] = tv.z;
                }
            } else if (nAttr) {
                for (let k = 0; k < count; k++) {
                    outN[k * 3] = nAttr.getX(k);
                    outN[k * 3 + 1] = nAttr.getY(k);
                    outN[k * 3 + 2] = nAttr.getZ(k);
                }
            }

            const outUV = new Float32Array(count * 2);
            if (uvAttr) {
                for (let k = 0; k < count; k++) {
                    outUV[k * 2] = uvAttr.getX(k);
                    outUV[k * 2 + 1] = uvAttr.getY(k);
                }
            }

            const outPos = new Float32Array(posAttr.array.length);
            outPos.set(posAttr.array);

            parts.push({
                count: count,
                pos: outPos,
                norm: outN,
                uv: outUV,
                layer: (typeof e.layer === 'number') ? e.layer : 0
            });
            totalVerts += count;
            try { nonIdx.dispose(); } catch (err) {}
        }

        const posArr = new Float32Array(totalVerts * 3);
        const normArr = new Float32Array(totalVerts * 3);
        const uvArr = new Float32Array(totalVerts * 2);
        const layerArr = new Float32Array(totalVerts);

        let vOff = 0;
        for (let i = 0; i < parts.length; i++) {
            const pt = parts[i];
            posArr.set(pt.pos, vOff * 3);
            normArr.set(pt.norm, vOff * 3);
            uvArr.set(pt.uv, vOff * 2);
            layerArr.fill(pt.layer, vOff, vOff + pt.count);
            vOff += pt.count;
        }

        const merged = new THREE.BufferGeometry();
        merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
        merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
        merged.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
        merged.setAttribute('aLayer', new THREE.BufferAttribute(layerArr, 1));
        return trackGeo(merged);
    }

    // ============================================================================
    // 1. GENERATOR TEKSTUR PBR SENJATA (Filigree, Berlian, Kulit, Damascus, Rune)
    // ============================================================================
    function createGoldTextures() {
        const size = 256;
        const c = makeCanvas(size, size);
        const b = makeCanvas(size, size);
        const r = makeCanvas(size, size);
        if (!c || !b || !r) return { map: null, bump: null, rough: null };
        const g = c.getContext('2d');
        const gb = b.getContext('2d');
        const gr = r.getContext('2d');

        const grad = g.createLinearGradient(0, 0, size, size);
        grad.addColorStop(0.00, '#fff0ad');
        grad.addColorStop(0.28, '#ecc458');
        grad.addColorStop(0.56, '#c89228');
        grad.addColorStop(0.80, '#e8bc4c');
        grad.addColorStop(1.00, '#f9df86');
        g.fillStyle = grad;
        g.fillRect(0, 0, size, size);

        gb.fillStyle = '#808080';
        gb.fillRect(0, 0, size, size);
        gr.fillStyle = '#444444';
        gr.fillRect(0, 0, size, size);

        for (let i = 0; i < 160; i++) {
            const y = (i * 19) % size;
            g.fillStyle = (i % 2 === 0) ? 'rgba(255,248,210,0.12)' : 'rgba(110,70,10,0.12)';
            g.fillRect(0, y, size, 1.5);
            gb.fillStyle = (i % 2 === 0) ? 'rgba(165,165,165,0.22)' : 'rgba(100,100,100,0.22)';
            gb.fillRect(0, y, size, 1);
        }

        g.strokeStyle = 'rgba(255,250,224,0.68)';
        g.lineWidth = 6;
        g.strokeRect(12, 12, size - 24, size - 24);
        g.strokeStyle = 'rgba(92,58,8,0.48)';
        g.lineWidth = 3;
        g.strokeRect(22, 22, size - 44, size - 44);

        gb.strokeStyle = '#e0e0e0';
        gb.lineWidth = 5;
        gb.strokeRect(12, 12, size - 24, size - 24);
        gb.strokeStyle = '#383838';
        gb.lineWidth = 3;
        gb.strokeRect(22, 22, size - 44, size - 44);

        gr.strokeStyle = '#262626';
        gr.lineWidth = 6;
        gr.strokeRect(12, 12, size - 24, size - 24);
        gr.strokeStyle = '#787878';
        gr.lineWidth = 3;
        gr.strokeRect(22, 22, size - 44, size - 44);

        const drawMotif = function (ctx2d, col, lw) {
            ctx2d.strokeStyle = col;
            ctx2d.lineWidth = lw;
            ctx2d.beginPath();
            ctx2d.moveTo(128, 34); ctx2d.lineTo(222, 128); ctx2d.lineTo(128, 222); ctx2d.lineTo(34, 128);
            ctx2d.closePath();
            ctx2d.stroke();
            ctx2d.beginPath();
            ctx2d.moveTo(128, 66); ctx2d.lineTo(190, 128); ctx2d.lineTo(128, 190); ctx2d.lineTo(66, 128);
            ctx2d.closePath();
            ctx2d.stroke();
        };
        drawMotif(g, 'rgba(102,64,8,0.42)', 3.5);
        drawMotif(gb, '#323232', 4);
        drawMotif(gr, '#8a8a8a', 4);

        return {
            map: canvasToTex(c, true, 'clamp', false),
            bump: canvasToTex(b, false, 'clamp', false),
            rough: canvasToTex(r, false, 'clamp', false)
        };
    }

    function createDarkGoldTexture() {
        const size = 256;
        const c = makeCanvas(size, size);
        if (!c) return null;
        const g = c.getContext('2d');
        const grad = g.createLinearGradient(0, 0, size, size);
        grad.addColorStop(0.0, '#d8aa3e');
        grad.addColorStop(0.5, '#a8781e');
        grad.addColorStop(1.0, '#6e4c0e');
        g.fillStyle = grad;
        g.fillRect(0, 0, size, size);
        for (let i = 0; i < 96; i++) {
            const x = (i * 23) % size;
            g.fillStyle = (i % 2 === 0) ? 'rgba(255,232,145,0.14)' : 'rgba(48,28,4,0.20)';
            g.fillRect(x, 0, 2, size);
        }
        return canvasToTex(c, true, 'clamp', false);
    }

    function createGemTexture() {
        const size = 256;
        const c = makeCanvas(size, size);
        if (!c) return null;
        const g = c.getContext('2d');
        const grad = g.createRadialGradient(120, 108, 10, 128, 128, 142);
        grad.addColorStop(0.00, '#ffffff');
        grad.addColorStop(0.22, '#bdfeff');
        grad.addColorStop(0.52, '#2cd8ff');
        grad.addColorStop(0.82, '#0868b8');
        grad.addColorStop(1.00, '#04265c');
        g.fillStyle = grad;
        g.fillRect(0, 0, size, size);

        const rings = [52, 92, 124];
        g.strokeStyle = 'rgba(255,255,255,0.72)';
        for (let r = 0; r < rings.length; r++) {
            const rad = rings[r];
            g.lineWidth = r === 0 ? 3.2 : 2.0;
            g.beginPath();
            for (let k = 0; k < 8; k++) {
                const a = (k / 8) * Math.PI * 2 + (r === 1 ? Math.PI / 8 : 0);
                const x = 128 + Math.cos(a) * rad;
                const y = 128 + Math.sin(a) * rad;
                if (k === 0) g.moveTo(x, y); else g.lineTo(x, y);
            }
            g.closePath();
            g.stroke();
        }
        g.lineWidth = 2.0;
        for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2;
            g.beginPath();
            g.moveTo(128 + Math.cos(a) * 52, 128 + Math.sin(a) * 52);
            g.lineTo(128 + Math.cos(a) * 124, 128 + Math.sin(a) * 124);
            g.stroke();
        }
        g.fillStyle = 'rgba(255,255,255,0.78)';
        g.beginPath();
        g.moveTo(128, 76); g.lineTo(136, 118); g.lineTo(176, 128); g.lineTo(136, 138);
        g.lineTo(128, 180); g.lineTo(120, 138); g.lineTo(80, 128); g.lineTo(120, 118);
        g.closePath();
        g.fill();
        return canvasToTex(c, true, 'clamp', false);
    }

    function createGripTexture() {
        const size = 256;
        const c = makeCanvas(size, size);
        const b = makeCanvas(size, size);
        const r = makeCanvas(size, size);
        if (!c || !b || !r) return { map: null, bump: null, rough: null };
        const g = c.getContext('2d');
        const gb = b.getContext('2d');
        const gr = r.getContext('2d');

        g.fillStyle = '#0f2860';
        g.fillRect(0, 0, size, size);
        gb.fillStyle = '#787878';
        gb.fillRect(0, 0, size, size);
        gr.fillStyle = '#c8c8c8';
        gr.fillRect(0, 0, size, size);

        for (let i = -size; i < size * 2; i += 48) {
            g.strokeStyle = '#071436';
            g.lineWidth = 12;
            g.beginPath(); g.moveTo(i, 0); g.lineTo(i + size, size); g.stroke();
            g.beginPath(); g.moveTo(i + size, 0); g.lineTo(i, size); g.stroke();

            g.strokeStyle = '#2452b5';
            g.lineWidth = 5;
            g.beginPath(); g.moveTo(i + 4, 0); g.lineTo(i + size + 4, size); g.stroke();

            g.strokeStyle = '#f0cc66';
            g.lineWidth = 2.6;
            g.beginPath(); g.moveTo(i - 2, 0); g.lineTo(i + size - 2, size); g.stroke();

            gb.strokeStyle = '#202020';
            gb.lineWidth = 10;
            gb.beginPath(); gb.moveTo(i, 0); gb.lineTo(i + size, size); gb.stroke();
            gb.beginPath(); gb.moveTo(i + size, 0); gb.lineTo(i, size); gb.stroke();

            gb.strokeStyle = '#e5e5e5';
            gb.lineWidth = 3;
            gb.beginPath(); gb.moveTo(i - 2, 0); gb.lineTo(i + size - 2, size); gb.stroke();

            gr.strokeStyle = '#383838';
            gr.lineWidth = 3.5;
            gr.beginPath(); gr.moveTo(i - 2, 0); gr.lineTo(i + size - 2, size); gr.stroke();
        }
        const mTex = canvasToTex(c, true, 'repeat', false);
        const bTex = canvasToTex(b, false, 'repeat', false);
        const rTex = canvasToTex(r, false, 'repeat', false);
        if (mTex) mTex.repeat.set(1, 2);
        if (bTex) bTex.repeat.set(1, 2);
        if (rTex) rTex.repeat.set(1, 2);
        return { map: mTex, bump: bTex, rough: rTex };
    }

    function createBladeTextures() {
        const W = 512, H = 1024;
        const c = makeCanvas(W, H);
        const e = makeCanvas(W, H);
        const r = makeCanvas(W, H);
        const b = makeCanvas(W, H);
        if (!c || !e || !r || !b) return { map: null, emissive: null, rough: null, bump: null };
        const g = c.getContext('2d');
        const ge = e.getContext('2d');
        const gr = r.getContext('2d');
        const gb = b.getContext('2d');

        const grad = g.createLinearGradient(0, 0, W, 0);
        grad.addColorStop(0.00, '#ffffff');
        grad.addColorStop(0.09, '#d8f6ff');
        grad.addColorStop(0.24, '#92c4e6');
        grad.addColorStop(0.42, '#6c9ec4');
        grad.addColorStop(0.50, '#e8fbff');
        grad.addColorStop(0.58, '#6c9ec4');
        grad.addColorStop(0.76, '#92c4e6');
        grad.addColorStop(0.91, '#d8f6ff');
        grad.addColorStop(1.00, '#ffffff');
        g.fillStyle = grad;
        g.fillRect(0, 0, W, H);

        const rGrad = gr.createLinearGradient(0, 0, W, 0);
        rGrad.addColorStop(0.00, '#141414');
        rGrad.addColorStop(0.18, '#383838');
        rGrad.addColorStop(0.35, '#585858');
        rGrad.addColorStop(0.50, '#202020');
        rGrad.addColorStop(0.65, '#585858');
        rGrad.addColorStop(0.82, '#383838');
        rGrad.addColorStop(1.00, '#141414');
        gr.fillStyle = rGrad;
        gr.fillRect(0, 0, W, H);

        gb.fillStyle = '#808080';
        gb.fillRect(0, 0, W, H);

        g.strokeStyle = 'rgba(255,255,255,0.22)';
        g.lineWidth = 2.4;
        gb.strokeStyle = 'rgba(175,175,175,0.32)';
        gb.lineWidth = 2.0;
        for (let y = -60; y < H + 60; y += 22) {
            const amp = 18 + Math.sin(y * 0.025) * 10;
            g.beginPath();
            g.moveTo(0, y);
            g.bezierCurveTo(W * 0.25, y + amp, W * 0.75, y - amp, W, y);
            g.stroke();
            gb.beginPath();
            gb.moveTo(0, y);
            gb.bezierCurveTo(W * 0.25, y + amp, W * 0.75, y - amp, W, y);
            gb.stroke();
        }

        g.strokeStyle = 'rgba(232,190,72,0.88)';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(192, 220); g.lineTo(192, 955);
        g.moveTo(320, 220); g.lineTo(320, 955);
        g.stroke();

        gb.strokeStyle = '#383838';
        gb.lineWidth = 6;
        gb.beginPath();
        gb.moveTo(192, 220); gb.lineTo(192, 955);
        gb.moveTo(320, 220); gb.lineTo(320, 955);
        gb.stroke();

        ge.fillStyle = '#000000';
        ge.fillRect(0, 0, W, H);
        const eEdgeL = ge.createLinearGradient(0, 0, 52, 0);
        eEdgeL.addColorStop(0.0, '#88f8ff');
        eEdgeL.addColorStop(0.45, '#1896ff');
        eEdgeL.addColorStop(1.0, '#000000');
        ge.fillStyle = eEdgeL;
        ge.fillRect(0, 0, 52, H);

        const eEdgeR = ge.createLinearGradient(W, 0, W - 52, 0);
        eEdgeR.addColorStop(0.0, '#88f8ff');
        eEdgeR.addColorStop(0.45, '#1896ff');
        eEdgeR.addColorStop(1.0, '#000000');
        ge.fillStyle = eEdgeR;
        ge.fillRect(W - 52, 0, 52, H);

        for (let i = 0; i < 8; i++) {
            const cy = 248 + i * 84;
            const drawArr = [
                { ctx2: g, col: 'rgba(130,248,255,0.92)', lw: 5 },
                { ctx2: ge, col: '#92f8ff', lw: 6 },
                { ctx2: gb, col: '#222222', lw: 7 },
                { ctx2: gr, col: '#181818', lw: 5 }
            ];
            for (let d = 0; d < drawArr.length; d++) {
                const dg = drawArr[d].ctx2;
                dg.strokeStyle = drawArr[d].col;
                dg.lineWidth = drawArr[d].lw;
                dg.beginPath();
                dg.moveTo(256, cy - 26);
                dg.lineTo(280, cy);
                dg.lineTo(256, cy + 26);
                dg.lineTo(232, cy);
                dg.closePath();
                dg.stroke();
                dg.beginPath();
                dg.moveTo(220, cy - 28);
                dg.lineTo(256, cy - 46);
                dg.lineTo(292, cy - 28);
                dg.stroke();
            }
        }

        const eTip = ge.createLinearGradient(0, 0, 0, 175);
        eTip.addColorStop(0.0, '#e8ffff');
        eTip.addColorStop(0.45, '#28d8ff');
        eTip.addColorStop(1.0, '#000000');
        ge.fillStyle = eTip;
        ge.fillRect(190, 0, 132, 175);

        return {
            map: canvasToTex(c, true, 'clamp', false),
            emissive: canvasToTex(e, true, 'clamp', false),
            rough: canvasToTex(r, false, 'clamp', false),
            bump: canvasToTex(b, false, 'clamp', false)
        };
    }

    function createFullerTexture() {
        const W = 128, H = 512;
        const c = makeCanvas(W, H);
        if (!c) return null;
        const g = c.getContext('2d');
        const grad = g.createLinearGradient(0, 0, W, 0);
        grad.addColorStop(0.00, '#1aaeff');
        grad.addColorStop(0.28, '#a8f8ff');
        grad.addColorStop(0.50, '#ffffff');
        grad.addColorStop(0.72, '#a8f8ff');
        grad.addColorStop(1.00, '#1aaeff');
        g.fillStyle = grad;
        g.fillRect(0, 0, W, H);

        g.strokeStyle = 'rgba(255,222,118,0.82)';
        g.lineWidth = 4.5;
        for (let y = 32; y < H - 24; y += 54) {
            g.beginPath();
            g.moveTo(14, y + 14);
            g.lineTo(64, y - 16);
            g.lineTo(114, y + 14);
            g.stroke();
        }
        return canvasToTex(c, true, 'clamp', false);
    }

    // ============================================================================
    // 2. TEKSTUR PROSEDURAL VFX + 1 TEXTURE ATLAS 1024x1024
    // ============================================================================
    function pHash(ix, iy, period, seed) {
        const x = ((ix % period) + period) % period;
        const y = ((iy % period) + period) % period;
        let n = x * 374761393 + y * 668265263 + (seed || 0) * 1442695041;
        n = (n ^ (n >> 13)) * 1274126177;
        n = n ^ (n >> 16);
        return ((n >>> 0) % 10000) / 10000;
    }

    function pNoise(u, v, period, seed) {
        const fx = u * period;
        const fy = v * period;
        const x0 = Math.floor(fx);
        const y0 = Math.floor(fy);
        const tx = fx - x0;
        const ty = fy - y0;
        const sx = tx * tx * (3 - 2 * tx);
        const sy = ty * ty * (3 - 2 * ty);
        const n00 = pHash(x0, y0, period, seed);
        const n10 = pHash(x0 + 1, y0, period, seed);
        const n01 = pHash(x0, y0 + 1, period, seed);
        const n11 = pHash(x0 + 1, y0 + 1, period, seed);
        return (n00 + (n10 - n00) * sx) + ((n01 + (n11 - n01) * sx) - (n00 + (n10 - n00) * sx)) * sy;
    }

    function createEnergyStreaksTexture() {
        const size = 256;
        const c = makeCanvas(size, size);
        if (!c) return null;
        const g = c.getContext('2d');
        const img = g.createImageData(size, size);
        const d = img.data;
        for (let y = 0; y < size; y++) {
            const v = y / size;
            for (let x = 0; x < size; x++) {
                const u = x / size;
                const warpX = pNoise(u, v, 5, 11) * 0.16;
                const warpY = pNoise(u + 0.4, v + 0.6, 6, 29) * 0.12;
                const n1 = pNoise(u + warpX, (v + warpY) * 2.0, 8, 3);
                const n2 = pNoise(u * 2.0 + warpX * 1.3, (v + warpY) * 4.0, 14, 7);
                const ridgeA = Math.pow(1.0 - Math.abs(Math.sin((u + warpX * 1.2) * Math.PI * 7.0 + n1 * 3.8)), 2.2);
                const ridgeB = Math.pow(Math.abs(Math.sin((u * 2.0 - warpX) * Math.PI * 5.0 + n2 * 2.5)), 2.4);
                let val = ridgeA * 0.68 + ridgeB * 0.36 + n2 * 0.22;
                val = Math.max(0, Math.min(1, (val - 0.16) * 1.55));
                const b = Math.floor(val * 255);
                const idx = (y * size + x) * 4;
                d[idx] = b; d[idx + 1] = b; d[idx + 2] = b; d[idx + 3] = 255;
            }
        }
        g.putImageData(img, 0, 0);
        return canvasToTex(c, false, 'repeat', false);
    }

    function createErosionNoiseTexture() {
        const size = 256;
        const c = makeCanvas(size, size);
        if (!c) return null;
        const g = c.getContext('2d');
        const img = g.createImageData(size, size);
        const d = img.data;
        for (let y = 0; y < size; y++) {
            const v = y / size;
            for (let x = 0; x < size; x++) {
                const u = x / size;
                let n = pNoise(u, v, 5, 17) * 0.48;
                n += pNoise(u, v, 10, 31) * 0.30;
                n += pNoise(u, v, 20, 47) * 0.22;
                n = Math.max(0, Math.min(1, (n - 0.12) * 1.25));
                const b = Math.floor(n * 255);
                const idx = (y * size + x) * 4;
                d[idx] = b; d[idx + 1] = b; d[idx + 2] = b; d[idx + 3] = 255;
            }
        }
        g.putImageData(img, 0, 0);
        return canvasToTex(c, false, 'repeat', false);
    }

    /**
     * Mengemas shockRing, crossFlare, flameSprite, smokeSprite, dan sparkStreak
     * ke dalam 1 CanvasTexture atlas 1024x1024 agar semua partikel berbagi 1 tekstur.
     */
    const ATLAS_SIZE = 1024;
    function atlasCellUV(cx, cy, cw, ch, pad) {
        const p = (typeof pad === 'number') ? pad : 2;
        return [
            (cx + p) / ATLAS_SIZE,
            1.0 - (cy + ch - p) / ATLAS_SIZE,
            (cx + cw - p) / ATLAS_SIZE,
            1.0 - (cy + p) / ATLAS_SIZE
        ];
    }

    const ATLAS_UV = {
        ring: atlasCellUV(0, 0, 512, 512, 2),
        flare: atlasCellUV(512, 0, 512, 512, 2),
        flame: atlasCellUV(0, 512, 256, 256, 2),
        smoke: atlasCellUV(256, 512, 256, 256, 2),
        spark: atlasCellUV(512, 512, 128, 256, 2)
    };

    function createVfxAtlasTexture() {
        const c = makeCanvas(ATLAS_SIZE, ATLAS_SIZE);
        if (!c) return null;
        const g = c.getContext('2d');
        g.clearRect(0, 0, ATLAS_SIZE, ATLAS_SIZE);

        // 1) shockRing -> (0, 0, 512, 512)
        g.save();
        g.beginPath();
        g.rect(0, 0, 512, 512);
        g.clip();
        const rBand = g.createRadialGradient(256, 256, 158, 256, 256, 236);
        rBand.addColorStop(0.00, 'rgba(255,255,255,0)');
        rBand.addColorStop(0.38, 'rgba(220,245,255,0.35)');
        rBand.addColorStop(0.72, 'rgba(255,255,255,0.98)');
        rBand.addColorStop(0.84, 'rgba(255,255,255,0.92)');
        rBand.addColorStop(1.00, 'rgba(255,255,255,0)');
        g.fillStyle = rBand;
        g.beginPath();
        g.arc(256, 256, 236, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.98)';
        g.lineWidth = 4.0;
        g.beginPath(); g.arc(256, 256, 218, 0, Math.PI * 2); g.stroke();
        g.lineWidth = 2.5;
        g.beginPath(); g.arc(256, 256, 194, 0, Math.PI * 2); g.stroke();
        for (let k = 0; k < 24; k++) {
            const a = (k / 24) * Math.PI * 2;
            const len = (k % 3 === 0) ? 32 : 17;
            g.lineWidth = (k % 3 === 0) ? 4.2 : 2.1;
            g.beginPath();
            g.moveTo(256 + Math.cos(a) * (212 - len), 256 + Math.sin(a) * (212 - len));
            g.lineTo(256 + Math.cos(a) * (214 + len * 0.44), 256 + Math.sin(a) * (214 + len * 0.44));
            g.stroke();
        }
        g.restore();

        // 2) crossFlare -> (512, 0, 512, 512)
        g.save();
        g.beginPath();
        g.rect(512, 0, 512, 512);
        g.clip();
        g.translate(512, 0);
        const fGlow = g.createRadialGradient(256, 256, 4, 256, 256, 168);
        fGlow.addColorStop(0.00, 'rgba(255,255,255,1)');
        fGlow.addColorStop(0.22, 'rgba(215,248,255,0.82)');
        fGlow.addColorStop(0.60, 'rgba(100,210,255,0.22)');
        fGlow.addColorStop(1.00, 'rgba(0,120,255,0)');
        g.fillStyle = fGlow;
        g.fillRect(0, 0, 512, 512);
        g.fillStyle = 'rgba(255,255,255,0.98)';
        const drawSpike = function (ang, len, hw) {
            g.save();
            g.translate(256, 256);
            g.rotate(ang);
            g.beginPath();
            g.moveTo(-len, 0); g.lineTo(0, -hw); g.lineTo(len, 0); g.lineTo(0, hw);
            g.closePath();
            g.fill();
            g.restore();
        };
        drawSpike(0, 234, 16);
        drawSpike(Math.PI * 0.5, 234, 16);
        drawSpike(Math.PI * 0.25, 154, 10);
        drawSpike(-Math.PI * 0.25, 154, 10);
        g.restore();

        // 3) flameSprite -> (0, 512, 256, 256)
        g.save();
        g.beginPath();
        g.rect(0, 512, 256, 256);
        g.clip();
        g.translate(0, 512);
        const flCore = g.createRadialGradient(128, 128, 6, 128, 128, 108);
        flCore.addColorStop(0.00, 'rgba(255,255,255,1)');
        flCore.addColorStop(0.24, 'rgba(235,248,255,0.88)');
        flCore.addColorStop(0.54, 'rgba(180,220,255,0.40)');
        flCore.addColorStop(1.00, 'rgba(120,180,255,0)');
        g.fillStyle = flCore;
        g.fillRect(0, 0, 256, 256);
        g.lineCap = 'round';
        for (let i = 0; i < 4; i++) {
            const ba = i * Math.PI * 0.5 + 0.25;
            g.strokeStyle = 'rgba(255,255,255,0.92)';
            g.lineWidth = (i % 2 === 0) ? 14 : 10;
            g.beginPath();
            g.arc(128, 128, 44 + (i % 2) * 20, ba, ba + 1.25);
            g.stroke();
        }
        g.restore();

        // 4) smokeSprite -> (256, 512, 256, 256)
        g.save();
        g.beginPath();
        g.rect(256, 512, 256, 256);
        g.clip();
        g.translate(256, 512);
        const lobes = [
            [128, 128, 86, 0.84],
            [92, 106, 60, 0.66],
            [162, 114, 56, 0.64],
            [106, 156, 52, 0.56],
            [156, 152, 52, 0.54]
        ];
        for (let i = 0; i < lobes.length; i++) {
            const lb = lobes[i];
            const gr = g.createRadialGradient(lb[0], lb[1], 6, lb[0], lb[1], lb[2]);
            gr.addColorStop(0.0, 'rgba(255,255,255,' + lb[3] + ')');
            gr.addColorStop(0.55, 'rgba(210,224,240,' + (lb[3] * 0.48) + ')');
            gr.addColorStop(1.0, 'rgba(180,200,220,0)');
            g.fillStyle = gr;
            g.beginPath();
            g.arc(lb[0], lb[1], lb[2], 0, Math.PI * 2);
            g.fill();
        }
        g.restore();

        // 5) sparkStreak -> (512, 512, 128, 256)
        g.save();
        g.beginPath();
        g.rect(512, 512, 128, 256);
        g.clip();
        g.translate(512, 512);
        const spGrad = g.createLinearGradient(0, 8, 0, 248);
        spGrad.addColorStop(0.00, 'rgba(255,255,255,0)');
        spGrad.addColorStop(0.14, 'rgba(255,255,255,1)');
        spGrad.addColorStop(0.55, 'rgba(220,245,255,0.78)');
        spGrad.addColorStop(1.00, 'rgba(180,220,255,0)');
        g.fillStyle = spGrad;
        g.beginPath();
        g.moveTo(64, 8);
        g.lineTo(78, 70);
        g.lineTo(64, 248);
        g.lineTo(50, 70);
        g.closePath();
        g.fill();
        g.restore();

        return canvasToTex(c, true, 'clamp', true);
    }

    function createCrystalCrackTexture() {
        const size = 512;
        const c = makeCanvas(size, size);
        if (!c) return null;
        const g = c.getContext('2d');
        g.clearRect(0, 0, size, size);

        const crater = g.createRadialGradient(256, 256, 16, 256, 256, 238);
        crater.addColorStop(0.00, 'rgba(0,240,0,1)');
        crater.addColorStop(0.55, 'rgba(0,165,0,1)');
        crater.addColorStop(1.00, 'rgba(0,0,0,0)');
        g.fillStyle = crater;
        g.fillRect(0, 0, size, size);

        function drawCrack(x0, y0, ang, len, width, depth) {
            const steps = depth === 0 ? 8 : 5;
            let cx = x0, cy = y0, curA = ang;
            const segLen = len / steps;

            for (let pass = 0; pass < 2; pass++) {
                let tx = x0, ty = y0, ta = ang;
                g.beginPath();
                g.moveTo(tx, ty);
                for (let s = 1; s <= steps; s++) {
                    const jitter = Math.sin((s + depth * 4.1 + ang * 3.1) * 6.7) * 0.48;
                    ta += jitter * 0.58;
                    tx += Math.cos(ta) * segLen;
                    ty += Math.sin(ta) * segLen;
                    g.lineTo(tx, ty);
                }
                g.lineCap = 'miter';
                g.lineJoin = 'miter';
                if (pass === 0) {
                    g.strokeStyle = 'rgba(175,255,0,0.78)';
                    g.lineWidth = width * 2.5;
                } else {
                    g.strokeStyle = 'rgba(255,255,0,1.0)';
                    g.lineWidth = width;
                }
                g.stroke();
            }

            if (depth < 1) {
                for (let s = 1; s <= steps; s++) {
                    curA += Math.sin((s + ang * 3.1) * 6.7) * 0.48 * 0.58;
                    cx += Math.cos(curA) * segLen;
                    cy += Math.sin(curA) * segLen;
                    if (s === 2 || s === 4 || s === 6) {
                        const side = (s % 4 === 0 ? 1 : -1) * (0.45 + Math.abs(Math.sin(ang + s)) * 0.42);
                        drawCrack(cx, cy, curA + side, len * 0.44, Math.max(2.0, width * 0.48), depth + 1);
                    }
                }
            }
        }

        const branches = 11;
        for (let i = 0; i < branches; i++) {
            const ang = (i / branches) * Math.PI * 2 + Math.sin(i * 4.3) * 0.18;
            const len = 152 + Math.abs(Math.sin(i * 2.3)) * 78;
            drawCrack(256, 256, ang, len, 6.2, 0);
        }

        g.strokeStyle = 'rgba(255,255,0,0.92)';
        g.lineWidth = 3.5;
        g.beginPath();
        for (let k = 0; k < 14; k++) {
            const a = (k / 14) * Math.PI * 2;
            const r = 64 + Math.sin(k * 3.7) * 18;
            if (k === 0) g.moveTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r);
            else g.lineTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r);
        }
        g.closePath();
        g.stroke();

        const centerGlow = g.createRadialGradient(256, 256, 4, 256, 256, 44);
        centerGlow.addColorStop(0.0, 'rgba(255,255,0,1)');
        centerGlow.addColorStop(1.0, 'rgba(255,100,0,0)');
        g.fillStyle = centerGlow;
        g.beginPath();
        g.arc(256, 256, 44, 0, Math.PI * 2);
        g.fill();

        g.globalCompositeOperation = 'destination-in';
        const rMask = g.createRadialGradient(256, 256, 150, 256, 256, 250);
        rMask.addColorStop(0.0, 'rgba(255,255,255,1)');
        rMask.addColorStop(1.0, 'rgba(255,255,255,0)');
        g.fillStyle = rMask;
        g.fillRect(0, 0, size, size);
        g.globalCompositeOperation = 'source-over';

        return canvasToTex(c, false, 'clamp', false);
    }

    function createTrailTexture() {
        const c = makeCanvas(512, 128);
        if (!c) return null;
        const g = c.getContext('2d');
        const bands = [
            { y: 4, h: 10, col: '#ffffff', a: 1.0 },
            { y: 20, h: 6, col: '#d8fbff', a: 0.92 },
            { y: 34, h: 16, col: '#78e8ff', a: 0.78 },
            { y: 60, h: 8, col: '#36a8ff', a: 0.58 },
            { y: 82, h: 6, col: '#0c52d8', a: 0.36 }
        ];
        for (let i = 0; i < bands.length; i++) {
            const b = bands[i];
            g.globalAlpha = b.a;
            g.fillStyle = b.col;
            g.fillRect(0, b.y, 512, b.h);
        }
        g.globalAlpha = 1.0;
        g.globalCompositeOperation = 'destination-in';
        const hGrad = g.createLinearGradient(0, 0, 512, 0);
        hGrad.addColorStop(0.00, 'rgba(255,255,255,0)');
        hGrad.addColorStop(0.36, 'rgba(255,255,255,0.45)');
        hGrad.addColorStop(0.92, 'rgba(255,255,255,1.0)');
        hGrad.addColorStop(1.00, 'rgba(255,255,255,0)');
        g.fillStyle = hGrad;
        g.fillRect(0, 0, 512, 128);
        g.globalCompositeOperation = 'source-over';
        return canvasToTex(c, true, 'clamp', false);
    }

    const goldTexPack = createGoldTextures();
    await yieldToBrowser();
    const darkGoldTex = createDarkGoldTexture();
    await yieldToBrowser();
    const gemTex = createGemTexture();
    await yieldToBrowser();
    const gripTexPack = createGripTexture();
    await yieldToBrowser();
    const bladeTexPack = createBladeTextures();
    await yieldToBrowser();
    const fullerTex = createFullerTexture();

    await yieldToBrowser();
    const texEnergyStreaks = createEnergyStreaksTexture();
    await yieldToBrowser();
    const texErosionNoise = createErosionNoiseTexture();
    await yieldToBrowser();
    const texVfxAtlas = createVfxAtlasTexture();
    await yieldToBrowser();
    const texCrystalCrack = createCrystalCrackTexture();
    await yieldToBrowser();
    const texTrailRibbon = createTrailTexture();

    // ============================================================================
    // 3. MATERIAL PBR & MERGED SCULPTED GEOMETRY EXCALIBUR (19 -> 6 Mesh)
    // ============================================================================
    function makeStyledMat(hex, opts) {
        const base = ctx.getMat(hex, { rough: opts.rough, metal: opts.metal, double: Boolean(opts.double) });
        const mat = (base && typeof base.clone === 'function')
            ? base.clone()
            : new THREE.MeshStandardMaterial({ color: hex, roughness: opts.rough, metalness: opts.metal });
        if (opts.map) {
            mat.map = opts.map;
            mat.color.set('#ffffff');
        } else {
            mat.color.set(hex);
        }
        mat.roughness = opts.roughMap ? 1.0 : opts.rough;
        if (opts.roughMap) mat.roughnessMap = opts.roughMap;
        mat.metalness = opts.metal;
        if (opts.bump) {
            mat.bumpMap = opts.bump;
            mat.bumpScale = opts.bumpScale || 0.01;
        }
        if (opts.emissive) {
            mat.emissive = new THREE.Color(opts.emissive);
            mat.emissiveIntensity = (opts.emissiveIntensity !== undefined) ? opts.emissiveIntensity : 0.5;
        }
        if (opts.emissiveMap) mat.emissiveMap = opts.emissiveMap;
        if (opts.flatShading) mat.flatShading = true;
        mat.side = opts.double ? THREE.DoubleSide : THREE.FrontSide;
        mat.needsUpdate = true;
        return trackMat(mat);
    }

    const matGold = makeStyledMat('#ecc458', { rough: 0.22, roughMap: goldTexPack.rough, metal: 0.88, map: goldTexPack.map, bump: goldTexPack.bump, bumpScale: 0.012, emissive: '#3b2404', emissiveIntensity: 0.14 });
    const matDarkGold = makeStyledMat('#b07e20', { rough: 0.30, metal: 0.86, map: darkGoldTex, emissive: '#281802', emissiveIntensity: 0.10 });
    const matGem = makeStyledMat('#52efff', { rough: 0.06, metal: 0.22, map: gemTex, emissive: '#35e8ff', emissiveIntensity: 0.92, flatShading: true });
    const matGrip = makeStyledMat('#143072', { rough: 0.72, roughMap: gripTexPack.rough, metal: 0.16, map: gripTexPack.map, bump: gripTexPack.bump, bumpScale: 0.018 });
    const matBlade = makeStyledMat('#d4f2ff', { rough: 0.18, roughMap: bladeTexPack.rough, metal: 0.82, map: bladeTexPack.map, bump: bladeTexPack.bump, bumpScale: 0.008, emissive: '#8cf6ff', emissiveMap: bladeTexPack.emissive, emissiveIntensity: 0.62 });
    const matFuller = makeStyledMat('#ffffff', { rough: 0.12, metal: 0.28, map: fullerTex, emissive: '#76f2ff', emissiveMap: fullerTex, emissiveIntensity: 0.96 });

    function pushFacetQuad(verts, uvs, a, b, c, d, uva, uvb, uvc, uvd) {
        verts.push(
            a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2],
            a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]
        );
        uvs.push(
            uva[0], uva[1], uvb[0], uvb[1], uvc[0], uvc[1],
            uva[0], uva[1], uvc[0], uvc[1], uvd[0], uvd[1]
        );
    }

    function makeSculptedBladeGeo() {
        const stations = [
            [0.20, 0.066, 0.032, 0.025],
            [0.34, 0.072, 0.034, 0.027],
            [0.44, 0.063, 0.029, 0.024],
            [0.98, 0.056, 0.026, 0.021],
            [1.14, 0.030, 0.013, 0.012],
            [1.26, 0.0012, 0.0005, 0.0018]
        ];
        const verts = [];
        const uvs = [];
        function ringOf(st) {
            const y = st[0], hw = st[1], bw = st[2], t = st[3];
            return [[hw, y, 0], [bw, y, t], [-bw, y, t], [-hw, y, 0], [-bw, y, -t], [bw, y, -t]];
        }
        const uvMapX = [1.0, 0.68, 0.32, 0.0, 0.32, 0.68];
        for (let s = 0; s < stations.length - 1; s++) {
            const r0 = ringOf(stations[s]);
            const r1 = ringOf(stations[s + 1]);
            const v0 = (stations[s][0] - 0.20) / 1.06;
            const v1 = (stations[s + 1][0] - 0.20) / 1.06;
            for (let k = 0; k < 6; k++) {
                const kn = (k + 1) % 6;
                pushFacetQuad(verts, uvs, r0[k], r1[k], r1[kn], r0[kn], [uvMapX[k], v0], [uvMapX[k], v1], [uvMapX[kn], v1], [uvMapX[kn], v0]);
            }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
        g.computeVertexNormals();
        return trackGeo(g);
    }

    function makeSculptedFullerGeo() {
        const stations = [
            [0.27, 0.022, 0.028],
            [0.36, 0.025, 0.030],
            [0.94, 0.020, 0.025],
            [1.04, 0.002, 0.005]
        ];
        const verts = [];
        const uvs = [];
        function diamondRing(st) {
            const y = st[0], w = st[1], t = st[2];
            return [[w, y, 0], [0, y, t], [-w, y, 0], [0, y, -t]];
        }
        const ux = [1.0, 0.5, 0.0, 0.5];
        for (let s = 0; s < stations.length - 1; s++) {
            const r0 = diamondRing(stations[s]);
            const r1 = diamondRing(stations[s + 1]);
            const v0 = (stations[s][0] - 0.27) / 0.77;
            const v1 = (stations[s + 1][0] - 0.27) / 0.77;
            for (let k = 0; k < 4; k++) {
                const kn = (k + 1) % 4;
                pushFacetQuad(verts, uvs, r0[k], r1[k], r1[kn], r0[kn], [ux[k], v0], [ux[k], v1], [ux[kn], v1], [ux[kn], v0]);
            }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
        g.computeVertexNormals();
        return trackGeo(g);
    }

    function makeWingQuillonGeo(side) {
        const rawPts = [
            [0.042, 0.118], [0.145, 0.102], [0.188, 0.118], [0.142, 0.142],
            [0.242, 0.188], [0.200, 0.208], [0.274, 0.268], [0.222, 0.278],
            [0.248, 0.322], [0.164, 0.264], [0.118, 0.242], [0.046, 0.194]
        ];
        const pts = [];
        if (side > 0) {
            for (let i = 0; i < rawPts.length; i++) pts.push(rawPts[i]);
        } else {
            for (let i = rawPts.length - 1; i >= 0; i--) pts.push([-rawPts[i][0], rawPts[i][1]]);
        }
        const sh = new THREE.Shape();
        sh.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
        sh.closePath();
        const depth = 0.036;
        const g = new THREE.ExtrudeGeometry(sh, {
            depth: depth,
            bevelEnabled: true,
            bevelThickness: 0.008,
            bevelSize: 0.006,
            bevelSegments: 2
        });
        g.translate(0, 0, -depth * 0.5);
        g.computeVertexNormals();
        return g;
    }

    function makeCollarGeo() {
        const sh = new THREE.Shape();
        sh.moveTo(0, 0.395);
        sh.lineTo(0.088, 0.235);
        sh.lineTo(0.068, 0.175);
        sh.lineTo(-0.068, 0.175);
        sh.lineTo(-0.088, 0.235);
        sh.closePath();
        const depth = 0.048;
        const g = new THREE.ExtrudeGeometry(sh, {
            depth: depth,
            bevelEnabled: true,
            bevelThickness: 0.010,
            bevelSize: 0.006,
            bevelSegments: 2
        });
        g.translate(0, 0, -depth * 0.5);
        g.computeVertexNormals();
        return g;
    }

    // Geometri sementara untuk proses merge pedang (langsung dibersihkan setelah digabung).
    const tempGeos = [];
    function regTemp(g) { tempGeos.push(g); return g; }

    const bladeGeo = makeSculptedBladeGeo();
    const fullerGeo = makeSculptedFullerGeo();
    const wingRGeo = regTemp(makeWingQuillonGeo(1));
    const wingLGeo = regTemp(makeWingQuillonGeo(-1));
    const goldBoxGeo = regTemp(new THREE.BoxGeometry(0.118, 0.104, 0.074));
    const crestGeo = regTemp(new THREE.ConeGeometry(0.036, 0.16, 4));
    const ringGeo = regTemp(new THREE.TorusGeometry(0.030, 0.006, 6, 12));
    const pommelTopGeo = regTemp(new THREE.CylinderGeometry(0.044, 0.060, 0.062, 6));

    const darkBoxGeo = regTemp(new THREE.BoxGeometry(0.094, 0.082, 0.086));
    const collarGeo = regTemp(makeCollarGeo());
    const pommelBotGeo = regTemp(new THREE.CylinderGeometry(0.056, 0.038, 0.038, 6));

    const sideGemGeo = regTemp(new THREE.OctahedronGeometry(0.024, 0));
    const centerGemGeo = regTemp(new THREE.OctahedronGeometry(0.052, 0));
    const pommelGemGeo = regTemp(new THREE.OctahedronGeometry(0.048, 0));

    const mergedGoldGeo = mergeTransformedGeos([
        { geo: wingRGeo },
        { geo: wingLGeo },
        { geo: goldBoxGeo, y: 0.145 },
        { geo: crestGeo, y: 0.30, ry: Math.PI * 0.25, sz: 0.85 },
        { geo: ringGeo, y: 0.068, rx: Math.PI * 0.5 },
        { geo: ringGeo, y: -0.022, rx: Math.PI * 0.5 },
        { geo: ringGeo, y: -0.112, rx: Math.PI * 0.5 },
        { geo: pommelTopGeo, y: -0.178 }
    ]);

    const mergedDarkGoldGeo = mergeTransformedGeos([
        { geo: darkBoxGeo, y: 0.145 },
        { geo: collarGeo },
        { geo: pommelBotGeo, y: -0.214, ry: Math.PI / 6 }
    ]);

    const mergedGemGeo = mergeTransformedGeos([
        { geo: sideGemGeo, x: 0.125, y: 0.175, rz: -0.45, sx: 0.8, sy: 1.35, sz: 0.72, forceFlat: true },
        { geo: sideGemGeo, x: -0.125, y: 0.175, rz: 0.45, sx: 0.8, sy: 1.35, sz: 0.72, forceFlat: true },
        { geo: centerGemGeo, y: 0.148, z: 0.022, sx: 0.88, sy: 1.24, sz: 0.78, forceFlat: true },
        { geo: centerGemGeo, y: 0.148, z: -0.022, sx: 0.88, sy: 1.24, sz: 0.78, forceFlat: true },
        { geo: pommelGemGeo, y: -0.242, sx: 0.84, sy: 1.42, sz: 0.84, forceFlat: true }
    ]);

    for (let i = 0; i < tempGeos.length; i++) {
        try { tempGeos[i].dispose(); } catch (err) {}
    }
    tempGeos.length = 0;

    // 6 mesh statis hasil penggabungan (sebelumnya 19 mesh).
    ctx.addPart(P.weaponMesh, mergedGoldGeo, matGold, 0, 0, 0, 0, 0, 0);
    ctx.addPart(P.weaponMesh, mergedDarkGoldGeo, matDarkGold, 0, 0, 0, 0, 0, 0);
    const gemPart = ctx.addPart(P.weaponMesh, mergedGemGeo, matGem, 0, 0, 0, 0, 0, 0);
    if (gemPart) gemPart.castShadow = false;
    ctx.addPart(P.weaponMesh, trackGeo(new THREE.CylinderGeometry(0.027, 0.031, 0.28, 10)), matGrip, 0, -0.025, 0, 0, 0, 0);
    ctx.addPart(P.weaponMesh, bladeGeo, matBlade, 0, 0, 0, 0, 0, 0);
    const fullerPart = ctx.addPart(P.weaponMesh, fullerGeo, matFuller, 0, 0, 0, 0, 0, 0);
    if (fullerPart) fullerPart.castShadow = false;

    const localFXGroup = new THREE.Group();
    localFXGroup.name = 'excaliburLocalFX';
    P.weaponMesh.add(localFXGroup);

    const auraGeo = bladeGeo.clone();
    auraGeo.translate(0, -0.73, 0);
    auraGeo.scale(1.13, 1.015, 1.42);
    trackGeo(auraGeo);

    const auraMat = trackMat(new THREE.MeshBasicMaterial({
        color: THEMES[activeTheme].bladeAura,
        map: fullerTex || undefined,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
    }));
    const bladeAuraMesh = new THREE.Mesh(auraGeo, auraMat);
    bladeAuraMesh.position.set(0, 0.73, 0);
    localFXGroup.add(bladeAuraMesh);

    // 8 motes bilah digabung ke 1 InstancedMesh (sebelumnya 8 Mesh terpisah).
    const MOTE_COUNT = 8;
    const moteData = [];
    const moteColA = new THREE.Color(THEMES[activeTheme].moteA);
    const moteColB = new THREE.Color(THEMES[activeTheme].moteB);
    let motesInst = null;
    if (!isMobile) {
        const moteGeo = trackGeo(new THREE.OctahedronGeometry(0.013, 0));
        const moteMat = trackMat(new THREE.MeshBasicMaterial({
            color: '#ffffff',
            transparent: true,
            opacity: 1.0,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        }));
        motesInst = trackInst(new THREE.InstancedMesh(moteGeo, moteMat, MOTE_COUNT));
        motesInst.frustumCulled = false;
        setDynamicUsage(motesInst.instanceMatrix);
        for (let i = 0; i < MOTE_COUNT; i++) {
            moteData.push({
                phase: (i / MOTE_COUNT) * Math.PI * 2,
                speed: 1.65 + (i % 3) * 0.42,
                radius: 0.068 + (i % 2) * 0.024,
                baseY: 0.30 + i * 0.12
            });
            motesInst.setColorAt(i, (i % 2 === 0) ? moteColA : moteColB);
        }
        if (motesInst.instanceColor) {
            setDynamicUsage(motesInst.instanceColor);
            motesInst.instanceColor.needsUpdate = true;
        }
        localFXGroup.add(motesInst);
    }

    // ============================================================================
    // 4. GEOMETRI SLASH (Merged Blade + 3 Arcs), FINS, SPARK, ROCK, CRYSTAL SPIKE
    // ============================================================================
    const ARC_START = -Math.PI * 0.64;
    const ARC_END = Math.PI * 0.64;

    function createBentStripGeo(innerR, outerR, startAng, endAng, uSegs, vSegs, camber) {
        const verts = [];
        const uvs = [];
        const cols = vSegs + 1;
        for (let i = 0; i <= uSegs; i++) {
            const u = i / uSegs;
            const ang = startAng + (endAng - startAng) * u;
            const ca = Math.cos(ang);
            const sa = Math.sin(ang);
            const taper = Math.pow(Math.sin(u * Math.PI), 0.85);
            const bandW = (outerR - innerR) * (0.02 + 0.98 * taper);
            const rOut = outerR - (1 - taper) * 0.09;
            const rIn = rOut - bandW;
            for (let j = 0; j <= vSegs; j++) {
                const v = j / vSegs;
                const r = rIn + (rOut - rIn) * v;
                const y = camber * (1.0 - v) * taper;
                verts.push(ca * r, y, sa * r);
                uvs.push(u, v);
            }
        }
        const indices = [];
        for (let i = 0; i < uSegs; i++) {
            for (let j = 0; j < vSegs; j++) {
                const a = i * cols + j;
                const b = (i + 1) * cols + j;
                const c = (i + 1) * cols + (j + 1);
                const d = i * cols + (j + 1);
                indices.push(a, b, c, a, c, d);
            }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
        g.setIndex(indices);
        g.computeVertexNormals();
        return g;
    }

    function createFlameFinsGeo(innerR, outerR, startAng, endAng, finCount) {
        const verts = [];
        const uvs = [];
        const finUs = [];
        const segs = 4;
        for (let f = 0; f < finCount; f++) {
            const tFin = (f + 0.5) / finCount;
            const baseAng = startAng + (endAng - startAng) * tFin;
            const env = Math.sin(tFin * Math.PI);
            const finLen = (0.18 + 0.42 * env) * (0.72 + 0.46 * Math.abs(Math.sin(f * 2.71 + 0.3)));
            const finW = 0.042 + 0.040 * env;
            const rBase = innerR + (outerR - innerR) * 0.22 * (1 - env * 0.2);
            const curlSpan = 0.28 + 0.20 * Math.abs(Math.cos(f * 2.1));
            const yTilt = Math.sin(f * 2.4) * 0.045;

            for (let s = 0; s < segs; s++) {
                const s0 = s / segs;
                const s1 = (s + 1) / segs;
                const a0 = baseAng - s0 * s0 * curlSpan;
                const r0 = rBase - s0 * finLen;
                const w0 = finW * Math.pow(1 - s0, 1.15);
                const x0 = Math.cos(a0) * r0, z0 = Math.sin(a0) * r0, y0 = yTilt * s0 + 0.014;
                const tx0 = -Math.sin(a0) * w0, tz0 = Math.cos(a0) * w0;

                const a1 = baseAng - s1 * s1 * curlSpan;
                const r1 = rBase - s1 * finLen;
                const w1 = finW * Math.pow(1 - s1, 1.15);
                const x1 = Math.cos(a1) * r1, z1 = Math.sin(a1) * r1, y1 = yTilt * s1 + 0.014;
                const tx1 = -Math.sin(a1) * w1, tz1 = Math.cos(a1) * w1;

                verts.push(
                    x0 - tx0, y0, z0 - tz0, x0 + tx0, y0, z0 + tz0, x1 + tx1, y1, z1 + tz1,
                    x0 - tx0, y0, z0 - tz0, x1 + tx1, y1, z1 + tz1, x1 - tx1, y1, z1 - tz1
                );
                uvs.push(s0, 0, s0, 1, s1, 1, s0, 0, s1, 1, s1, 0);
                for (let k = 0; k < 6; k++) finUs.push(tFin);
            }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
        g.setAttribute('aFinU', new THREE.BufferAttribute(new Float32Array(finUs), 1));
        g.computeVertexNormals();
        return trackGeo(g);
    }

    function createCrossPlaneGeo(w, h) {
        const hw = w * 0.5, hh = h * 0.5;
        const verts = [
            -hw, -hh, 0, hw, -hh, 0, hw, hh, 0, -hw, -hh, 0, hw, hh, 0, -hw, hh, 0,
            0, -hh, -hw, 0, -hh, hw, 0, hh, hw, 0, -hh, -hw, 0, hh, hw, 0, hh, -hw
        ];
        const uvs = [
            0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1,
            0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1
        ];
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
        g.computeVertexNormals();
        return trackGeo(g);
    }

    const INNER_R = 0.54;
    const OUTER_R = 1.08;
    const rawMainBlade = createBentStripGeo(INNER_R, OUTER_R, ARC_START, ARC_END, 42, 5, -0.062);
    const rawArcOuter = createBentStripGeo(OUTER_R - 0.022, OUTER_R + 0.016, ARC_START, ARC_END, 42, 1, 0.0);
    const rawArcMid = createBentStripGeo(INNER_R + (OUTER_R - INNER_R) * 0.56, INNER_R + (OUTER_R - INNER_R) * 0.62, ARC_START, ARC_END, 36, 1, -0.02);
    const rawArcInner = createBentStripGeo(INNER_R - 0.020, INNER_R + 0.016, ARC_START, ARC_END, 42, 1, -0.032);

    const geoSlashDark = rawMainBlade.clone();
    geoSlashDark.translate(0, -0.024, 0);
    trackGeo(geoSlashDark);

    // Gabungkan bilah energi + 3 pita razor arc (outer/mid/inner) menjadi 1 geometri.
    const geoSlashAddMerged = mergeTransformedGeos([
        { geo: rawMainBlade, y: 0.0, layer: 0.0 },
        { geo: rawArcOuter, y: 0.016, layer: 1.65 },
        { geo: rawArcMid, y: 0.012, layer: 1.25 },
        { geo: rawArcInner, y: 0.010, layer: 1.15 }
    ]);
    try { rawMainBlade.dispose(); } catch (err) {}
    try { rawArcOuter.dispose(); } catch (err) {}
    try { rawArcMid.dispose(); } catch (err) {}
    try { rawArcInner.dispose(); } catch (err) {}

    const geoFlameFins = createFlameFinsGeo(INNER_R, OUTER_R, ARC_START, ARC_END, isMobile ? 12 : 22);
    const geoAddQuad = trackGeo(new THREE.PlaneGeometry(1, 1));
    const geoNormalQuad = trackGeo(new THREE.PlaneGeometry(1, 1));
    const geoCrackQuad = trackGeo(new THREE.PlaneGeometry(1, 1));
    const geoSparkCross = createCrossPlaneGeo(0.044, 0.36);

    const geoRock = trackGeo((function () {
        const rg = new THREE.IcosahedronGeometry(0.056, 0);
        const flat = rg.toNonIndexed ? rg.toNonIndexed() : rg;
        flat.computeVertexNormals();
        if (flat !== rg) {
            try { rg.dispose(); } catch (err) {}
        }
        return flat;
    })());

    const geoCrystalSpike = trackGeo((function () {
        const sg = new THREE.CylinderGeometry(0.002, 0.072, 0.54, 5, 1);
        sg.translate(0, 0.27, 0);
        const flat = sg.toNonIndexed ? sg.toNonIndexed() : sg;
        flat.computeVertexNormals();
        if (flat !== sg) {
            try { sg.dispose(); } catch (err) {}
        }
        return flat;
    })());

    // ============================================================================
    // 5. CUSTOM INSTANCED GLSL SHADERS
    // ============================================================================
    function createAtlasParticleMat(blending, renderBoost) {
        return trackMat(new THREE.ShaderMaterial({
            uniforms: {
                uAtlas: { value: texVfxAtlas },
                uBoost: { value: renderBoost || 1.0 }
            },
            vertexShader: [
                'attribute vec4 aUvRect;',
                'attribute vec4 aColor;',
                'varying vec2 vUv;',
                'varying vec4 vColor;',
                'void main() {',
                '    vUv = mix(aUvRect.xy, aUvRect.zw, uv);',
                '    vColor = aColor;',
                '    #ifdef USE_INSTANCING',
                '        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
                '    #else',
                '        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
                '    #endif',
                '}'
            ].join('\n'),
            fragmentShader: [
                'precision mediump float;',
                'uniform sampler2D uAtlas;',
                'uniform float uBoost;',
                'varying vec2 vUv;',
                'varying vec4 vColor;',
                'void main() {',
                '    vec4 tex = texture2D(uAtlas, vUv);',
                '    float a = tex.a * vColor.a;',
                '    if (a < 0.01) discard;',
                '    gl_FragColor = vec4(tex.rgb * vColor.rgb * uBoost, a);',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: blending,
            side: THREE.DoubleSide
        }));
    }

    function createInstancedSlashDarkMat(theme) {
        return trackMat(new THREE.ShaderMaterial({
            uniforms: {
                uStreakTex: { value: texEnergyStreaks },
                uNoiseTex: { value: texErosionNoise },
                uScrollSpeed: { value: 2.35 },
                uColDark: { value: new THREE.Color(theme.colDark) }
            },
            vertexShader: [
                'attribute vec4 aSlashParams;',
                'varying vec2 vUv;',
                'varying vec4 vSlashParams;',
                'void main() {',
                '    vUv = uv;',
                '    vSlashParams = aSlashParams;',
                '    #ifdef USE_INSTANCING',
                '        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
                '    #else',
                '        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
                '    #endif',
                '}'
            ].join('\n'),
            fragmentShader: [
                'precision mediump float;',
                'uniform sampler2D uStreakTex;',
                'uniform sampler2D uNoiseTex;',
                'uniform float uScrollSpeed;',
                'uniform vec3 uColDark;',
                'varying vec2 vUv;',
                'varying vec4 vSlashParams;',
                'void main() {',
                '    float uHead = vSlashParams.x;',
                '    float uTail = vSlashParams.y;',
                '    float uErosion = vSlashParams.z;',
                '    float uTime = vSlashParams.w;',
                '    float headMask = 1.0 - smoothstep(uHead - 0.075, uHead + 0.02, vUv.x);',
                '    float tailMask = smoothstep(uTail - 0.035, uTail + 0.14, vUv.x);',
                '    float tipMask = smoothstep(0.0, 0.035, vUv.x) * (1.0 - smoothstep(0.965, 1.0, vUv.x));',
                '    float reveal = headMask * tailMask * tipMask;',
                '    if (reveal < 0.01) discard;',
                '    vec2 stUv = vec2(vUv.x * 2.5 - uTime * uScrollSpeed, vUv.y * 1.10);',
                '    vec2 nsUv = vec2(vUv.x * 1.7 - uTime * (uScrollSpeed * 0.58), vUv.y * 1.4 + uTime * 0.18);',
                '    float st = texture2D(uStreakTex, stUv).r;',
                '    float ns = texture2D(uNoiseTex, nsUv).r;',
                '    float body = st * 0.70 + ns * 0.30;',
                '    float vShape = pow(max(0.0001, vUv.y), 1.25);',
                '    float razorEdge = smoothstep(0.82, 0.97, vUv.y);',
                '    float field = body * (0.44 + 0.78 * vShape) + vShape * 0.34 + razorEdge * 0.45;',
                '    float erode = smoothstep(uErosion - 0.045, uErosion + 0.055, field);',
                '    float a = erode * reveal * 0.72 * smoothstep(0.0, 0.10, vUv.y);',
                '    if (a < 0.02) discard;',
                '    gl_FragColor = vec4(uColDark * 0.16, a * 0.90);',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.NormalBlending,
            side: THREE.DoubleSide
        }));
    }

    function createInstancedSlashBladeArcsMat(theme) {
        return trackMat(new THREE.ShaderMaterial({
            uniforms: {
                uStreakTex: { value: texEnergyStreaks },
                uNoiseTex: { value: texErosionNoise },
                uScrollSpeed: { value: 2.35 },
                uColDark: { value: new THREE.Color(theme.colDark) },
                uColMid: { value: new THREE.Color(theme.colMid) },
                uColHot: { value: new THREE.Color(theme.colHot) },
                uColEdge: { value: new THREE.Color(theme.colEdge) }
            },
            vertexShader: [
                'attribute float aLayer;',
                'attribute vec4 aSlashParams;',
                'varying vec2 vUv;',
                'varying float vLayer;',
                'varying vec4 vSlashParams;',
                'void main() {',
                '    vUv = uv;',
                '    vLayer = aLayer;',
                '    vSlashParams = aSlashParams;',
                '    #ifdef USE_INSTANCING',
                '        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
                '    #else',
                '        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
                '    #endif',
                '}'
            ].join('\n'),
            fragmentShader: [
                'precision mediump float;',
                'uniform sampler2D uStreakTex;',
                'uniform sampler2D uNoiseTex;',
                'uniform float uScrollSpeed;',
                'uniform vec3 uColDark;',
                'uniform vec3 uColMid;',
                'uniform vec3 uColHot;',
                'uniform vec3 uColEdge;',
                'varying vec2 vUv;',
                'varying float vLayer;',
                'varying vec4 vSlashParams;',
                'void main() {',
                '    float uHead = vSlashParams.x;',
                '    float uTail = vSlashParams.y;',
                '    float uErosion = vSlashParams.z;',
                '    float uTime = vSlashParams.w;',
                '    if (vLayer > 0.5) {',
                '        float hM = 1.0 - smoothstep(uHead - 0.055, uHead + 0.02, vUv.x);',
                '        float tM = smoothstep(uTail - 0.03, uTail + 0.11, vUv.x);',
                '        float edge = pow(max(0.0001, sin(vUv.y * 3.14159265)), 0.55);',
                '        float a = hM * tM * edge * max(0.0, 1.0 - uErosion * 1.05);',
                '        if (a < 0.02) discard;',
                '        vec3 cArc = mix(uColHot, uColEdge, smoothstep(0.28, 0.78, edge));',
                '        gl_FragColor = vec4(cArc * vLayer, a);',
                '        return;',
                '    }',
                '    float headMask = 1.0 - smoothstep(uHead - 0.075, uHead + 0.02, vUv.x);',
                '    float tailMask = smoothstep(uTail - 0.035, uTail + 0.14, vUv.x);',
                '    float tipMask = smoothstep(0.0, 0.035, vUv.x) * (1.0 - smoothstep(0.965, 1.0, vUv.x));',
                '    float reveal = headMask * tailMask * tipMask;',
                '    if (reveal < 0.01) discard;',
                '    vec2 stUv = vec2(vUv.x * 2.5 - uTime * uScrollSpeed, vUv.y * 1.10);',
                '    vec2 nsUv = vec2(vUv.x * 1.7 - uTime * (uScrollSpeed * 0.58), vUv.y * 1.4 + uTime * 0.18);',
                '    float st = texture2D(uStreakTex, stUv).r;',
                '    float ns = texture2D(uNoiseTex, nsUv).r;',
                '    float body = st * 0.70 + ns * 0.30;',
                '    float vShape = pow(max(0.0001, vUv.y), 1.25);',
                '    float razorEdge = smoothstep(0.82, 0.97, vUv.y);',
                '    float field = body * (0.44 + 0.78 * vShape) + vShape * 0.34 + razorEdge * 0.45;',
                '    float erode = smoothstep(uErosion - 0.045, uErosion + 0.055, field);',
                '    float a = erode * reveal * smoothstep(0.0, 0.10, vUv.y);',
                '    if (a < 0.02) discard;',
                '    float heat = clamp(field * 0.78 + razorEdge * 0.55 - uErosion * 0.40, 0.0, 1.0);',
                '    vec3 col = mix(uColDark, uColMid, smoothstep(0.14, 0.36, heat));',
                '    col = mix(col, uColHot, smoothstep(0.42, 0.64, heat));',
                '    col = mix(col, uColEdge, smoothstep(0.68, 0.86, heat));',
                '    float hotHead = smoothstep(uHead - 0.16, uHead - 0.01, vUv.x) * (1.0 - smoothstep(uHead - 0.01, uHead + 0.03, vUv.x));',
                '    col += uColEdge * (hotHead * 1.15 + razorEdge * 0.60);',
                '    gl_FragColor = vec4(col * 1.32, a);',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide
        }));
    }

    function createInstancedFlameFinsMat(theme) {
        return trackMat(new THREE.ShaderMaterial({
            uniforms: {
                uStreakTex: { value: texEnergyStreaks },
                uNoiseTex: { value: texErosionNoise },
                uColDark: { value: new THREE.Color(theme.colDark) },
                uColMid: { value: new THREE.Color(theme.colMid) },
                uColHot: { value: new THREE.Color(theme.colHot) },
                uColEdge: { value: new THREE.Color(theme.colEdge) }
            },
            vertexShader: [
                'attribute float aFinU;',
                'attribute vec4 aSlashParams;',
                'varying vec2 vUv;',
                'varying float vFinU;',
                'varying vec4 vSlashParams;',
                'void main() {',
                '    vUv = uv;',
                '    vFinU = aFinU;',
                '    vSlashParams = aSlashParams;',
                '    #ifdef USE_INSTANCING',
                '        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
                '    #else',
                '        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
                '    #endif',
                '}'
            ].join('\n'),
            fragmentShader: [
                'precision mediump float;',
                'uniform sampler2D uStreakTex;',
                'uniform sampler2D uNoiseTex;',
                'uniform vec3 uColDark;',
                'uniform vec3 uColMid;',
                'uniform vec3 uColHot;',
                'uniform vec3 uColEdge;',
                'varying vec2 vUv;',
                'varying float vFinU;',
                'varying vec4 vSlashParams;',
                'void main() {',
                '    float uHead = vSlashParams.x;',
                '    float uTail = vSlashParams.y;',
                '    float uErosion = vSlashParams.z;',
                '    float uTime = vSlashParams.w;',
                '    float reveal = (1.0 - smoothstep(uHead - 0.04, uHead + 0.03, vFinU)) * smoothstep(uTail - 0.06, uTail + 0.12, vFinU);',
                '    if (reveal < 0.01) discard;',
                '    float st = texture2D(uStreakTex, vec2(vUv.x * 1.6 - uTime * 2.8, vUv.y + vFinU * 3.7)).r;',
                '    float ns = texture2D(uNoiseTex, vec2(vUv.x * 1.4 - uTime * 1.4, vUv.y + vFinU * 1.9)).r;',
                '    float center = 1.0 - abs(vUv.y * 2.0 - 1.0);',
                '    float tipFade = 1.0 - smoothstep(0.68, 1.0, vUv.x);',
                '    float rootHold = (1.0 - vUv.x) * 0.42;',
                '    float field = (st * 0.68 + ns * 0.32 + rootHold) * pow(max(0.0001, center), 0.50) * tipFade;',
                '    float a = smoothstep(uErosion - 0.045, uErosion + 0.06, field) * reveal;',
                '    if (a < 0.02) discard;',
                '    float heat = clamp((1.0 - vUv.x) * 0.72 + st * 0.52 - uErosion * 0.38, 0.0, 1.0);',
                '    vec3 col = mix(uColDark, uColMid, smoothstep(0.14, 0.38, heat));',
                '    col = mix(col, uColHot, smoothstep(0.42, 0.66, heat));',
                '    col = mix(col, uColEdge, smoothstep(0.70, 0.90, heat));',
                '    gl_FragColor = vec4(col * 1.35, a);',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide
        }));
    }

    function createInstancedCrackMat(theme) {
        return trackMat(new THREE.ShaderMaterial({
            uniforms: {
                uCrackTex: { value: texCrystalCrack },
                uColDark: { value: new THREE.Color(theme.colDark) },
                uColMid: { value: new THREE.Color(theme.colMid) },
                uColHot: { value: new THREE.Color(theme.colHot) },
                uColEdge: { value: new THREE.Color(theme.colEdge) }
            },
            vertexShader: [
                'attribute vec2 aCrackParams;',
                'varying vec2 vUv;',
                'varying vec2 vCrackParams;',
                'void main() {',
                '    vUv = uv;',
                '    vCrackParams = aCrackParams;',
                '    #ifdef USE_INSTANCING',
                '        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
                '    #else',
                '        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
                '    #endif',
                '}'
            ].join('\n'),
            fragmentShader: [
                'precision mediump float;',
                'uniform sampler2D uCrackTex;',
                'uniform vec3 uColDark;',
                'uniform vec3 uColMid;',
                'uniform vec3 uColHot;',
                'uniform vec3 uColEdge;',
                'varying vec2 vUv;',
                'varying vec2 vCrackParams;',
                'void main() {',
                '    float uCool = vCrackParams.x;',
                '    float uAlpha = vCrackParams.y;',
                '    vec4 m = texture2D(uCrackTex, vUv);',
                '    float scorch = m.g * 0.58 * uAlpha;',
                '    float vein = m.r * (1.0 - smoothstep(0.55, 1.0, uCool));',
                '    float a = max(scorch, vein * uAlpha);',
                '    if (a < 0.02) discard;',
                '    float heat = clamp(m.r * (1.28 - uCool * 1.15), 0.0, 1.0);',
                '    vec3 glow = mix(uColDark, uColMid, smoothstep(0.10, 0.36, heat));',
                '    glow = mix(glow, uColHot, smoothstep(0.40, 0.66, heat));',
                '    glow = mix(glow, uColEdge, smoothstep(0.70, 0.90, heat));',
                '    vec3 col = mix(vec3(0.015, 0.03, 0.07), glow * 1.55, clamp(vein * 1.45, 0.0, 1.0));',
                '    gl_FragColor = vec4(col, clamp(a, 0.0, 0.96));',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.NormalBlending,
            side: THREE.DoubleSide
        }));
    }

    function createInstancedRockMat(theme) {
        return trackMat(new THREE.ShaderMaterial({
            uniforms: {
                uBaseColor: { value: new THREE.Color(theme.rockBase) },
                uEmissiveColor: { value: new THREE.Color(theme.rockEmissive) }
            },
            vertexShader: [
                'attribute float aRockHeat;',
                'varying vec3 vNormalW;',
                'varying float vHeat;',
                'void main() {',
                '    vec3 nRaw = normal;',
                '    #ifdef USE_INSTANCING',
                '        nRaw = mat3(instanceMatrix) * nRaw;',
                '        vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);',
                '    #else',
                '        vec4 worldPos = modelMatrix * vec4(position, 1.0);',
                '    #endif',
                '    vNormalW = normalize(mat3(modelMatrix) * nRaw + vec3(0.0, 0.0001, 0.0));',
                '    vHeat = aRockHeat;',
                '    gl_Position = projectionMatrix * viewMatrix * worldPos;',
                '}'
            ].join('\n'),
            fragmentShader: [
                'precision mediump float;',
                'uniform vec3 uBaseColor;',
                'uniform vec3 uEmissiveColor;',
                'varying vec3 vNormalW;',
                'varying float vHeat;',
                'void main() {',
                '    vec3 N = normalize(vNormalW);',
                '    float diff = max(dot(N, normalize(vec3(0.45, 0.80, 0.38))), 0.0);',
                '    vec3 col = uBaseColor * (0.45 + 0.85 * diff) + uEmissiveColor * vHeat;',
                '    gl_FragColor = vec4(col, 1.0);',
                '}'
            ].join('\n')
        }));
    }

    function createInstancedSpikeMat(theme) {
        return trackMat(new THREE.ShaderMaterial({
            uniforms: {
                uBaseColor: { value: new THREE.Color(theme.spikeBase) },
                uEmissiveColor: { value: new THREE.Color(theme.spikeEmissive) }
            },
            vertexShader: [
                'attribute vec2 aSpikeParams;',
                'varying vec3 vNormalW;',
                'varying vec3 vWorldPos;',
                'varying vec2 vSpikeParams;',
                'void main() {',
                '    vec3 nRaw = normal;',
                '    #ifdef USE_INSTANCING',
                '        nRaw = mat3(instanceMatrix) * nRaw;',
                '        vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);',
                '    #else',
                '        vec4 worldPos = modelMatrix * vec4(position, 1.0);',
                '    #endif',
                '    vNormalW = normalize(mat3(modelMatrix) * nRaw + vec3(0.0, 0.0001, 0.0));',
                '    vWorldPos = worldPos.xyz;',
                '    vSpikeParams = aSpikeParams;',
                '    gl_Position = projectionMatrix * viewMatrix * worldPos;',
                '}'
            ].join('\n'),
            fragmentShader: [
                'precision mediump float;',
                'uniform vec3 uBaseColor;',
                'uniform vec3 uEmissiveColor;',
                'varying vec3 vNormalW;',
                'varying vec3 vWorldPos;',
                'varying vec2 vSpikeParams;',
                'void main() {',
                '    vec3 N = normalize(vNormalW);',
                '    vec3 V = normalize(cameraPosition - vWorldPos + vec3(0.0, 0.0001, 0.0));',
                '    float diff = max(dot(N, normalize(vec3(0.42, 0.85, 0.34))), 0.0);',
                '    float fres = pow(max(0.0001, 1.0 - max(dot(N, V), 0.0)), 2.2);',
                '    vec3 col = uBaseColor * (0.48 + 0.72 * diff) + uEmissiveColor * (vSpikeParams.y * 0.72 + fres * 0.55);',
                '    float a = clamp(vSpikeParams.x, 0.0, 1.0);',
                '    if (a < 0.02) discard;',
                '    gl_FragColor = vec4(col, a);',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false
        }));
    }

    // ============================================================================
    // 6. WEB AUDIO API: DIAMOND-STEEL SLASH & INSTANT CRYSTAL SLAM FOLEY
    // ============================================================================
    function makeSatCurve(drive) {
        const samples = 256;
        const curve = new Float32Array(samples);
        const d = drive || 1.9;
        for (let i = 0; i < samples; i++) {
            const x = (i / (samples - 1)) * 2 - 1;
            const y = x * d;
            curve[i] = y / (1 + Math.abs(y));
        }
        return curve;
    }

    function resolveSfxGain() {
        if (ctx && typeof ctx.getSfxVolume === 'function') {
            const v = Number(ctx.getSfxVolume());
            if (isFinite(v)) {
                return Math.max(0, Math.min(1, v)) * 0.66;
            }
        }
        return 0.66;
    }

    function ensureAudioBuffers(ac) {
        const sr = ac.sampleRate;
        const len = Math.floor(sr * 1.3);
        if (!ac.__valoriaWhiteNoise) {
            const wb = ac.createBuffer(1, len, sr);
            const wd = wb.getChannelData(0);
            for (let i = 0; i < len; i++) wd[i] = Math.random() * 2 - 1;
            ac.__valoriaWhiteNoise = wb;
        }
        if (!ac.__valoriaPinkNoise) {
            const pb = ac.createBuffer(1, len, sr);
            const pd = pb.getChannelData(0);
            let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            for (let i = 0; i < len; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                b3 = 0.86650 * b3 + white * 0.3104856;
                b4 = 0.55000 * b4 + white * 0.5329522;
                b5 = -0.7616 * b5 - white * 0.0168980;
                pd[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
                b6 = white * 0.115926;
            }
            ac.__valoriaPinkNoise = pb;
        }
        if (!ac.__valoriaBrownNoise) {
            const bb = ac.createBuffer(1, len, sr);
            const bd = bb.getChannelData(0);
            let last = 0;
            for (let i = 0; i < len; i++) {
                const white = Math.random() * 2 - 1;
                last = (last + 0.028 * white) / 1.028;
                bd[i] = last * 3.4;
            }
            ac.__valoriaBrownNoise = bb;
        }
        if (!ac.__valoriaSatWarm) {
            ac.__valoriaSatWarm = makeSatCurve(1.9);
            ac.__valoriaSatCrunch = makeSatCurve(3.6);
        }
        if (useReverb && !ac.__valoriaIR && typeof ac.createConvolver === 'function') {
            const irLen = Math.floor(sr * 0.72);
            const ir = ac.createBuffer(2, irLen, sr);
            for (let ch = 0; ch < 2; ch++) {
                const chd = ir.getChannelData(ch);
                let lp = 0;
                for (let i = 0; i < irLen; i++) {
                    const t = i / irLen;
                    const n = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.0);
                    lp = lp + (n - lp) * (0.20 + (1 - t) * 0.44);
                    chd[i] = lp * 0.65;
                }
            }
            ac.__valoriaIR = ir;
        }
    }

    function getAudioCtx() {
        if (typeof window === 'undefined') return null;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try {
            if (!window.__valoriaAudioCtx || window.__valoriaAudioCtx.state === 'closed') {
                window.__valoriaAudioCtx = new AC();
            }
            const ac = window.__valoriaAudioCtx;
            ensureAudioBuffers(ac);
            if (!ac.__valoriaMasterV5) {
                const comp = ac.createDynamicsCompressor();
                comp.threshold.value = -13;
                comp.knee.value = 14;
                comp.ratio.value = 4.6;
                comp.attack.value = 0.003;
                comp.release.value = 0.13;
                const smooth = ac.createBiquadFilter();
                smooth.type = 'lowpass';
                smooth.frequency.value = 11000;
                const master = ac.createGain();
                master.gain.value = resolveSfxGain();
                master.connect(smooth);
                smooth.connect(comp);
                comp.connect(ac.destination);
                ac.__valoriaMasterV5 = master;
                if (useReverb && ac.__valoriaIR && typeof ac.createConvolver === 'function') {
                    const conv = ac.createConvolver();
                    conv.buffer = ac.__valoriaIR;
                    const wetHP = ac.createBiquadFilter();
                    wetHP.type = 'highpass';
                    wetHP.frequency.value = 260;
                    const wetGain = ac.createGain();
                    wetGain.gain.value = 0.28;
                    conv.connect(wetHP);
                    wetHP.connect(wetGain);
                    wetGain.connect(master);
                    ac.__valoriaWetBusV5 = conv;
                } else {
                    ac.__valoriaWetBusV5 = master;
                }
            } else {
                ac.__valoriaMasterV5.gain.value = resolveSfxGain();
            }
            if (ac.state === 'suspended') {
                const pr = ac.resume();
                if (pr && typeof pr.catch === 'function') pr.catch(function () {});
            }
            return ac;
        } catch (err) {
            return null;
        }
    }

    function connectOut(ac, node, panVal, wetAmount) {
        let dest = node;
        if (typeof ac.createStereoPanner === 'function' && Math.abs(panVal || 0) > 0.01) {
            const p = ac.createStereoPanner();
            p.pan.value = Math.max(-0.85, Math.min(0.85, panVal));
            dest.connect(p);
            dest = p;
        }
        dest.connect(ac.__valoriaMasterV5);
        if (useReverb && wetAmount > 0 && ac.__valoriaWetBusV5 && ac.__valoriaWetBusV5 !== ac.__valoriaMasterV5) {
            const send = ac.createGain();
            send.gain.value = wetAmount;
            dest.connect(send);
            send.connect(ac.__valoriaWetBusV5);
        }
    }

    function playFilteredNoise(ac, buf, fType, f0, f1, q, dur, peak, atk, delay, pan, wet, satMode) {
        if (!buf) return;
        const t0 = ac.currentTime + (delay || 0);
        const src = ac.createBufferSource();
        src.buffer = buf;
        const filter = ac.createBiquadFilter();
        filter.type = fType || 'bandpass';
        filter.Q.value = q || 1.0;
        filter.frequency.setValueAtTime(Math.max(40, f0), t0);
        if (f1 && f1 !== f0) filter.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
        const gain = ac.createGain();
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(peak, t0 + Math.min(dur * 0.65, atk || 0.004));
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        src.connect(filter);
        let tail = filter;
        if (satMode) {
            const shaper = ac.createWaveShaper();
            shaper.curve = (satMode === 'crunch') ? ac.__valoriaSatCrunch : ac.__valoriaSatWarm;
            filter.connect(shaper);
            tail = shaper;
        }
        tail.connect(gain);
        connectOut(ac, gain, pan || 0, wet || 0);
        src.start(t0, Math.random() * Math.max(0.01, buf.duration - dur - 0.05));
        src.stop(t0 + dur + 0.03);
    }

    function playDiamondSteelRing(ac, freqs, dur, peak, delay, pan, wet) {
        const buf = ac.__valoriaWhiteNoise;
        if (!buf) return;
        const t0 = ac.currentTime + (delay || 0);
        for (let i = 0; i < freqs.length; i++) {
            const f = freqs[i];
            const src = ac.createBufferSource();
            src.buffer = buf;
            const bp = ac.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(f * (1.0 + Math.random() * 0.012), t0);
            bp.Q.value = 22 + i * 8;
            const g = ac.createGain();
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.linearRampToValueAtTime(peak * Math.pow(0.76, i), t0 + 0.002);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * (i < 2 ? 1.0 : 0.72));
            src.connect(bp);
            bp.connect(g);
            connectOut(ac, g, (pan || 0) + (i % 2 === 0 ? -0.12 : 0.12), wet !== undefined ? wet : 0.45);
            src.start(t0, Math.random() * 0.4, 0.020);
        }
    }

    function playSubWeight(ac, f0, f1, dur, peak, delay, pan) {
        const t0 = ac.currentTime + (delay || 0);
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f0, t0);
        osc.frequency.exponentialRampToValueAtTime(Math.max(28, f1), t0 + dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(peak, t0 + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(g);
        connectOut(ac, g, pan || 0, 0.08);
        osc.start(t0);
        osc.stop(t0 + dur + 0.02);
    }

    let lastHitSFXMs = 0;
    let lastWhooshSFXMs = 0;
    function nowMs() {
        return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    }

    function playSwingWhooshSFX(comboIdx) {
        const tNow = nowMs();
        if (tNow - lastWhooshSFXMs < 150) return;
        lastWhooshSFXMs = tNow;
        const ac = getAudioCtx();
        if (!ac || !ac.__valoriaMasterV5 || resolveSfxGain() <= 0.001) return;
        const jit = 0.93 + Math.random() * 0.14;
        const pan = (comboIdx === 1) ? -0.26 : (comboIdx === 0 ? 0.26 : 0.0);
        const heavy = (comboIdx === 2);
        playFilteredNoise(ac, ac.__valoriaPinkNoise, 'bandpass',
            (heavy ? 360 : 560) * jit, (heavy ? 190 : 320) * jit,
            1.1, heavy ? 0.25 : 0.17, heavy ? 0.50 : 0.36, 0.036, 0, pan, 0.25, 'warm');
        playFilteredNoise(ac, ac.__valoriaWhiteNoise, 'highpass', 3800 * jit, 2200, 0.9, 0.15, 0.10, 0.018, 0.008, -pan * 0.3, 0.36, false);
    }

    function playInstantCrystalBurstSFX() {
        const ac = getAudioCtx();
        if (!ac || !ac.__valoriaMasterV5 || resolveSfxGain() <= 0.001) return;
        const jit = 0.94 + Math.random() * 0.12;
        playFilteredNoise(ac, ac.__valoriaBrownNoise, 'lowpass', 260 * jit, 48, 0.85, 0.32, 0.78, 0.003, 0, 0, 0.26, 'crunch');
        playSubWeight(ac, 82 * jit, 28, 0.22, 0.48, 0, 0);
        playDiamondSteelRing(ac, [2120 * jit, 3180 * jit, 4640 * jit, 6280 * jit], 0.48, 0.16, 0, 0, 0.58);
        const shardCount = isMobile ? 3 : 5;
        for (let k = 0; k < shardCount; k++) {
            playFilteredNoise(ac, ac.__valoriaWhiteNoise, 'bandpass',
                (2800 + k * 520) * jit, 1800, 2.2, 0.036, 0.14, 0.001, 0.02 + k * 0.042, (k % 2 === 0 ? -0.35 : 0.35), 0.38, false);
        }
    }

    function playWeaponHitSFX(type) {
        const tNow = nowMs();
        if (tNow - lastHitSFXMs < 75) return;
        lastHitSFXMs = tNow;
        const ac = getAudioCtx();
        if (!ac || !ac.__valoriaMasterV5 || resolveSfxGain() <= 0.001) return;
        const jit = 0.93 + Math.random() * 0.14;
        const isBig = (type === 'finisher' || type === 'combo3' || type === 'heavy');
        const pan = (type === 'combo2') ? 0.24 : (type === 'combo1' ? -0.20 : 0.0);

        playFilteredNoise(ac, ac.__valoriaWhiteNoise, 'bandpass', isBig ? 2800 * jit : 3200 * jit, 920, 1.3, isBig ? 0.036 : 0.024, isBig ? 0.58 : 0.46, 0.001, 0, pan, 0.20, 'crunch');
        playFilteredNoise(ac, ac.__valoriaPinkNoise, 'bandpass', isBig ? 1200 * jit : 1650 * jit, 320, 0.95, isBig ? 0.30 : 0.18, isBig ? 0.62 : 0.48, 0.004, 0.002, pan * 0.4, 0.34, 'warm');
        playSubWeight(ac, isBig ? 94 * jit : 112 * jit, 34, isBig ? 0.14 : 0.06, isBig ? 0.42 : 0.26, 0, 0);
        playDiamondSteelRing(ac, isBig ? [1960 * jit, 2940 * jit, 4280 * jit] : [2240 * jit, 3360 * jit, 4880 * jit], isBig ? 0.38 : 0.22, isBig ? 0.16 : 0.12, 0.001, pan, isBig ? 0.52 : 0.36);

        if (isBig) playInstantCrystalBurstSFX();
    }

    // ============================================================================
    // 7. GLOBAL INSTANCED VFX POOLS (Flat Draw Call <= 9 DC saat kombo menumpuk)
    // ============================================================================
    const initTheme = THEMES[activeTheme];

    // Pool 1: Slash Dark Backing (1 DC)
    const slashDarkParamsArr = new Float32Array(MAX_EFFECTS * 4);
    const slashDarkParamsAttr = new THREE.InstancedBufferAttribute(slashDarkParamsArr, 4);
    setDynamicUsage(slashDarkParamsAttr);
    geoSlashDark.setAttribute('aSlashParams', slashDarkParamsAttr);
    const slashDarkMat = createInstancedSlashDarkMat(initTheme);
    const slashDarkInst = trackInst(new THREE.InstancedMesh(geoSlashDark, slashDarkMat, MAX_EFFECTS));
    slashDarkInst.frustumCulled = false;
    slashDarkInst.renderOrder = 1;
    slashDarkInst.count = 0;
    slashDarkInst.visible = false;
    setDynamicUsage(slashDarkInst.instanceMatrix);

    // Pool 2: Slash Energy Blade + Merged 3 Razor Arcs (1 DC)
    const slashAddParamsArr = new Float32Array(MAX_EFFECTS * 4);
    const slashAddParamsAttr = new THREE.InstancedBufferAttribute(slashAddParamsArr, 4);
    setDynamicUsage(slashAddParamsAttr);
    geoSlashAddMerged.setAttribute('aSlashParams', slashAddParamsAttr);
    const slashAddMat = createInstancedSlashBladeArcsMat(initTheme);
    const slashAddInst = trackInst(new THREE.InstancedMesh(geoSlashAddMerged, slashAddMat, MAX_EFFECTS));
    slashAddInst.frustumCulled = false;
    slashAddInst.renderOrder = 2;
    slashAddInst.count = 0;
    slashAddInst.visible = false;
    setDynamicUsage(slashAddInst.instanceMatrix);

    // Pool 3: Flame Fins (1 DC)
    const slashFinsParamsArr = new Float32Array(MAX_EFFECTS * 4);
    const slashFinsParamsAttr = new THREE.InstancedBufferAttribute(slashFinsParamsArr, 4);
    setDynamicUsage(slashFinsParamsAttr);
    geoFlameFins.setAttribute('aSlashParams', slashFinsParamsAttr);
    const slashFinsMat = createInstancedFlameFinsMat(initTheme);
    const slashFinsInst = trackInst(new THREE.InstancedMesh(geoFlameFins, slashFinsMat, MAX_EFFECTS));
    slashFinsInst.frustumCulled = false;
    slashFinsInst.renderOrder = 3;
    slashFinsInst.count = 0;
    slashFinsInst.visible = false;
    setDynamicUsage(slashFinsInst.instanceMatrix);

    // Pool 4: Additive 2D Atlas Quads (flame + crossFlare + shockRing + ring2) (1 DC)
    const addQuadUvArr = new Float32Array(ADD_QUAD_CAP * 4);
    const addQuadColArr = new Float32Array(ADD_QUAD_CAP * 4);
    const addQuadUvAttr = new THREE.InstancedBufferAttribute(addQuadUvArr, 4);
    const addQuadColAttr = new THREE.InstancedBufferAttribute(addQuadColArr, 4);
    setDynamicUsage(addQuadUvAttr);
    setDynamicUsage(addQuadColAttr);
    geoAddQuad.setAttribute('aUvRect', addQuadUvAttr);
    geoAddQuad.setAttribute('aColor', addQuadColAttr);
    const addQuadMat = createAtlasParticleMat(THREE.AdditiveBlending, 1.0);
    const addQuadInst = trackInst(new THREE.InstancedMesh(geoAddQuad, addQuadMat, ADD_QUAD_CAP));
    addQuadInst.frustumCulled = false;
    addQuadInst.renderOrder = 4;
    addQuadInst.count = 0;
    addQuadInst.visible = false;
    setDynamicUsage(addQuadInst.instanceMatrix);

    // Pool 5: Normal 2D Atlas Quads - Smoke (1 DC Desktop, 0 DC Mobile)
    let normalQuadUvArr = null;
    let normalQuadColArr = null;
    let normalQuadUvAttr = null;
    let normalQuadColAttr = null;
    let normalQuadMat = null;
    let normalQuadInst = null;
    if (NORMAL_QUAD_CAP > 0) {
        normalQuadUvArr = new Float32Array(NORMAL_QUAD_CAP * 4);
        normalQuadColArr = new Float32Array(NORMAL_QUAD_CAP * 4);
        normalQuadUvAttr = new THREE.InstancedBufferAttribute(normalQuadUvArr, 4);
        normalQuadColAttr = new THREE.InstancedBufferAttribute(normalQuadColArr, 4);
        setDynamicUsage(normalQuadUvAttr);
        setDynamicUsage(normalQuadColAttr);
        geoNormalQuad.setAttribute('aUvRect', normalQuadUvAttr);
        geoNormalQuad.setAttribute('aColor', normalQuadColAttr);
        normalQuadMat = createAtlasParticleMat(THREE.NormalBlending, 1.0);
        normalQuadInst = trackInst(new THREE.InstancedMesh(geoNormalQuad, normalQuadMat, NORMAL_QUAD_CAP));
        normalQuadInst.frustumCulled = false;
        normalQuadInst.renderOrder = 3;
        normalQuadInst.count = 0;
        normalQuadInst.visible = false;
        setDynamicUsage(normalQuadInst.instanceMatrix);
    }

    // Pool 6: Spark Cross-Card Streaks dari Atlas (1 DC)
    const sparkUvArr = new Float32Array(SPARK_CAP * 4);
    const sparkColArr = new Float32Array(SPARK_CAP * 4);
    const sparkUvAttr = new THREE.InstancedBufferAttribute(sparkUvArr, 4);
    const sparkColAttr = new THREE.InstancedBufferAttribute(sparkColArr, 4);
    setDynamicUsage(sparkUvAttr);
    setDynamicUsage(sparkColAttr);
    geoSparkCross.setAttribute('aUvRect', sparkUvAttr);
    geoSparkCross.setAttribute('aColor', sparkColAttr);
    const sparkMat = createAtlasParticleMat(THREE.AdditiveBlending, 1.35);
    const sparkInst = trackInst(new THREE.InstancedMesh(geoSparkCross, sparkMat, SPARK_CAP));
    sparkInst.frustumCulled = false;
    sparkInst.renderOrder = 5;
    sparkInst.count = 0;
    sparkInst.visible = false;
    setDynamicUsage(sparkInst.instanceMatrix);

    // Pool 7: Ground Crystal Crack Decal (1 DC)
    const crackParamsArr = new Float32Array(CRACK_CAP * 2);
    const crackParamsAttr = new THREE.InstancedBufferAttribute(crackParamsArr, 2);
    setDynamicUsage(crackParamsAttr);
    geoCrackQuad.setAttribute('aCrackParams', crackParamsAttr);
    const crackMat = createInstancedCrackMat(initTheme);
    const crackInst = trackInst(new THREE.InstancedMesh(geoCrackQuad, crackMat, CRACK_CAP));
    crackInst.frustumCulled = false;
    crackInst.renderOrder = 0;
    crackInst.count = 0;
    crackInst.visible = false;
    setDynamicUsage(crackInst.instanceMatrix);

    // Pool 8: Flying Ground Rocks 3D (1 DC)
    const rockHeatArr = new Float32Array(ROCK_CAP);
    const rockHeatAttr = new THREE.InstancedBufferAttribute(rockHeatArr, 1);
    setDynamicUsage(rockHeatAttr);
    geoRock.setAttribute('aRockHeat', rockHeatAttr);
    const rockMat = createInstancedRockMat(initTheme);
    const rockInst = trackInst(new THREE.InstancedMesh(geoRock, rockMat, ROCK_CAP));
    rockInst.frustumCulled = false;
    rockInst.renderOrder = 1;
    rockInst.count = 0;
    rockInst.visible = false;
    setDynamicUsage(rockInst.instanceMatrix);

    // Pool 9: Erupting Crystal Spikes 3D (1 DC)
    const spikeParamsArr = new Float32Array(SPIKE_CAP * 2);
    const spikeParamsAttr = new THREE.InstancedBufferAttribute(spikeParamsArr, 2);
    setDynamicUsage(spikeParamsAttr);
    geoCrystalSpike.setAttribute('aSpikeParams', spikeParamsAttr);
    const spikeMat = createInstancedSpikeMat(initTheme);
    const spikeInst = trackInst(new THREE.InstancedMesh(geoCrystalSpike, spikeMat, SPIKE_CAP));
    spikeInst.frustumCulled = false;
    spikeInst.renderOrder = 2;
    spikeInst.count = 0;
    spikeInst.visible = false;
    setDynamicUsage(spikeInst.instanceMatrix);

    // ============================================================================
    // 8. SWORD TRAIL RIBBON, DYNAMIC LIGHT & SCENE POOL CONTAINER
    // ============================================================================
    const fxPoolGroup = new THREE.Group();
    fxPoolGroup.name = '__valoriaExcaliburFXPool';
    fxPoolGroup.add(crackInst);
    fxPoolGroup.add(slashDarkInst);
    fxPoolGroup.add(rockInst);
    fxPoolGroup.add(slashAddInst);
    fxPoolGroup.add(spikeInst);
    fxPoolGroup.add(slashFinsInst);
    if (normalQuadInst) fxPoolGroup.add(normalQuadInst);
    fxPoolGroup.add(addQuadInst);
    fxPoolGroup.add(sparkInst);

    const TRAIL_SAMPLES = isMobile ? 10 : 18;
    const trailPosArr = new Float32Array(TRAIL_SAMPLES * 2 * 3);
    const trailUvArr = new Float32Array(TRAIL_SAMPLES * 2 * 2);
    const trailIndices = [];
    for (let i = 0; i < TRAIL_SAMPLES; i++) {
        const u = (TRAIL_SAMPLES > 1) ? (i / (TRAIL_SAMPLES - 1)) * 0.92 : 0;
        const vOff = i * 4;
        // Vertex bawah = pangkal bilah (v=0), vertex atas = ujung bilah (v=1).
        trailUvArr[vOff] = u;
        trailUvArr[vOff + 1] = 0.0;
        trailUvArr[vOff + 2] = u;
        trailUvArr[vOff + 3] = 1.0;
        if (i < TRAIL_SAMPLES - 1) {
            const a = i * 2;
            const b = a + 1;
            const c = a + 2;
            const d = a + 3;
            trailIndices.push(a, b, c, b, d, c);
        }
    }
    const trailGeo = trackGeo(new THREE.BufferGeometry());
    const trailPosAttr = new THREE.BufferAttribute(trailPosArr, 3);
    setDynamicUsage(trailPosAttr);
    trailGeo.setAttribute('position', trailPosAttr);
    trailGeo.setAttribute('uv', new THREE.BufferAttribute(trailUvArr, 2));
    trailGeo.setIndex(trailIndices);

    const trailDarkMat = trackMat(new THREE.MeshBasicMaterial({
        color: initTheme.trailDark,
        map: texTrailRibbon || undefined,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        blending: THREE.NormalBlending,
        side: THREE.DoubleSide
    }));
    const trailGlowMat = trackMat(new THREE.MeshBasicMaterial({
        color: initTheme.trailGlow,
        map: texTrailRibbon || undefined,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
    }));

    const trailDarkMesh = new THREE.Mesh(trailGeo, trailDarkMat);
    trailDarkMesh.frustumCulled = false;
    trailDarkMesh.renderOrder = 1;
    trailDarkMesh.visible = false;

    const trailGlowMesh = new THREE.Mesh(trailGeo, trailGlowMat);
    trailGlowMesh.frustumCulled = false;
    trailGlowMesh.renderOrder = 2;
    trailGlowMesh.visible = false;

    fxPoolGroup.add(trailDarkMesh);
    fxPoolGroup.add(trailGlowMesh);

    const fxLight = (!isMobile) ? new THREE.PointLight(initTheme.lightMain, 0, 8.5, 2) : null;
    if (fxLight) {
        fxLight.castShadow = false;
        fxPoolGroup.add(fxLight);
    }

    let attachedScene = null;
    function findSceneRoot(obj) {
        let cur = obj;
        while (cur) {
            if (cur.isScene) return cur;
            if (!cur.parent) return null;
            cur = cur.parent;
        }
        return null;
    }

    function ensurePoolAttached() {
        const sc = findSceneRoot(model);
        if (!sc) return false;
        if (attachedScene === sc && fxPoolGroup.parent === sc) return true;
        if (fxPoolGroup.parent) {
            fxPoolGroup.parent.remove(fxPoolGroup);
        }
        const stale = (typeof sc.getObjectByName === 'function')
            ? sc.getObjectByName('__valoriaExcaliburFXPool')
            : null;
        if (stale && stale !== fxPoolGroup) {
            sc.remove(stale);
        }
        sc.add(fxPoolGroup);
        attachedScene = sc;
        return true;
    }
    ensurePoolAttached();

    // ============================================================================
    // 9. STATE, POOL DATA PRE-ALLOCATION & SCRATCH MATH (Zero GC per Frame)
    // ============================================================================
    const colFlameHot = new THREE.Color(initTheme.colHot);
    const colFlameMid = new THREE.Color(initTheme.colMid);
    const colFlameDark = new THREE.Color(initTheme.colDark);
    const colSmoke = new THREE.Color(initTheme.smokeColor);
    const colSparkA = new THREE.Color(initTheme.sparkA);
    const colSparkB = new THREE.Color(initTheme.sparkB);
    const colRing = new THREE.Color(initTheme.ringColor);
    const colRing2 = new THREE.Color(initTheme.ring2Color);
    const colFlash = new THREE.Color(initTheme.flashColor);
    const colLightMain = new THREE.Color(initTheme.lightMain);
    const colLightAlt = new THREE.Color(initTheme.lightAlt);

    const activeEffects = [];

    function allocPool(cap, factory) {
        const arr = new Array(cap);
        for (let i = 0; i < cap; i++) arr[i] = factory();
        return arr;
    }

    const addPool = allocPool(ADD_QUAD_CAP, function () {
        return {
            active: false, kind: 0, age: 0, life: 0.4,
            x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, drag: 3.0,
            s0: 0.2, s1: 0.8, rot: 0, rotVel: 0, alpha: 1.0,
            r0: 1, g0: 1, b0: 1, r1: 1, g1: 1, b1: 1
        };
    });
    let addCursor = 0;

    const normalPool = allocPool(NORMAL_QUAD_CAP, function () {
        return {
            active: false, age: 0, life: 0.65,
            x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, drag: 2.5,
            s0: 0.35, s1: 1.1, rot: 0, rotVel: 0, alpha: 0.45
        };
    });
    let normalCursor = 0;

    const sparkPool = allocPool(SPARK_CAP, function () {
        return {
            active: false, age: 0, life: 0.32,
            x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, drag: 1.8, grav: 9.2,
            len: 1.0, thick: 1.0
        };
    });
    let sparkCursor = 0;

    const rockPool = allocPool(ROCK_CAP, function () {
        return {
            active: false, age: 0, life: 1.2,
            x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
            rx: 0, ry: 0, rz: 0, avx: 0, avy: 0, avz: 0,
            scale: 1.0, groundY: 0, heat: 1.0, bounced: false
        };
    });
    let rockCursor = 0;

    const spikePool = allocPool(SPIKE_CAP, function () {
        return {
            active: false, age: 0, life: 1.4,
            x: 0, y: 0, z: 0, yaw: 0, tilt: 0.3,
            sx: 1.0, sy: 1.0, sz: 1.0, delay: 0
        };
    });
    let spikeCursor = 0;

    const crackPool = allocPool(CRACK_CAP, function () {
        return {
            active: false, age: 0, life: 1.55,
            x: 0, y: 0, z: 0, yaw: 0, scale: 2.5
        };
    });
    let crackCursor = 0;

    const trailBasePts = allocPool(TRAIL_SAMPLES, function () { return new THREE.Vector3(); });
    const trailTipPts = allocPool(TRAIL_SAMPLES, function () { return new THREE.Vector3(); });
    let trailInitialized = false;
    let trailOpacity = 0.0;
    const prevTipWorld = new THREE.Vector3();
    let prevTipValid = false;

    const _axisY = new THREE.Vector3(0, 1, 0);
    const _axisZ = new THREE.Vector3(0, 0, 1);
    const _ringBaseQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI * 0.5);
    const _camQuat = new THREE.Quaternion();
    const _rollQ = new THREE.Quaternion();
    const _tmpQ = new THREE.Quaternion();
    const _tmpEu = new THREE.Euler();
    const _tmpV = new THREE.Vector3();
    const _tmpV2 = new THREE.Vector3();
    const _tmpScale = new THREE.Vector3();
    const _tmpM4 = new THREE.Matrix4();
    const _tmpHitPos = new THREE.Vector3();
    const _tmpHitNormal = new THREE.Vector3();
    const _tmpDir = new THREE.Vector3();
    const _tmpTangent = new THREE.Vector3();
    const _tmpBaseW = new THREE.Vector3();
    const _tmpTipW = new THREE.Vector3();
    const _tmpLightPos = new THREE.Vector3();

    let elapsedTime = 0;
    let cachedAnimName = 'IDLE';
    let swingTimer = 0;
    let lastComboIdx = -1;
    let lastHitMs = 0;
    let lastHitX = 0;
    let lastHitY = 0;
    let lastHitZ = 0;
    let lightIntensity = 0;
    let lightLife = 0;
    let lightMaxLife = 0.35;
    let disposed = false;

    function resolveGroundY(x, z) {
        if (ctx && typeof ctx.getGroundHeight === 'function') {
            const h = Number(ctx.getGroundHeight(x, z));
            if (isFinite(h)) return h;
        }
        return 0;
    }

    function resolveCamera() {
        if (ctx && typeof ctx.getCamera === 'function') {
            const c = ctx.getCamera();
            if (c) return c;
        }
        if (ctx && ctx.camera) return ctx.camera;
        if (typeof window !== 'undefined' && window.__valoriaCamera) return window.__valoriaCamera;
        return null;
    }

    function getBladeBaseWorld(out) {
        const target = out || new THREE.Vector3();
        if (!P || !P.weaponMesh) return target.set(0, 0, 0);
        if (typeof P.weaponMesh.updateWorldMatrix === 'function') {
            P.weaponMesh.updateWorldMatrix(true, false);
        }
        return target.set(0, 0.22, 0).applyMatrix4(P.weaponMesh.matrixWorld);
    }

    function getBladeTipWorld(out) {
        const target = out || new THREE.Vector3();
        if (!P || !P.weaponMesh) return target.set(0, 0, 0);
        if (typeof P.weaponMesh.updateWorldMatrix === 'function') {
            P.weaponMesh.updateWorldMatrix(true, false);
        }
        return target.set(0, 1.24, 0).applyMatrix4(P.weaponMesh.matrixWorld);
    }

    function resetTrail() {
        trailInitialized = false;
        prevTipValid = false;
        trailOpacity = 0.0;
        trailDarkMesh.visible = false;
        trailGlowMesh.visible = false;
        trailDarkMat.opacity = 0.0;
        trailGlowMat.opacity = 0.0;
    }

    function easeOutCubic(t) {
        const k = 1 - t;
        return 1 - k * k * k;
    }

    // ============================================================================
    // 10. SPAWNER PARTIKEL, SLASH & GROUND IMPACT (Zero Allocation)
    // ============================================================================
    function nextSlot(pool, cursorVal) {
        const s = pool[cursorVal];
        return { slot: s, next: (cursorVal + 1) % pool.length };
    }

    function spawnAddQuad(kind, x, y, z, vx, vy, vz, drag, life, s0, s1, rot, rotVel, alpha, c0, c1) {
        if (ADD_QUAD_CAP <= 0) return;
        const pick = nextSlot(addPool, addCursor);
        addCursor = pick.next;
        const p = pick.slot;
        p.active = true;
        p.kind = kind;
        p.age = 0;
        p.life = life;
        p.x = x; p.y = y; p.z = z;
        p.vx = vx; p.vy = vy; p.vz = vz;
        p.drag = drag;
        p.s0 = s0; p.s1 = s1;
        p.rot = rot; p.rotVel = rotVel;
        p.alpha = alpha;
        p.r0 = c0.r; p.g0 = c0.g; p.b0 = c0.b;
        p.r1 = c1.r; p.g1 = c1.g; p.b1 = c1.b;
    }

    function spawnNormalSmoke(x, y, z, vx, vy, vz, drag, life, s0, s1, rot, rotVel, alpha) {
        if (NORMAL_QUAD_CAP <= 0) return;
        const pick = nextSlot(normalPool, normalCursor);
        normalCursor = pick.next;
        const p = pick.slot;
        p.active = true;
        p.age = 0;
        p.life = life;
        p.x = x; p.y = y; p.z = z;
        p.vx = vx; p.vy = vy; p.vz = vz;
        p.drag = drag;
        p.s0 = s0; p.s1 = s1;
        p.rot = rot; p.rotVel = rotVel;
        p.alpha = alpha;
    }

    function spawnSpark(x, y, z, vx, vy, vz, drag, grav, life, len, thick) {
        if (SPARK_CAP <= 0) return;
        const pick = nextSlot(sparkPool, sparkCursor);
        sparkCursor = pick.next;
        const p = pick.slot;
        p.active = true;
        p.age = 0;
        p.life = life;
        p.x = x; p.y = y; p.z = z;
        p.vx = vx; p.vy = vy; p.vz = vz;
        p.drag = drag;
        p.grav = grav;
        p.len = len;
        p.thick = thick;
    }

    function spawnRock(x, y, z, vx, vy, vz, scale, groundY, life) {
        if (ROCK_CAP <= 0) return;
        const pick = nextSlot(rockPool, rockCursor);
        rockCursor = pick.next;
        const r = pick.slot;
        r.active = true;
        r.age = 0;
        r.life = life;
        r.x = x; r.y = y; r.z = z;
        r.vx = vx; r.vy = vy; r.vz = vz;
        r.rx = Math.random() * Math.PI * 2;
        r.ry = Math.random() * Math.PI * 2;
        r.rz = Math.random() * Math.PI * 2;
        r.avx = (Math.random() - 0.5) * 14;
        r.avy = (Math.random() - 0.5) * 14;
        r.avz = (Math.random() - 0.5) * 14;
        r.scale = scale;
        r.groundY = groundY;
        r.heat = 1.15;
        r.bounced = false;
    }

    function spawnSpike(x, y, z, yaw, tilt, sx, sy, sz, delay, life) {
        if (SPIKE_CAP <= 0) return;
        const pick = nextSlot(spikePool, spikeCursor);
        spikeCursor = pick.next;
        const sp = pick.slot;
        sp.active = true;
        sp.age = 0;
        sp.life = life;
        sp.x = x; sp.y = y; sp.z = z;
        sp.yaw = yaw;
        sp.tilt = tilt;
        sp.sx = sx; sp.sy = sy; sp.sz = sz;
        sp.delay = delay;
    }

    function spawnCrack(x, y, z, yaw, scale, life) {
        if (CRACK_CAP <= 0) return;
        const pick = nextSlot(crackPool, crackCursor);
        crackCursor = pick.next;
        const cr = pick.slot;
        cr.active = true;
        cr.age = 0;
        cr.life = life;
        cr.x = x; cr.y = y; cr.z = z;
        cr.yaw = yaw;
        cr.scale = scale;
    }

    function spawnArcStations(ef, spawnSmokeOnly) {
        const total = ef.stationTotal;
        const sparkPer = isMobile ? 1 : (ef.isFinisher ? 3 : 2);
        const radius = (INNER_R + OUTER_R) * 0.52 * ef.scale;

        for (let i = 0; i < total; i++) {
            const u = (total > 1) ? (i / (total - 1)) : 0.5;
            const ang = ARC_START + (ARC_END - ARC_START) * u;
            _tmpV.set(Math.cos(ang) * radius, 0.02, Math.sin(ang) * radius);
            if (ef.flipZ) _tmpV.z = -_tmpV.z;
            _tmpV.applyQuaternion(ef.quat);
            const px = ef.pos.x + _tmpV.x;
            const py = ef.pos.y + _tmpV.y;
            const pz = ef.pos.z + _tmpV.z;

            _tmpTangent.set(-Math.sin(ang), 0, Math.cos(ang));
            if (ef.flipZ) _tmpTangent.z = -_tmpTangent.z;
            _tmpTangent.applyQuaternion(ef.quat).normalize();

            if (spawnSmokeOnly) {
                const spdS = 0.6 + Math.random() * 0.9;
                spawnNormalSmoke(
                    px + (Math.random() - 0.5) * 0.14,
                    py + (Math.random() - 0.5) * 0.12,
                    pz + (Math.random() - 0.5) * 0.14,
                    _tmpTangent.x * spdS + (Math.random() - 0.5) * 0.4,
                    0.35 + Math.random() * 0.48,
                    _tmpTangent.z * spdS + (Math.random() - 0.5) * 0.4,
                    2.8,
                    0.52 + Math.random() * 0.30,
                    ef.isFinisher ? 0.48 : 0.34,
                    ef.isFinisher ? 1.45 : 1.05,
                    Math.random() * Math.PI * 2,
                    (Math.random() - 0.5) * 1.8,
                    ef.isFinisher ? 0.46 : 0.36
                );
            } else {
                const spdF = 0.8 + Math.random() * 1.3;
                spawnAddQuad(
                    0,
                    px, py, pz,
                    _tmpTangent.x * spdF + (Math.random() - 0.5) * 0.5,
                    0.2 + Math.random() * 0.55,
                    _tmpTangent.z * spdF + (Math.random() - 0.5) * 0.5,
                    3.2,
                    (ef.isFinisher ? 0.38 : 0.30) + Math.random() * 0.14,
                    ef.isFinisher ? 0.32 : 0.24,
                    ef.isFinisher ? 0.95 : 0.72,
                    Math.random() * Math.PI * 2,
                    (Math.random() - 0.5) * 4.0,
                    ef.isFinisher ? 0.82 : 0.68,
                    colFlameHot,
                    colFlameMid
                );

                for (let k = 0; k < sparkPer; k++) {
                    const spread = 2.8 + Math.random() * 3.6;
                    spawnSpark(
                        px, py, pz,
                        _tmpTangent.x * spread + (Math.random() - 0.5) * 2.4,
                        1.0 + Math.random() * 3.2,
                        _tmpTangent.z * spread + (Math.random() - 0.5) * 2.4,
                        1.6,
                        9.6,
                        0.26 + Math.random() * 0.24,
                        (ef.isFinisher ? 1.35 : 1.0) + Math.random() * 0.55,
                        (ef.isFinisher ? 1.2 : 0.95) + Math.random() * 0.35
                    );
                }
            }
        }
    }

    function spawnGroundImpact(ef) {
        const gy = ef.groundY;
        const cx = ef.pos.x;
        const cz = ef.pos.z;

        spawnCrack(cx, gy + 0.025, cz, Math.random() * Math.PI * 2, isMobile ? 2.55 : 3.25, 1.55);

        // Gelombang kejut ring pertama (datar XZ).
        spawnAddQuad(
            2,
            cx, gy + 0.07, cz,
            0, 0, 0, 0,
            0.46,
            0.45, isMobile ? 3.2 : 4.2,
            Math.random() * Math.PI * 2, 0.8,
            0.95,
            colRing, colFlameDark
        );

        // Batu terpental 3D (InstancedMesh).
        for (let i = 0; i < ROCK_PER_FINISHER; i++) {
            const ang = (i / ROCK_PER_FINISHER) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
            const rOff = 0.20 + Math.random() * 0.85;
            const spdH = 1.6 + Math.random() * 4.4;
            const spdV = 3.2 + Math.random() * 5.0;
            spawnRock(
                cx + Math.cos(ang) * rOff,
                gy + 0.06,
                cz + Math.sin(ang) * rOff,
                Math.cos(ang) * spdH,
                spdV,
                Math.sin(ang) * spdH,
                0.70 + Math.random() * 1.45,
                gy,
                0.95 + Math.random() * 0.55
            );
        }

        // Duri kristal menyembul dari retakan tanah (InstancedMesh).
        for (let i = 0; i < SPIKE_PER_FINISHER; i++) {
            const ang = (i / SPIKE_PER_FINISHER) * Math.PI * 2 + (Math.random() - 0.5) * 0.30;
            const dist = 0.55 + Math.random() * 1.15;
            spawnSpike(
                cx + Math.cos(ang) * dist,
                gy - 0.04,
                cz + Math.sin(ang) * dist,
                -ang + Math.PI * 0.5,
                0.18 + Math.random() * 0.38,
                0.72 + Math.random() * 0.72,
                0.85 + Math.random() * 1.25,
                0.72 + Math.random() * 0.72,
                Math.random() * 0.08,
                1.32 + Math.random() * 0.22
            );
        }
    }

    function normalizeCombo(comboType) {
        if (typeof comboType === 'number' && isFinite(comboType)) {
            const ci = Math.max(0, Math.min(2, Math.floor(comboType)));
            return { idx: ci, isFinisher: ci === 2, sfxType: ci === 2 ? 'finisher' : (ci === 1 ? 'combo2' : 'combo1') };
        }
        if (typeof comboType === 'string') {
            const k = comboType.toLowerCase();
            if (k === 'finisher' || k === 'combo3' || k === 'heavy') {
                return { idx: 2, isFinisher: true, sfxType: 'finisher' };
            }
            if (k === 'combo2') return { idx: 1, isFinisher: false, sfxType: 'combo2' };
            if (k === 'combo1') return { idx: 0, isFinisher: false, sfxType: 'combo1' };
        }
        const nextIdx = (lastComboIdx + 1) % 3;
        return {
            idx: nextIdx,
            isFinisher: nextIdx === 2,
            sfxType: nextIdx === 2 ? 'finisher' : (nextIdx === 1 ? 'combo2' : 'combo1')
        };
    }

    function triggerSwing(comboIdx) {
        if (disposed) return;
        const ci = (typeof comboIdx === 'number' && isFinite(comboIdx))
            ? Math.max(0, Math.min(2, Math.floor(comboIdx)))
            : ((lastComboIdx + 1) % 3);
        lastComboIdx = ci;
        swingTimer = (ci === 2) ? 0.56 : 0.40;
        playSwingWhooshSFX(ci);
    }

    function triggerHit(hitPos, hitNormal, comboType) {
        if (disposed) return;
        ensurePoolAttached();

        const info = normalizeCombo(comboType);
        lastComboIdx = info.idx;

        if (hitPos && typeof hitPos.x === 'number') {
            _tmpHitPos.set(hitPos.x, hitPos.y || 0, hitPos.z || 0);
        } else {
            getBladeTipWorld(_tmpHitPos);
        }

        // Guard anti double-trigger pada frame & titik yang identik.
        const tNow = nowMs();
        const dxH = _tmpHitPos.x - lastHitX;
        const dyH = _tmpHitPos.y - lastHitY;
        const dzH = _tmpHitPos.z - lastHitZ;
        if (tNow - lastHitMs < 18 && (dxH * dxH + dyH * dyH + dzH * dzH) < 0.04) {
            return;
        }
        lastHitMs = tNow;
        lastHitX = _tmpHitPos.x;
        lastHitY = _tmpHitPos.y;
        lastHitZ = _tmpHitPos.z;

        if (hitNormal && typeof hitNormal.x === 'number') {
            _tmpHitNormal.set(hitNormal.x, hitNormal.y || 0, hitNormal.z || 0);
        } else {
            _tmpHitNormal.set(0, 0, -1);
        }
        if (_tmpHitNormal.lengthSq() < 1e-6) {
            _tmpHitNormal.set(0, 0, -1);
        } else {
            _tmpHitNormal.normalize();
        }

        _tmpDir.set(-_tmpHitNormal.x, 0, -_tmpHitNormal.z);
        if (_tmpDir.lengthSq() < 1e-5) {
            _tmpDir.set(0, 0, 1);
        } else {
            _tmpDir.normalize();
        }

        const yaw = Math.atan2(-_tmpDir.z, _tmpDir.x);
        const rx = (info.idx === 0) ? 0.24 : (info.idx === 1 ? -0.22 : 0.14);
        const rz = (info.idx === 0) ? -0.34 : (info.idx === 1 ? 0.36 : 0.06);
        _tmpEu.set(rx, yaw, rz, 'YXZ');
        const efQuat = new THREE.Quaternion().setFromEuler(_tmpEu);

        // Batasi jumlah efek aktif sesuai MAX_EFFECTS agar slot instancing tetap aman.
        if (activeEffects.length >= MAX_EFFECTS) {
            activeEffects.shift();
        }

        const isFin = info.isFinisher;
        const gy = resolveGroundY(_tmpHitPos.x, _tmpHitPos.z);
        const ef = {
            age: 0,
            life: isFin ? 1.55 : 0.68,
            slashDur: isFin ? 0.58 : 0.68,
            isFinisher: isFin,
            comboIdx: info.idx,
            pos: _tmpHitPos.clone(),
            quat: efQuat,
            scale: isFin ? 1.34 : 1.05,
            flipZ: (info.idx === 1),
            stationTotal: isMobile ? (isFin ? 8 : 6) : (isFin ? 16 : 11),
            groundY: gy,
            delayedSpawned: false
        };
        activeEffects.push(ef);

        // Kilatan cross-flare di pusat tebasan.
        spawnAddQuad(
            1,
            ef.pos.x, ef.pos.y, ef.pos.z,
            0, 0, 0, 0,
            isFin ? 0.28 : 0.19,
            isFin ? 0.55 : 0.38, isFin ? 2.85 : 1.78,
            Math.random() * Math.PI, (Math.random() - 0.5) * 1.4,
            1.0,
            colFlash, colFlameHot
        );

        spawnArcStations(ef, false);
        if (isFin) {
            spawnGroundImpact(ef);
        }

        if (fxLight) {
            _tmpLightPos.set(ef.pos.x, Math.max(gy + 0.35, ef.pos.y), ef.pos.z);
            fxLight.position.copy(_tmpLightPos);
            fxLight.color.copy(isFin ? colLightAlt : colLightMain);
            lightMaxLife = isFin ? 0.52 : 0.26;
            lightLife = lightMaxLife;
            lightIntensity = isFin ? 5.6 : 3.2;
            fxLight.intensity = lightIntensity;
        }

        swingTimer = Math.max(swingTimer, isFin ? 0.44 : 0.28);
        playWeaponHitSFX(info.sfxType);
    }

    function setTheme(themeName) {
        if (!THEMES[themeName]) return;
        activeTheme = themeName;
        const th = THEMES[themeName];

        auraMat.color.set(th.bladeAura);
        moteColA.set(th.moteA);
        moteColB.set(th.moteB);
        if (motesInst) {
            for (let i = 0; i < MOTE_COUNT; i++) {
                motesInst.setColorAt(i, (i % 2 === 0) ? moteColA : moteColB);
            }
            if (motesInst.instanceColor) motesInst.instanceColor.needsUpdate = true;
        }

        trailGlowMat.color.set(th.trailGlow);
        trailDarkMat.color.set(th.trailDark);

        slashDarkMat.uniforms.uColDark.value.set(th.colDark);
        slashAddMat.uniforms.uColDark.value.set(th.colDark);
        slashAddMat.uniforms.uColMid.value.set(th.colMid);
        slashAddMat.uniforms.uColHot.value.set(th.colHot);
        slashAddMat.uniforms.uColEdge.value.set(th.colEdge);

        slashFinsMat.uniforms.uColDark.value.set(th.colDark);
        slashFinsMat.uniforms.uColMid.value.set(th.colMid);
        slashFinsMat.uniforms.uColHot.value.set(th.colHot);
        slashFinsMat.uniforms.uColEdge.value.set(th.colEdge);

        crackMat.uniforms.uColDark.value.set(th.colDark);
        crackMat.uniforms.uColMid.value.set(th.colMid);
        crackMat.uniforms.uColHot.value.set(th.colHot);
        crackMat.uniforms.uColEdge.value.set(th.colEdge);

        rockMat.uniforms.uBaseColor.value.set(th.rockBase);
        rockMat.uniforms.uEmissiveColor.value.set(th.rockEmissive);
        spikeMat.uniforms.uBaseColor.value.set(th.spikeBase);
        spikeMat.uniforms.uEmissiveColor.value.set(th.spikeEmissive);

        colFlameHot.set(th.colHot);
        colFlameMid.set(th.colMid);
        colFlameDark.set(th.colDark);
        colSmoke.set(th.smokeColor);
        colSparkA.set(th.sparkA);
        colSparkB.set(th.sparkB);
        colRing.set(th.ringColor);
        colRing2.set(th.ring2Color);
        colFlash.set(th.flashColor);
        colLightMain.set(th.lightMain);
        colLightAlt.set(th.lightAlt);
    }

    function setAnimState(animName) {
        if (typeof animName === 'string' && animName.length > 0) {
            cachedAnimName = animName.toUpperCase();
        } else {
            cachedAnimName = 'IDLE';
        }
    }

    // ============================================================================
    // 11. UPDATE LOOP (Sinkronisasi InstancedMesh GPU Buffers + Trail + Motes)
    // ============================================================================
    function updateTrailAndLocalFX(dt) {
        if (swingTimer > 0) {
            swingTimer = Math.max(0, swingTimer - dt);
        }

        // Denyut aura bilah pedang.
        auraMat.opacity = 0.14 + 0.055 * Math.sin(elapsedTime * 3.8) + (swingTimer > 0 ? 0.14 : 0);

        // Orbit motes di 1 InstancedMesh.
        if (motesInst && localFXGroup.visible) {
            for (let i = 0; i < MOTE_COUNT; i++) {
                const md = moteData[i];
                const ang = md.phase + elapsedTime * md.speed;
                const yBob = Math.sin(elapsedTime * 2.4 + md.phase) * 0.07;
                const pulse = 0.72 + 0.42 * Math.abs(Math.sin(elapsedTime * 3.1 + md.phase));
                _tmpV.set(Math.cos(ang) * md.radius, md.baseY + yBob, Math.sin(ang) * md.radius);
                _tmpEu.set(ang * 0.7, ang, 0);
                _tmpQ.setFromEuler(_tmpEu);
                _tmpScale.set(pulse, pulse * 1.25, pulse);
                _tmpM4.compose(_tmpV, _tmpQ, _tmpScale);
                motesInst.setMatrixAt(i, _tmpM4);
            }
            motesInst.instanceMatrix.needsUpdate = true;
        }

        if (!P || !P.weaponMesh || !P.weaponMesh.visible || dt <= 0.0001) {
            resetTrail();
            return;
        }

        getBladeBaseWorld(_tmpBaseW);
        getBladeTipWorld(_tmpTipW);

        let speed = 0;
        if (prevTipValid) {
            const dist = _tmpTipW.distanceTo(prevTipWorld);
            if (dist > 3.5) {
                // Cegah pita tertarik saat karakter teleportasi.
                trailInitialized = false;
                speed = 0;
            } else {
                speed = dist / dt;
            }
        }
        prevTipWorld.copy(_tmpTipW);
        prevTipValid = true;

        const isAttack = (cachedAnimName === 'ATTACK') || (swingTimer > 0);
        const speedThreshold = isAttack ? 2.3 : 4.6;
        const targetOpacity = (speed > speedThreshold || swingTimer > 0.05) ? 1.0 : 0.0;
        const lerpRate = (targetOpacity > trailOpacity) ? 16.0 : 7.5;
        trailOpacity += (targetOpacity - trailOpacity) * Math.min(1, dt * lerpRate);

        if (!trailInitialized) {
            for (let i = 0; i < TRAIL_SAMPLES; i++) {
                trailBasePts[i].copy(_tmpBaseW);
                trailTipPts[i].copy(_tmpTipW);
            }
            trailInitialized = true;
        } else {
            for (let i = 0; i < TRAIL_SAMPLES - 1; i++) {
                trailBasePts[i].copy(trailBasePts[i + 1]);
                trailTipPts[i].copy(trailTipPts[i + 1]);
            }
            trailBasePts[TRAIL_SAMPLES - 1].copy(_tmpBaseW);
            trailTipPts[TRAIL_SAMPLES - 1].copy(_tmpTipW);
        }

        if (trailOpacity < 0.015) {
            trailDarkMesh.visible = false;
            trailGlowMesh.visible = false;
            return;
        }

        for (let i = 0; i < TRAIL_SAMPLES; i++) {
            const o = i * 6;
            const bp = trailBasePts[i];
            const tp = trailTipPts[i];
            trailPosArr[o] = bp.x;
            trailPosArr[o + 1] = bp.y;
            trailPosArr[o + 2] = bp.z;
            trailPosArr[o + 3] = tp.x;
            trailPosArr[o + 4] = tp.y;
            trailPosArr[o + 5] = tp.z;
        }
        trailPosAttr.needsUpdate = true;
        trailDarkMat.opacity = trailOpacity * 0.54;
        trailGlowMat.opacity = trailOpacity * 0.92;
        trailDarkMesh.visible = true;
        trailGlowMesh.visible = true;
    }

    function update(dtRaw, animNameOverride) {
        if (disposed) return;
        const dt = Math.min(0.05, Math.max(0, Number(dtRaw) || 0));
        elapsedTime += dt;

        if (typeof animNameOverride === 'string' && animNameOverride.length > 0) {
            setAnimState(animNameOverride);
        } else if (ctx && typeof ctx.getAnimState === 'function') {
            const st = ctx.getAnimState();
            if (typeof st === 'string' && st.length > 0) setAnimState(st);
        }

        ensurePoolAttached();
        updateTrailAndLocalFX(dt);

        const cam = resolveCamera();
        if (cam && typeof cam.getWorldQuaternion === 'function') {
            cam.getWorldQuaternion(_camQuat);
        } else {
            _camQuat.identity();
        }

        // 1) Update efek slash aktif (Pool 1, 2, 3).
        let slashCount = 0;
        for (let i = activeEffects.length - 1; i >= 0; i--) {
            const ef = activeEffects[i];
            ef.age += dt;

            // Spawn asap & gelombang kejut kedua setelah delay 0.035 detik.
            if (!ef.delayedSpawned && ef.age >= 0.035) {
                ef.delayedSpawned = true;
                if (!isMobile && NORMAL_QUAD_CAP > 0) {
                    spawnArcStations(ef, true);
                }
                if (ef.isFinisher) {
                    spawnAddQuad(
                        2,
                        ef.pos.x, ef.groundY + 0.10, ef.pos.z,
                        0, 0, 0, 0,
                        0.40,
                        0.32, isMobile ? 2.45 : 3.15,
                        Math.random() * Math.PI * 2, -0.6,
                        0.88,
                        colRing2, colFlameMid
                    );
                }
            }

            if (ef.age < ef.slashDur && slashCount < MAX_EFFECTS) {
                const u = ef.age / ef.slashDur;
                const uHead = Math.min(1.16, easeOutCubic(Math.min(1, u / 0.24)) * 1.16);
                const uTail = (u < 0.22) ? -0.18 : (-0.18 + ((u - 0.22) / 0.78) * 1.28);
                const uErosion = 0.06 + Math.pow(u, 1.35) * 0.92;
                const sc = ef.scale * (1.0 + u * 0.09);

                _tmpScale.set(sc, sc, ef.flipZ ? -sc : sc);
                _tmpM4.compose(ef.pos, ef.quat, _tmpScale);

                slashDarkInst.setMatrixAt(slashCount, _tmpM4);
                slashAddInst.setMatrixAt(slashCount, _tmpM4);
                slashFinsInst.setMatrixAt(slashCount, _tmpM4);

                const pOff = slashCount * 4;
                slashDarkParamsArr[pOff] = uHead;
                slashDarkParamsArr[pOff + 1] = uTail;
                slashDarkParamsArr[pOff + 2] = uErosion;
                slashDarkParamsArr[pOff + 3] = ef.age;

                slashAddParamsArr[pOff] = uHead;
                slashAddParamsArr[pOff + 1] = uTail;
                slashAddParamsArr[pOff + 2] = uErosion;
                slashAddParamsArr[pOff + 3] = ef.age;

                slashFinsParamsArr[pOff] = uHead;
                slashFinsParamsArr[pOff + 1] = uTail;
                slashFinsParamsArr[pOff + 2] = uErosion;
                slashFinsParamsArr[pOff + 3] = ef.age;

                slashCount++;
            }

            if (ef.age >= ef.life) {
                activeEffects.splice(i, 1);
            }
        }

        slashDarkInst.count = slashCount;
        slashAddInst.count = slashCount;
        slashFinsInst.count = slashCount;
        slashDarkInst.visible = slashCount > 0;
        slashAddInst.visible = slashCount > 0;
        slashFinsInst.visible = slashCount > 0;
        if (slashCount > 0) {
            slashDarkInst.instanceMatrix.needsUpdate = true;
            slashAddInst.instanceMatrix.needsUpdate = true;
            slashFinsInst.instanceMatrix.needsUpdate = true;
            slashDarkParamsAttr.needsUpdate = true;
            slashAddParamsAttr.needsUpdate = true;
            slashFinsParamsAttr.needsUpdate = true;
        }

        // 2) Update Additive 2D Atlas Quads: flame / crossFlare / shockRing (Pool 4).
        let addCount = 0;
        for (let i = 0; i < ADD_QUAD_CAP; i++) {
            const p = addPool[i];
            if (!p.active) continue;
            p.age += dt;
            if (p.age >= p.life) {
                p.active = false;
                continue;
            }
            const t = p.age / p.life;
            const damp = Math.exp(-p.drag * dt);
            p.vx *= damp; p.vy *= damp; p.vz *= damp;
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
            p.rot += p.rotVel * dt;

            const sz = p.s0 + (p.s1 - p.s0) * easeOutCubic(t);
            const fadeIn = (p.kind === 1) ? 1.0 : Math.min(1.0, t / 0.14);
            const fadeOut = Math.pow(1.0 - t, (p.kind === 2) ? 1.45 : 1.75);
            const a = p.alpha * fadeIn * fadeOut;

            _tmpV.set(p.x, p.y, p.z);
            if (p.kind === 2) {
                _rollQ.setFromAxisAngle(_axisZ, p.rot);
                _tmpQ.copy(_ringBaseQ).multiply(_rollQ);
            } else {
                _rollQ.setFromAxisAngle(_axisZ, p.rot);
                _tmpQ.copy(_camQuat).multiply(_rollQ);
            }
            _tmpScale.set(sz, sz, 1);
            _tmpM4.compose(_tmpV, _tmpQ, _tmpScale);
            addQuadInst.setMatrixAt(addCount, _tmpM4);

            const uvRect = (p.kind === 2) ? ATLAS_UV.ring : (p.kind === 1 ? ATLAS_UV.flare : ATLAS_UV.flame);
            const off = addCount * 4;
            addQuadUvArr[off] = uvRect[0];
            addQuadUvArr[off + 1] = uvRect[1];
            addQuadUvArr[off + 2] = uvRect[2];
            addQuadUvArr[off + 3] = uvRect[3];

            addQuadColArr[off] = p.r0 + (p.r1 - p.r0) * t;
            addQuadColArr[off + 1] = p.g0 + (p.g1 - p.g0) * t;
            addQuadColArr[off + 2] = p.b0 + (p.b1 - p.b0) * t;
            addQuadColArr[off + 3] = a;
            addCount++;
        }
        addQuadInst.count = addCount;
        addQuadInst.visible = addCount > 0;
        if (addCount > 0) {
            addQuadInst.instanceMatrix.needsUpdate = true;
            addQuadUvAttr.needsUpdate = true;
            addQuadColAttr.needsUpdate = true;
        }

        // 3) Update Normal 2D Atlas Quads: smoke (Pool 5 - desktop).
        if (normalQuadInst) {
            let normCount = 0;
            const uvSmoke = ATLAS_UV.smoke;
            for (let i = 0; i < NORMAL_QUAD_CAP; i++) {
                const p = normalPool[i];
                if (!p.active) continue;
                p.age += dt;
                if (p.age >= p.life) {
                    p.active = false;
                    continue;
                }
                const t = p.age / p.life;
                const damp = Math.exp(-p.drag * dt);
                p.vx *= damp; p.vy *= damp; p.vz *= damp;
                p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
                p.rot += p.rotVel * dt;

                const sz = p.s0 + (p.s1 - p.s0) * easeOutCubic(t);
                const a = p.alpha * Math.min(1.0, t / 0.18) * Math.pow(1.0 - t, 1.35);

                _tmpV.set(p.x, p.y, p.z);
                _rollQ.setFromAxisAngle(_axisZ, p.rot);
                _tmpQ.copy(_camQuat).multiply(_rollQ);
                _tmpScale.set(sz, sz, 1);
                _tmpM4.compose(_tmpV, _tmpQ, _tmpScale);
                normalQuadInst.setMatrixAt(normCount, _tmpM4);

                const off = normCount * 4;
                normalQuadUvArr[off] = uvSmoke[0];
                normalQuadUvArr[off + 1] = uvSmoke[1];
                normalQuadUvArr[off + 2] = uvSmoke[2];
                normalQuadUvArr[off + 3] = uvSmoke[3];

                normalQuadColArr[off] = colSmoke.r;
                normalQuadColArr[off + 1] = colSmoke.g;
                normalQuadColArr[off + 2] = colSmoke.b;
                normalQuadColArr[off + 3] = a;
                normCount++;
            }
            normalQuadInst.count = normCount;
            normalQuadInst.visible = normCount > 0;
            if (normCount > 0) {
                normalQuadInst.instanceMatrix.needsUpdate = true;
                normalQuadUvAttr.needsUpdate = true;
                normalQuadColAttr.needsUpdate = true;
            }
        }

        // 4) Update Cross-Card Sparks (Pool 6).
        let sparkCount = 0;
        const uvSpark = ATLAS_UV.spark;
        for (let i = 0; i < SPARK_CAP; i++) {
            const p = sparkPool[i];
            if (!p.active) continue;
            p.age += dt;
            if (p.age >= p.life) {
                p.active = false;
                continue;
            }
            const t = p.age / p.life;
            const damp = Math.exp(-p.drag * dt);
            p.vx *= damp;
            p.vy = p.vy * damp - p.grav * dt;
            p.vz *= damp;
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;

            _tmpV2.set(p.vx, p.vy, p.vz);
            const spd = _tmpV2.length();
            if (spd > 0.001) {
                _tmpV2.multiplyScalar(1 / spd);
                _tmpQ.setFromUnitVectors(_axisY, _tmpV2);
            } else {
                _tmpQ.identity();
            }

            const stretch = p.len * (0.55 + Math.min(2.2, spd * 0.24)) * (1.0 - t * 0.35);
            const thick = p.thick * (1.0 - t * 0.55);
            _tmpV.set(p.x, p.y, p.z);
            _tmpScale.set(thick, stretch, thick);
            _tmpM4.compose(_tmpV, _tmpQ, _tmpScale);
            sparkInst.setMatrixAt(sparkCount, _tmpM4);

            const off = sparkCount * 4;
            sparkUvArr[off] = uvSpark[0];
            sparkUvArr[off + 1] = uvSpark[1];
            sparkUvArr[off + 2] = uvSpark[2];
            sparkUvArr[off + 3] = uvSpark[3];

            sparkColArr[off] = colSparkA.r + (colSparkB.r - colSparkA.r) * t;
            sparkColArr[off + 1] = colSparkA.g + (colSparkB.g - colSparkA.g) * t;
            sparkColArr[off + 2] = colSparkA.b + (colSparkB.b - colSparkA.b) * t;
            sparkColArr[off + 3] = Math.pow(1.0 - t, 1.25);
            sparkCount++;
        }
        sparkInst.count = sparkCount;
        sparkInst.visible = sparkCount > 0;
        if (sparkCount > 0) {
            sparkInst.instanceMatrix.needsUpdate = true;
            sparkUvAttr.needsUpdate = true;
            sparkColAttr.needsUpdate = true;
        }

        // 5) Update Ground Crack Decals (Pool 7).
        let crackCount = 0;
        for (let i = 0; i < CRACK_CAP; i++) {
            const cr = crackPool[i];
            if (!cr.active) continue;
            cr.age += dt;
            if (cr.age >= cr.life) {
                cr.active = false;
                continue;
            }
            const t = cr.age / cr.life;
            const pop = easeOutCubic(Math.min(1.0, cr.age / 0.09));
            const sc = cr.scale * (0.35 + 0.65 * pop);
            const uCool = Math.min(1.0, t * 1.15);
            const uAlpha = (t < 0.55) ? 1.0 : Math.max(0.0, 1.0 - (t - 0.55) / 0.45);

            _tmpV.set(cr.x, cr.y, cr.z);
            _rollQ.setFromAxisAngle(_axisZ, cr.yaw);
            _tmpQ.copy(_ringBaseQ).multiply(_rollQ);
            _tmpScale.set(sc, sc, 1);
            _tmpM4.compose(_tmpV, _tmpQ, _tmpScale);
            crackInst.setMatrixAt(crackCount, _tmpM4);

            const off = crackCount * 2;
            crackParamsArr[off] = uCool;
            crackParamsArr[off + 1] = uAlpha;
            crackCount++;
        }
        crackInst.count = crackCount;
        crackInst.visible = crackCount > 0;
        if (crackCount > 0) {
            crackInst.instanceMatrix.needsUpdate = true;
            crackParamsAttr.needsUpdate = true;
        }

        // 6) Update Flying Rocks 3D (Pool 8).
        let rockCount = 0;
        for (let i = 0; i < ROCK_CAP; i++) {
            const r = rockPool[i];
            if (!r.active) continue;
            r.age += dt;
            if (r.age >= r.life) {
                r.active = false;
                continue;
            }
            const t = r.age / r.life;
            r.vy -= 14.8 * dt;
            r.x += r.vx * dt;
            r.y += r.vy * dt;
            r.z += r.vz * dt;
            const floorY = r.groundY + 0.045 * r.scale;
            if (r.y < floorY) {
                r.y = floorY;
                if (!r.bounced) {
                    r.vy = Math.abs(r.vy) * 0.36;
                    r.vx *= 0.62;
                    r.vz *= 0.62;
                    r.avx *= 0.55;
                    r.avy *= 0.55;
                    r.avz *= 0.55;
                    r.bounced = true;
                } else {
                    r.vy = 0;
                    r.vx *= 0.80;
                    r.vz *= 0.80;
                }
            }
            r.rx += r.avx * dt;
            r.ry += r.avy * dt;
            r.rz += r.avz * dt;
            r.heat = Math.max(0.0, r.heat - dt * 1.35);
            const shrink = (t < 0.72) ? 1.0 : Math.max(0.0, 1.0 - (t - 0.72) / 0.28);

            _tmpV.set(r.x, r.y, r.z);
            _tmpEu.set(r.rx, r.ry, r.rz);
            _tmpQ.setFromEuler(_tmpEu);
            _tmpScale.set(r.scale * shrink, r.scale * shrink * 0.82, r.scale * shrink);
            _tmpM4.compose(_tmpV, _tmpQ, _tmpScale);
            rockInst.setMatrixAt(rockCount, _tmpM4);
            rockHeatArr[rockCount] = r.heat;
            rockCount++;
        }
        rockInst.count = rockCount;
        rockInst.visible = rockCount > 0;
        if (rockCount > 0) {
            rockInst.instanceMatrix.needsUpdate = true;
            rockHeatAttr.needsUpdate = true;
        }

        // 7) Update Erupting Crystal Spikes 3D (Pool 9).
        let spikeCount = 0;
        for (let i = 0; i < SPIKE_CAP; i++) {
            const sp = spikePool[i];
            if (!sp.active) continue;
            sp.age += dt;
            if (sp.age >= sp.life) {
                sp.active = false;
                continue;
            }
            if (sp.age < sp.delay) continue;

            const localAge = sp.age - sp.delay;
            const localDur = Math.max(0.1, sp.life - sp.delay);
            const t = localAge / localDur;

            const rise = (localAge < 0.11) ? easeOutCubic(localAge / 0.11) : 1.0;
            const sink = (t > 0.65) ? ((t - 0.65) / 0.35) : 0.0;
            const scaleY = sp.sy * Math.max(0.01, rise * (1.0 - sink * 0.38));
            const alpha = (t < 0.55) ? 0.92 : Math.max(0.0, 0.92 * (1.0 - (t - 0.55) / 0.45));
            const glow = Math.max(0.12, (1.0 - t) * 1.15);

            _tmpV.set(sp.x, sp.y - sink * 0.22, sp.z);
            _tmpEu.set(sp.tilt, sp.yaw, 0, 'YXZ');
            _tmpQ.setFromEuler(_tmpEu);
            _tmpScale.set(sp.sx, scaleY, sp.sz);
            _tmpM4.compose(_tmpV, _tmpQ, _tmpScale);
            spikeInst.setMatrixAt(spikeCount, _tmpM4);

            const off = spikeCount * 2;
            spikeParamsArr[off] = alpha;
            spikeParamsArr[off + 1] = glow;
            spikeCount++;
        }
        spikeInst.count = spikeCount;
        spikeInst.visible = spikeCount > 0;
        if (spikeCount > 0) {
            spikeInst.instanceMatrix.needsUpdate = true;
            spikeParamsAttr.needsUpdate = true;
        }

        // 8) Redupkan PointLight dinamis.
        if (fxLight && lightLife > 0) {
            lightLife = Math.max(0, lightLife - dt);
            const ratio = lightMaxLife > 0 ? (lightLife / lightMaxLife) : 0;
            fxLight.intensity = lightIntensity * ratio * ratio;
        } else if (fxLight && fxLight.intensity !== 0) {
            fxLight.intensity = 0;
        }
    }

    function disposeFX() {
        if (disposed) return;
        disposed = true;
        activeEffects.length = 0;
        resetTrail();

        if (fxPoolGroup.parent) {
            fxPoolGroup.parent.remove(fxPoolGroup);
        }
        if (localFXGroup.parent) {
            localFXGroup.parent.remove(localFXGroup);
        }
        attachedScene = null;

        for (let i = 0; i < instancedMeshes.length; i++) {
            const im = instancedMeshes[i];
            if (im && typeof im.dispose === 'function') {
                try { im.dispose(); } catch (err) {}
            }
        }
        for (let i = 0; i < sharedGeometries.length; i++) {
            try { sharedGeometries[i].dispose(); } catch (err) {}
        }
        for (let i = 0; i < sharedMaterials.length; i++) {
            try { sharedMaterials[i].dispose(); } catch (err) {}
        }
        for (let i = 0; i < sharedTextures.length; i++) {
            try { sharedTextures[i].dispose(); } catch (err) {}
        }

        instancedMeshes.length = 0;
        sharedGeometries.length = 0;
        sharedMaterials.length = 0;
        sharedTextures.length = 0;

        if (model && model.userData) {
            if (model.userData._excaliburFXDispose === disposeFX) {
                model.userData._excaliburFXDispose = null;
            }
            if (model.userData._excaliburAPI === api) {
                model.userData._excaliburAPI = null;
            }
        }
    }

    // ============================================================================
    // 12. REGISTRASI LIFECYCLE & API BRIDGE
    // ============================================================================
    const api = {
        update: update,
        setAnimState: setAnimState,
        triggerSwing: triggerSwing,
        triggerHit: triggerHit,
        setTheme: setTheme,
        getBladeTipWorld: getBladeTipWorld,
        getStats: function () {
            return {
                theme: activeTheme,
                activeEffects: activeEffects.length,
                slashDC: slashDarkInst.visible ? 3 : 0,
                addQuadCount: addQuadInst.count,
                normalQuadCount: normalQuadInst ? normalQuadInst.count : 0,
                sparkCount: sparkInst.count,
                crackCount: crackInst.count,
                rockCount: rockInst.count,
                spikeCount: spikeInst.count,
                trailVisible: trailGlowMesh.visible
            };
        },
        dispose: disposeFX
    };

    if (model && model.userData) {
        model.userData._excaliburFXDispose = disposeFX;
        model.userData._excaliburAPI = api;
    }

    if (ctx) {
        if (typeof ctx.onUpdate === 'function') ctx.onUpdate(update);
        if (typeof ctx.onAnim === 'function') ctx.onAnim(setAnimState);
        if (typeof ctx.onSwing === 'function') ctx.onSwing(triggerSwing);
        if (typeof ctx.onHit === 'function') ctx.onHit(triggerHit);
        if (typeof ctx.onTheme === 'function') ctx.onTheme(setTheme);
        if (typeof ctx.onDispose === 'function') ctx.onDispose(disposeFX);
    }

    return api;
}