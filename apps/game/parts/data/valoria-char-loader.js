/**
 * Modul Loader untuk Aset Karakter Biner (window.__VB)
 * Mengonversi data biner Base64 dari 005_DATA_jangan_dibuka.js
 * menjadi THREE.SkinnedMesh lengkap dengan hierarki tulang (Skeleton).
 *
 * Kompatibel dengan Three.js r128 ke atas.
 */
(function (global) {
    'use strict';

    /**
     * Mendekode string Base64 menjadi Uint8Array.
     * @param {string} base64 - String Base64 mentah.
     * @returns {Uint8Array}
     */
    function decodeBase64ToBytes(base64) {
        const binaryString = window.atob(base64);
        const length = binaryString.length;
        const bytes = new Uint8Array(length);
        for (let i = 0; i < length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes;
    }

    /**
     * Memecah buffer biner menjadi typed array berdasarkan ukuran byte di vb.sizes.
     * @param {ArrayBuffer} buffer - Buffer biner hasil dekode Base64.
     * @param {Object} sizes - Objek ukuran byte dari window.__VB.sizes.
     * @returns {Object} Kumpulan TypedArray (pos, nor, uv, jt, wt, bi, li).
     */
    function sliceBinaryBuffers(buffer, sizes) {
        let offset = 0;

        const takeBytes = function (byteLength) {
            const slice = buffer.slice(offset, offset + byteLength);
            offset += byteLength;
            return slice;
        };

        const pos = new Float32Array(takeBytes(sizes.pos));
        const norRaw = new Int8Array(takeBytes(sizes.nor));
        const uv = new Float32Array(takeBytes(sizes.uv));
        const jt = new Uint8Array(takeBytes(sizes.jt));
        const wtRaw = new Uint8Array(takeBytes(sizes.wt));
        const bi = new Uint16Array(takeBytes(sizes.bi));
        const li = sizes.li ? new Uint16Array(takeBytes(sizes.li)) : new Uint16Array(0);

        // Normalisasi data Int8 menjadi Float32 (-1.0 hingga 1.0)
        const nor = new Float32Array(norRaw.length);
        for (let i = 0; i < norRaw.length; i++) {
            nor[i] = Math.max(-1.0, norRaw[i] / 127.0);
        }

        // Normalisasi bobot tulang (weights) Uint8 menjadi Float32 (0.0 hingga 1.0)
        const wt = new Float32Array(wtRaw.length);
        for (let i = 0; i < wtRaw.length; i++) {
            wt[i] = wtRaw[i] / 255.0;
        }

        return { pos, nor, uv, jt, wt, bi, li };
    }

    /**
     * Membangun hierarki THREE.Bone dan THREE.Skeleton dari data tulang window.__VB.bones.
     * @param {Array} boneDefs - Array definisi tulang.
     * @returns {{ skeleton: THREE.Skeleton, rootBone: THREE.Bone, boneMap: Object }}
     */
    function buildSkeleton(boneDefs) {
        const bones = [];
        const boneMap = {};

        for (let i = 0; i < boneDefs.length; i++) {
            const def = boneDefs[i];
            const bone = new THREE.Bone();
            bone.name = def.n || def.name || ('Bone_' + i);

            // Mendukung format posisi [x, y, z] atau objek {x, y, z}
            if (Array.isArray(def.p)) {
                bone.position.set(def.p[0], def.p[1], def.p[2]);
            } else if (def.pos) {
                bone.position.set(def.pos[0], def.pos[1], def.pos[2]);
            }

            // Mendukung format rotasi quaternion [x, y, z, w]
            if (Array.isArray(def.q)) {
                bone.quaternion.set(def.q[0], def.q[1], def.q[2], def.q[3]);
            } else if (def.rot) {
                bone.quaternion.set(def.rot[0], def.rot[1], def.rot[2], def.rot[3]);
            }

            // Mendukung format skala [x, y, z]
            if (Array.isArray(def.s)) {
                bone.scale.set(def.s[0], def.s[1], def.s[2]);
            }

            bones.push(bone);
            boneMap[bone.name] = bone;
        }

        // Menyusun relasi parent-child antar tulang
        let rootBone = bones[0] || null;
        for (let i = 0; i < boneDefs.length; i++) {
            const def = boneDefs[i];
            const parentIndex = (typeof def.parent === 'number')
                ? def.parent
                : (typeof def.pi === 'number' ? def.pi : -1);

            if (parentIndex >= 0 && bones[parentIndex]) {
                bones[parentIndex].add(bones[i]);
            } else if (bones[i].name === '_rootJoint') {
                rootBone = bones[i];
            }
        }

        const skeleton = new THREE.Skeleton(bones);
        return { skeleton, rootBone, boneMap };
    }

    /**
     * Fungsi utama untuk memuat window.__VB menjadi objek karakter Three.js siap pakai.
     * @param {Object} [options] - Opsi material dan tampilan.
     * @returns {Object} Objek berisi mesh, wireframe, skeleton, boneMap, eyeAnchors, dan group.
     */
    function loadValoriaBaseCharacter(options) {
        const opts = Object.assign({
            color: 0xd9c2a3,
            roughness: 0.72,
            metalness: 0.05,
            showWireframe: false,
            wireframeColor: 0x1a1a1a,
            castShadow: true,
            receiveShadow: true,
            material: null
        }, options || {});

        if (!global.__VB) {
            throw new Error('Data window.__VB tidak ditemukan. Pastikan 005_DATA_jangan_dibuka.js sudah dimuat terlebih dahulu.');
        }

        const vb = global.__VB;
        const meta = vb.meta || {};
        const rawBytes = decodeBase64ToBytes(vb.bin);
        const arrays = sliceBinaryBuffers(rawBytes.buffer, vb.sizes);

        // Pembuatan BufferGeometry karakter
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(arrays.pos, 3));
        geometry.setAttribute('normal', new THREE.BufferAttribute(arrays.nor, 3));
        geometry.setAttribute('uv', new THREE.BufferAttribute(arrays.uv, 2));
        geometry.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(arrays.jt, 4));
        geometry.setAttribute('skinWeight', new THREE.BufferAttribute(arrays.wt, 4));
        geometry.setIndex(new THREE.BufferAttribute(arrays.bi, 1));
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();

        // Pembuatan material karakter
        const material = opts.material || new THREE.MeshStandardMaterial({
            color: opts.color,
            roughness: opts.roughness,
            metalness: opts.metalness,
            skinning: true
        });

        // Pembuatan kerangka dan SkinnedMesh
        const { skeleton, rootBone, boneMap } = buildSkeleton(vb.bones || []);
        const mesh = new THREE.SkinnedMesh(geometry, material);
        mesh.name = 'ValoriaBaseCharacterMesh';
        mesh.castShadow = opts.castShadow;
        mesh.receiveShadow = opts.receiveShadow;

        if (rootBone) {
            mesh.add(rootBone);
        }
        mesh.bind(skeleton);

        // Opsional: Wireframe overlay jika diaktifkan
        let wireframe = null;
        if (opts.showWireframe && arrays.li.length > 0) {
            const lineGeo = new THREE.BufferGeometry();
            lineGeo.setAttribute('position', new THREE.BufferAttribute(arrays.pos, 3));
            lineGeo.setIndex(new THREE.BufferAttribute(arrays.li, 1));
            const lineMat = new THREE.LineBasicMaterial({
                color: opts.wireframeColor,
                transparent: true,
                opacity: 0.35
            });
            wireframe = new THREE.LineSegments(lineGeo, lineMat);
            wireframe.name = 'ValoriaBaseWireframe';
        }

        // Grouping utama karakter
        const group = new THREE.Group();
        group.name = 'ValoriaBaseCharacterGroup';
        group.add(mesh);
        if (wireframe) {
            group.add(wireframe);
        }

        // Anchor mata berdasarkan metadata
        const eyeAnchors = {
            eyeL: Array.isArray(meta.eyeL) ? new THREE.Vector3(meta.eyeL[0], meta.eyeL[1], meta.eyeL[2]) : null,
            eyeR: Array.isArray(meta.eyeR) ? new THREE.Vector3(meta.eyeR[0], meta.eyeR[1], meta.eyeR[2]) : null,
            radius: typeof meta.eyeR_r === 'number' ? meta.eyeR_r : 0.0156
        };

        return {
            group,
            mesh,
            wireframe,
            skeleton,
            rootBone,
            boneMap,
            eyeAnchors,
            meta
        };
    }

    global.ValoriaCharLoader = {
        load: loadValoriaBaseCharacter
    };
})(window);
</script>