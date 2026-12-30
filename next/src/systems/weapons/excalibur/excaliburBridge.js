// Jalur Path: next/src/systems/weapons/excalibur/excaliburBridge.js
// Status: FILE BARU

/**
 * Jembatan integrasi skrip senjata Excalibur ke sistem game utama Valoria.
 * Modul ini menyediakan kontrak konteks (ctx) resmi, meneruskan status perangkat
 * dan volume SFX, serta menyinkronkan animasi, combat, dan pembersihan memori.
 */

import * as THREE from 'three';

/**
 * Membuat pengendali senjata Excalibur yang terhubung dengan karakter, kamera, dan terrain game.
 *
 * @param {Object} params Parameter konfigurasi integrasi senjata.
 * @param {THREE.Object3D} params.characterModel Objek akar (root) model karakter pemain.
 * @param {THREE.Object3D} params.weaponSocket Node induk tangan kanan tempat mesh Excalibur dipasang.
 * @param {THREE.PerspectiveCamera} params.camera Kamera aktif pada scene game utama.
 * @param {THREE.Object3D} [params.originalWeaponMesh] Mesh senjata bawaan yang disembunyikan (harus berbeda dari weaponSocket).
 * @param {Function} [params.getGroundHeight] Fungsi opsional (x, z) => ketinggian permukaan tanah.
 * @param {Function} [params.getSfxVolume] Fungsi opsional () => volume SFX dalam rentang 0 sampai 1.
 * @param {boolean} [params.isMobile] Penanda mode perangkat seluler untuk penghematan beban GPU/CPU.
 * @returns {Object} Pengendali senjata dengan antarmuka ctx, model, finalizeSetup, setAnimState, triggerSwing, triggerHit, update, setTheme, dan dispose.
 */
