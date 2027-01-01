      /* =======================================================================
         8. GameLoop, Input Handling, Wardrobe & State Machine
         ======================================================================= */
      class ValoriaGame {
        constructor() {
          this.canvas = document.getElementById('game-canvas');
          this.worldOverlay = document.getElementById('world-overlay');

          this.world = new WorldRenderer(this.canvas);
          this.player = new PlayerController(this.world.scene, this.world.camera, this.world.obstacles);
          this.enemyMgr = new EnemyManager(this.world.scene, this.worldOverlay);
          this.enemyMgr.obstacles = this.world.obstacles;

          this.state = 'title';
          this.debugOpen = false;
          this.lastFrameMs = performance.now();
          this.elapsedTime = 0;
          this.fpsSmooth = 60;
          this.fpsUpdateAccum = 0;
          this.rafId = 0;

          this.input = { moveX: 0, moveZ: 0, sprint: false, block: false, keys: new Set(), dragging: false, lastX: 0, lastY: 0, dragMoved: 0 };
          this.touchState = { joyId: null, joyStartX: 0, joyStartY: 0, joyX: 0, joyY: 0, camId: null, camLastX: 0, camLastY: 0 };
          this.activeShop = null;
          this.pendingAttack = null; this.hitStopTimer = 0; this.cameraShake = 0; this._saveTimer = 0;
          window.__valoriaGame = this;
          this._loadProgress();

          this._bindEvents();
          UI.renderWeaponBar(this.player, (slot) => this._selectWeaponSlot(slot));
          UI.updateHUD(this.player, this.enemyMgr);

          [['ico-hp','heart'],['ico-st','bolt'],['ico-hu','bread'],['ico-th','drop']].forEach((x) => { document.getElementById(x[0]).innerHTML = IC[x[1]]; });
          this.rafId = requestAnimationFrame((now) => this._loop(now));
        }

        _saveProgress() {
          try { const teks = JSON.stringify({ gold: this.player.gold, ownedWeapons: [...this.player.ownedWeapons], equippedWeaponId: this.player.equippedWeaponId, inv: this.player.inv, armor: this.player.armor, studioParts: this.player.studioParts, shieldPurchases: this.player.shieldPurchases, ownedShields: this.player.ownedShields, equippedShieldId: this.player.equippedShieldId, shieldHp: this.player.shieldHp, kills: this.player.kills, weaponLevels: this.player.weaponLevels, hp: this.player.hp, maxHp: this.player.maxHp }); if (teks === this._simpanTerakhir) return; localStorage.setItem('valoria_progress_v1', teks); this._simpanTerakhir = teks; } catch (err) { /* storage may be disabled */ }
        }

        _loadProgress() {
          try {
            const raw = localStorage.getItem('valoria_progress_v1'); if (!raw) return;
            const data = JSON.parse(raw); if (!data || typeof data !== 'object') return;
            const p = this.player;
            if (Number.isFinite(data.gold)) p.gold = Math.max(0, data.gold);
            if (Array.isArray(data.ownedWeapons)) data.ownedWeapons.forEach((id) => { if (typeof id === 'string') p.ownedWeapons.add(id); }); // senjata katalog baru terbaca setelah ini
            if (Array.isArray(data.ownedShields)) p.ownedShields = data.ownedShields.slice();
            p.equippedShieldId = data.equippedShieldId || null; p.shieldHp = Number(data.shieldHp) || 0;
            p.senjataTertunda = data.equippedWeaponId;
            if (data.inv && typeof data.inv === 'object') Object.keys(p.inv).forEach((k) => { if (Number.isFinite(data.inv[k])) p.inv[k] = Math.max(0, data.inv[k]); });
            if (data.armor && typeof data.armor === 'object') Object.assign(p.armor, data.armor);
            if (data.studioParts && typeof data.studioParts === 'object') p.studioParts = Object.assign({}, data.studioParts);
            if (Number.isFinite(data.shieldPurchases)) p.shieldPurchases = clamp(data.shieldPurchases, 0, 3);
            if (Number.isFinite(data.kills)) p.kills = Math.max(0, data.kills);
            if (data.weaponLevels) Object.assign(p.weaponLevels, data.weaponLevels);
            if (Number.isFinite(data.maxHp)) p.maxHp = Math.max(CONFIG.player.initialHp, data.maxHp);
            if (Number.isFinite(data.hp)) p.hp = clamp(data.hp, 1, p.maxHp);
            LowPolyFactory.applyModularArmor(p.rig, p.armor);
            if (data.equippedWeaponId && p.ownedWeapons.has(data.equippedWeaponId)) p.equipWeapon(data.equippedWeaponId, true);
          } catch (err) { console.warn('Progress Valoria gagal dimuat:', err); }
        }

        _isTouchDevice() { return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 900; }

