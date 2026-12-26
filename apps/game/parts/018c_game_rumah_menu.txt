        _toggleNearbyHouse() {
          const playerPos = this.player.position;
          let nearest = null, nearestDist = 3.0;
          for (const house of this.world.houses) {
            const d = Math.hypot(playerPos.x - house.doorWorldPosition.x, playerPos.z - house.doorWorldPosition.z);
            if (d < nearestDist) { nearest = house; nearestDist = d; }
          }
          if (!nearest) return false;

          nearest.doorOpen = !nearest.doorOpen;
          nearest.doorPivot.rotation.y = nearest.doorOpen ? -Math.PI * 0.48 : 0;
          const idx = this.world.obstacles.indexOf(nearest.doorObstacle);
          if (nearest.doorOpen && idx >= 0) this.world.obstacles.splice(idx, 1);
          else if (!nearest.doorOpen && idx < 0) this.world.obstacles.push(nearest.doorObstacle);
          UI.showToast(nearest.doorOpen ? 'Pintu dibuka' : 'Pintu ditutup');
          return true;
        }

        _updateHouseInteriors() {
          const p = this.player.position;
          for (const house of this.world.houses) {
            const local = house.root.worldToLocal(new THREE.Vector3(p.x, p.y, p.z));
            const inside = Math.abs(local.x) < house.width * 0.5 - 0.34 &&
              Math.abs(local.z) < house.depth * 0.5 - 0.34 &&
              local.y > -0.2 && local.y < house.wallH + 0.4;
            // Atap disembunyikan saat pemain berada di dalam agar interior terlihat.
            house.roofGroup.visible = !inside;
            if (inside) this.player.insideHouse = house;
            else if (this.player.insideHouse === house) this.player.insideHouse = null;
          }
        }

        startGame() {
          SoundEngine.unlock();
          this.state = 'playing';
          document.getElementById('start-screen').classList.add('hidden');
          document.getElementById('hud').classList.add('active');
          if (this._isTouchDevice()) document.getElementById('touch-controls').classList.add('enabled');
          UI.showToast('Selamat datang di Desa Valoria!');
        }

        toggleDebug() {
          this.debugOpen = !this.debugOpen;
          document.getElementById('debug-panel').classList.toggle('visible', this.debugOpen);
          document.getElementById('btn-f3').classList.toggle('active', this.debugOpen);
        }

        openShop() {
          if (!this.activeShop) return;
          if (document.pointerLockElement === this.canvas) document.exitPointerLock();
          this.state = 'shop';
          this.input.keys.clear();
          this.input.block = false;
          UI.renderShop(this.player, (w) => this._handleShopWeapon(w), (r) => this._handleShopResource(r), this.activeShop);
          document.getElementById('shop-modal').classList.add('open');
        }

        closeShop() {
          document.getElementById('shop-modal').classList.remove('open');
          this.state = 'playing';
          UI.renderWeaponBar(this.player, (slot) => this._selectWeaponSlot(slot));
          UI.updateHUD(this.player, this.enemyMgr);
        }