export function createExcaliburGameBridge(params) {
    const characterModel = params.characterModel;
    const weaponSocket = params.weaponSocket;
    const camera = params.camera;
    const originalWeaponMesh = params.originalWeaponMesh || null;
    const getGroundHeight = (typeof params.getGroundHeight === 'function')
        ? params.getGroundHeight
        : function () { return 0.0; };
    const getSfxVolume = (typeof params.getSfxVolume === 'function')
        ? params.getSfxVolume
        : function () { return 1.0; };
    const isMobile = Boolean(params.isMobile);

    if (!characterModel || !weaponSocket) {
        throw new Error('createExcaliburGameBridge memerlukan characterModel dan weaponSocket.');
    }

    if (!characterModel.userData) {
        characterModel.userData = {};
    }
    if (!characterModel.userData.parts) {
        characterModel.userData.parts = {};
    }
    characterModel.userData.parts.weaponMesh = weaponSocket;
    characterModel.userData._camera = camera;

    const updateCallbacks = [];
    const disposeCallbacks = [];
    const hitCallbacks = [];
    const createdParts = [];

    let weaponAPI = null;
    let currentAnim = 'IDLE';

    const ctx = {
        camera: camera,
        currentAnim: currentAnim,
        isMobile: isMobile,
        getSfxVolume: getSfxVolume,

        /**
         * Menyembunyikan mesh senjata bawaan tanpa menyembunyikan node induk weaponSocket.
         */
        hideOriginal: function () {
            if (originalWeaponMesh && originalWeaponMesh !== weaponSocket) {
                originalWeaponMesh.visible = false;
            }
        },

        /**
         * Membuat material PBR standar sebagai basis untuk dikonfigurasi oleh modul senjata.
         *
         * @param {string|number} hex Warna dasar material.
         * @param {Object} [opts] Opsi roughness, metalness, dan double-sided rendering.
         * @returns {THREE.MeshStandardMaterial} Material baru.
         */
        getMat: function (hex, opts) {
            const options = opts || {};
            return new THREE.MeshStandardMaterial({
                color: hex,
                roughness: (typeof options.rough === 'number') ? options.rough : 0.4,
                metalness: (typeof options.metal === 'number') ? options.metal : 0.5,
                side: options.double ? THREE.DoubleSide : THREE.FrontSide
            });
        },

        /**
         * Menambahkan komponen geometri senjata ke node induk yang ditentukan.
         *
         * @param {THREE.Object3D} parent Node induk tempat mesh ditempelkan.
         * @param {THREE.BufferGeometry} geo Geometri mesh.
         * @param {THREE.Material} mat Material mesh.
         * @param {number} x Posisi sumbu X.
         * @param {number} y Posisi sumbu Y.
         * @param {number} z Posisi sumbu Z.
         * @param {number} rx Rotasi sumbu X dalam radian.
         * @param {number} ry Rotasi sumbu Y dalam radian.
         * @param {number} rz Rotasi sumbu Z dalam radian.
         * @returns {THREE.Mesh} Mesh yang telah ditambahkan.
         */
        addPart: function (parent, geo, mat, x, y, z, rx, ry, rz) {
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.set(x || 0, y || 0, z || 0);
            mesh.rotation.set(rx || 0, ry || 0, rz || 0);
            mesh.castShadow = !isMobile;
            mesh.receiveShadow = false;
            parent.add(mesh);
            createdParts.push(mesh);
            return mesh;
        },

        onUpdate: function (fn) {
            if (typeof fn === 'function') {
                updateCallbacks.push(fn);
            }
        },

        onDispose: function (fn) {
            if (typeof fn === 'function') {
                disposeCallbacks.push(fn);
            }
        },

        onHit: function (fn) {
            if (typeof fn === 'function') {
                hitCallbacks.push(fn);
            }
        },

        onEnemyHit: function (fn) {
            if (typeof fn === 'function') {
                hitCallbacks.push(fn);
            }
        },

        onAttackHit: function (fn) {
            if (typeof fn === 'function') {
                hitCallbacks.push(fn);
            }
        }
    };

    return {
        ctx: ctx,
        model: characterModel,

        /**
         * Mengaitkan API senjata setelah initExcaliburWeapon selesai dieksekusi.
         *
         * @param {string} [themeName] Tema awal ('diamond_blue', 'fire_cinder', atau 'void_violet').
         */
        finalizeSetup: function (themeName) {
            if (characterModel.userData && characterModel.userData.weaponFX) {
                weaponAPI = characterModel.userData.weaponFX;
                if (themeName && typeof weaponAPI.setTheme === 'function') {
                    weaponAPI.setTheme(themeName);
                }
            }
        },

        /**
         * Memperbarui status animasi aktif karakter dari state machine game.
         *
         * @param {string} animName Nama animasi ('IDLE', 'WALK', 'RUN', 'ATTACK', dan lainnya).
         */
        setAnimState: function (animName) {
            if (typeof animName === 'string' && animName.length > 0) {
                currentAnim = animName.toUpperCase();
                ctx.currentAnim = currentAnim;
            }
        },

        /**
         * Memicu suara ayunan dan kilatan bilah saat fase serangan dimulai.
         *
         * @param {number} comboIndex Indeks kombo (0 = tebasan 1, 1 = tebasan 2, 2 = finisher).
         */
        triggerSwing: function (comboIndex) {
            if (weaponAPI && typeof weaponAPI.triggerSwing === 'function') {
                weaponAPI.triggerSwing(comboIndex);
            }
        },

        /**
         * Memicu VFX tebasan, ledakan tanah, dan audio benturan secara presisi dari sistem combat.
         *
         * @param {THREE.Vector3} hitPos Posisi dunia titik benturan.
         * @param {Object} [options] Detail benturan (comboIndex, type, hitNormal, swingDir, scale, floorY, silent).
         */
        triggerHit: function (hitPos, options) {
            const opts = options || {};
            const px = hitPos ? hitPos.x : 0;
            const pz = hitPos ? hitPos.z : 0;
            const floorY = (typeof opts.floorY === 'number')
                ? opts.floorY
                : getGroundHeight(px, pz);

            const payload = {
                type: opts.type || (opts.comboIndex === 2 ? 'finisher' : (opts.comboIndex === 1 ? 'combo2' : 'combo1')),
                comboIndex: (typeof opts.comboIndex === 'number') ? opts.comboIndex : 0,
                hitNormal: opts.hitNormal || null,
                swingDir: opts.swingDir || null,
                scale: (typeof opts.scale === 'number') ? opts.scale : 1.0,
                floorY: floorY,
                silent: Boolean(opts.silent)
            };

            if (weaponAPI && typeof weaponAPI.triggerHit === 'function') {
                weaponAPI.triggerHit(hitPos, payload);
                return;
            }

            for (let i = 0; i < hitCallbacks.length; i++) {
                hitCallbacks[i](hitPos, payload);
            }
        },

        /**
         * Memperbarui simulasi VFX dan pita trail senjata.
         * Wajib dipanggil setelah update animasi tulang karakter dan updateMatrixWorld(true).
         *
         * @param {number} dt Selisih waktu antar frame dalam detik.
         */
        update: function (dt) {
            for (let i = 0; i < updateCallbacks.length; i++) {
                updateCallbacks[i](dt);
            }
        },

        /**
         * Mengubah tema warna energi senjata saat permainan berjalan.
         *
         * @param {string} themeName Nama tema ('diamond_blue', 'fire_cinder', atau 'void_violet').
         */
        setTheme: function (themeName) {
            if (weaponAPI && typeof weaponAPI.setTheme === 'function') {
                weaponAPI.setTheme(themeName);
            }
        },

        /**
         * Mengaktifkan atau menonaktifkan efek visual senjata.
         *
         * @param {boolean} enabled Status aktif efek visual.
         */
        setEnabled: function (enabled) {
            if (weaponAPI && typeof weaponAPI.setEnabled === 'function') {
                weaponAPI.setEnabled(enabled);
            }
        },

        /**
         * Membersihkan seluruh resource senjata, efek aktif, dan menampilkan kembali senjata bawaan.
         */
        dispose: function () {
            for (let i = 0; i < disposeCallbacks.length; i++) {
                disposeCallbacks[i]();
            }
            for (let i = 0; i < createdParts.length; i++) {
                const part = createdParts[i];
                if (part && part.parent) {
                    part.parent.remove(part);
                }
            }
            createdParts.length = 0;
            updateCallbacks.length = 0;
            disposeCallbacks.length = 0;
            hitCallbacks.length = 0;
            if (originalWeaponMesh && originalWeaponMesh !== weaponSocket) {
                originalWeaponMesh.visible = true;
            }
            weaponAPI = null;
        }
    };
}