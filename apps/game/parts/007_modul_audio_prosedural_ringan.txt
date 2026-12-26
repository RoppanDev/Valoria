      /* =======================================================================
         MODUL AUDIO PROSEDURAL RINGAN
         ======================================================================= */
      const SoundEngine = {
        ctx: null,
        muted: false,
        masterVolume: 0.7,
        init() {
          if (this.ctx) return;
          try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = new AudioCtx();
          } catch (err) {
            this.ctx = null;
          }
        },
        unlock() {
          this.init();
          if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(function () {});
          }
        },
        playTone(freqStart, freqEnd, duration, type, gainPeak) {
          if (this.muted || !this.ctx) return;
          try {
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type || 'triangle';
            osc.frequency.setValueAtTime(safeNumber(freqStart, 300), now);
            osc.frequency.exponentialRampToValueAtTime(Math.max(40, safeNumber(freqEnd, 120)), now + duration);
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(safeNumber(gainPeak, 0.08) * this.masterVolume, now + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + duration + 0.02);
          } catch (err) {}
        },
        swing(pitchScale = 1) { this.playTone(340 * pitchScale, 110 * pitchScale, 0.14, 'sawtooth', 0.055); },
        hit() { this.playTone(170, 58, 0.12, 'square', 0.07); },
        enemyDie() { this.playTone(260, 72, 0.28, 'triangle', 0.085); },
        coin() {
          this.playTone(980, 1320, 0.11, 'sine', 0.065);
          setTimeout(() => this.playTone(1320, 1660, 0.14, 'sine', 0.055), 65);
        },
        buy() {
          this.playTone(540, 810, 0.12, 'triangle', 0.075);
          setTimeout(() => this.playTone(810, 1080, 0.18, 'triangle', 0.07), 85);
        },
        heal() { this.playTone(420, 840, 0.28, 'sine', 0.075); },
        hurt() { this.playTone(150, 62, 0.18, 'sawtooth', 0.085); },
        block() {
          this.playTone(290, 120, 0.12, 'triangle', 0.09);
          this.playTone(620, 310, 0.09, 'square', 0.045);
        },
        parry() {
          this.playTone(880, 1480, 0.16, 'triangle', 0.095);
          setTimeout(() => this.playTone(1320, 1980, 0.22, 'sine', 0.08), 45);
        },
        guardBreak() {
          this.playTone(185, 52, 0.34, 'sawtooth', 0.105);
          this.playTone(95, 42, 0.3, 'square', 0.06);
        },
        jump() { this.playTone(210, 440, 0.12, 'sine', 0.055); },
        land() { this.playTone(130, 56, 0.08, 'triangle', 0.045); },
        equip() { this.playTone(480, 620, 0.09, 'triangle', 0.05); },
        error() { this.playTone(180, 120, 0.14, 'square', 0.05); }
      };
      ['swing','hit','hurt','block','parry','guardBreak','jump','land','equip'].forEach(n => { SoundEngine[n] = function () {}; }); // suara karakter hanya dari studio

      const SHADER_UNIFORMS = {
        uTime: { value: 0 },
        uSunDir: { value: new THREE.Vector3(36, 52, 28).normalize() }
      };

      const ic = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">${d}</svg>`;
      const IC = {
        heart: ic('<path d="M12 21s-8-5.2-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.8-8 11-8 11z"/>'),
        bolt: ic('<path d="M13 2L4 14h6l-1 8 9-12h-6z"/>'),
        bread: ic('<path d="M3 14a9 6 0 0118 0v4H3z"/>'),
        drop: ic('<path d="M12 2s7 7.5 7 12a7 7 0 01-14 0c0-4.5 7-12 7-12z"/>'),
        flask: ic('<path d="M9 2h6v2l-1 1v4l5 9a2 2 0 01-2 3H7a2 2 0 01-2-3l5-9V5L9 4z"/>'),
        stone: ic('<path d="M5 15L15 5l4 4-10 10z"/>'),
        helm: ic('<path d="M4 14a8 8 0 0116 0v5h-4v-4H8v4H4z"/>'),
        chest: ic('<path d="M6 3l3 2h6l3-2 3 4-3 3v11H6V10L3 7z"/>'),
        legs: ic('<path d="M7 3h10l1 18h-5l-1-9-1 9H6z"/>'),
        boots: ic('<path d="M8 3h5v10l7 3v4H6V3z"/>'),
        cape: ic('<path d="M6 3h12l2 18-8-3-8 3z"/>'),
        weapon: ic('<path d="M19 3l2 2-10 10-3-3zM7 13l4 4-3 3-2-1-1-2z"/>'),
        shield: ic('<path d="M12 2l8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5z"/>')
      };

      const sv = (b) => `<svg viewBox="0 0 36 36" aria-hidden="true">${b}</svg>`;
      const ITEM_IC = {
        red_potion: sv('<rect x="14" y="3" width="8" height="4" fill="#a9763f"/><path d="M14 7h8v3l-1 1v5l8 13a3 3 0 01-2.6 4.5H9.6A3 3 0 017 29l8-13v-5l-1-1z" fill="#262a33" stroke="#cfd6de" stroke-width="1.4"/><path d="M11 24h14l4 6a2.4 2.4 0 01-2 3.5H9a2.4 2.4 0 01-2-3.5z" fill="#e0334b"/><path d="M13 27h3" stroke="#ff9aa8" stroke-width="2" stroke-linecap="round"/>'),
        bread: sv('<ellipse cx="18" cy="22" rx="14" ry="8" fill="#b9783a"/><path d="M5 21a13 9 0 0126 0z" fill="#e0a85c"/><path d="M11 17l3 5M18 15l3 6M25 17l3 5" stroke="#8a5a28" stroke-width="2" stroke-linecap="round"/>'),
        water: sv('<rect x="14" y="3" width="8" height="5" rx="1" fill="#cfd6de"/><path d="M13 8h10l2.5 5v18a2.5 2.5 0 01-2.5 2.5H13A2.5 2.5 0 0110.5 31V13z" fill="#3fa9e6"/><rect x="10.5" y="19" width="15" height="7" fill="#e9f6ff" opacity=".9"/><path d="M14 13v15" stroke="#bfe8ff" stroke-width="2" stroke-linecap="round"/>'),
        whetstone: sv('<path d="M4 24L24 4l8 8L12 32z" fill="#6f7680"/><path d="M4 24L24 4l3.5 3.5L7.5 27.5z" fill="#aab1ba"/><path d="M12 32l20-20" stroke="#4a5058" stroke-width="1.6"/><path d="M14 14l5-5" stroke="#e9edf2" stroke-width="1.5" stroke-linecap="round"/>')
      };

      /* Goyangan angin: menggeser vertex berdasarkan tinggi (makin tinggi makin goyang) + getar daun */
      function applyWind(mat, amp, flutter) {
        const a = amp.toFixed(4), a2 = (amp * 0.6).toFixed(4), fl = (flutter || 0).toFixed(4);
        mat.onBeforeCompile = (sh) => {
          sh.uniforms.uTime = SHADER_UNIFORMS.uTime;
          sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
            float wH = max(position.y, 0.0);
            vec3 wP = vec3(0.0);
            #ifdef USE_INSTANCING
              wP = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
            #endif
            float wPh = uTime * 1.7 + wP.x * 0.35 + wP.z * 0.27;
            transformed.x += sin(wPh + wH * 0.4) * ${a} * wH * wH;
            transformed.z += cos(wPh * 0.8 + wH * 0.3) * ${a2} * wH * wH;
            transformed.x += sin(uTime * 5.0 + position.x * 4.0 + position.z * 3.0 + wP.x) * ${fl} * smoothstep(1.0, 4.0, wH);
          `);
        };
        mat.customProgramCacheKey = () => 'wind' + a + '_' + fl;
      }

