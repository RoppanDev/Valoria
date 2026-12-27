      const CONFIG = Object.freeze({
        world: {
          size: MAP_CONFIG.world.size,
          halfSize: MAP_CONFIG.world.halfSize,
          chunkSize: MAP_CONFIG.world.chunkSize,
          chunksPerSide: MAP_CONFIG.world.chunksPerSide,
          safeVillageRadius: MAP_CONFIG.village.safeRadius,
          monsterMinSpawnRadius: 72,
          monsterMaxSpawnRadius: 108,
          playBoundary: MAP_CONFIG.world.playBoundary,
          castleCenter: MAP_CONFIG.castle.center,
          roadCurveAmplitude: 2.2
        },
        render: {
          activeChunkRadius: MOBILE ? 2 : 3,
          farPlane: MAP_CONFIG.world.farPlane,
          cameraFar: 175,
          cameraNear: 0.25,
          fov: 58,
          fogColor: 0xcbe2f5,
          fogDensity: 0.010,
          maxDeltaTime: 0.05,
          shadowMapSize: 1024,
          shadowRange: 44
        },
        player: {
          initialHp: 100,
          maxStamina: 100,
          initialGold: 60,
          moveSpeed: 8.0,
          sprintMultiplier: 1.50,
          jumpVelocity: 10.2,
          gravity: 24.0,
          coyoteTime: 0.12,
          jumpBufferTime: 0.12,
          shopInteractRadius: 3.8,
          bodyRadius: 0.45,
          spawnPos: MAP_CONFIG.village.playerSpawn,
          hurtInvulnDuration: 0.65,
          staminaRegenPerSec: 28,
          attackStaminaCost: 8,
          jumpStaminaCost: 10,
          sprintStaminaPerSec: 20,
          blockMoveMultiplier: 0.48,
          blockDamageReduction: 0.70,
          blockShieldBonusPerTier: 0.06,
          blockStaminaCostMult: 1.4,
          blockStaminaMinCost: 10,
          blockStaminaMaxCost: 26,
          blockStaminaRegenMult: 0.25,
          parryWindow: 0.26,
          parryStaminaRefund: 16,
          parryStunDuration: 1.45,
          guardBreakDuration: 0.85,
          blockArcDot: -0.25
        },
        // Slot armor modular: tiap slot bisa dipakai gaya apa pun secara independen
        armorSlots: [
          { id: 'helm', label: 'Helm', icon: '⛑' },
          { id: 'chest', label: 'Torso & Bahu', icon: '🎽' },
          { id: 'legs', label: 'Celana', icon: '👖' },
          { id: 'boots', label: 'Sepatu', icon: '🥾' },
          { id: 'cape', label: 'Jubah', icon: '🧣' }
        ],
        armorStyles: [
          { id: 'none', short: 'Dasar', swatch: 'linear-gradient(135deg, #4a3d33 50%, #3a322c 50%)' },
          { id: 'knight', short: 'Kesatria', swatch: 'linear-gradient(135deg, #cfd6de 50%, #b8352a 50%)' },
          { id: 'ranger', short: 'Penjelajah', swatch: 'linear-gradient(135deg, #35633f 50%, #7a5434 50%)' },
          { id: 'paladin', short: 'Paladin', swatch: 'linear-gradient(135deg, #e8be5a 50%, #2b4f94 50%)' },
          { id: 'rogue', short: 'Bayangan', swatch: 'linear-gradient(135deg, #333842 50%, #702d41 50%)' },
          { id: 'viking', short: 'Viking', swatch: 'linear-gradient(135deg, #6b4a2f 50%, #dcd4c4 50%)' },
          { id: 'mage', short: 'Penyihir', swatch: 'linear-gradient(135deg, #34478a 50%, #e8be5a 50%)' }
        ],
        armorPartNames: {
          helm:  { none: 'Tanpa Helm',      knight: 'Helm Baja Kesatria',   ranger: 'Kerudung Penjelajah', paladin: 'Helm Mahkota Paladin', rogue: 'Tudung & Masker Gelap', viking: 'Helm Tanduk Utara', mage: 'Topi Penyihir Arkana' },
          chest: { none: 'Torso Polos', knight: 'Cuirass Besi + Pauldron', ranger: 'Rompi Scout + Bahu Kulit', paladin: 'Zirah Champion + Bahu Emas', rogue: 'Rompi Scout Gelap', viking: 'Cuirass Warrior + Bahu', mage: 'Rompi Arkana' },
          legs:  { none: 'Celana Dasar',    knight: 'Pelindung Paha Baja',  ranger: 'Celana & Tunik Hutan', paladin: 'Celana Perak Kerajaan', rogue: 'Celana Malam', viking: 'Celana Kulit Utara', mage: 'Rok Jubah Arkana' },
          boots: { none: 'Kaki Polos', knight: 'Sabaton Besi', ranger: 'Boots Scout', paladin: 'Sabaton Champion', rogue: 'Boots Scout Gelap', viking: 'Boots Warrior', mage: 'Boots Arkana' },
          cape:  { none: 'Tanpa Jubah',     knight: 'Jubah Merah Kesatria', ranger: 'Jubah Pendek Hutan',  paladin: 'Jubah Biru Kerajaan',  rogue: 'Jubah Arang', viking: 'Mantel Bulu Utara', mage: 'Jubah Bintang Arkana' }
        },
        // Set lengkap = preset yang mengisi semua slot sekaligus
        armors: [
          {
            id: 'no_armor',
            name: 'Tanpa Armor',
            swatch: 'linear-gradient(135deg, #c58f65 50%, #7c6142 50%)',
            desc: 'Tampilan awal polos tanpa helm, zirah, bahu, pelindung kaki, atau jubah.',
            parts: { helm: 'none', chest: 'none', legs: 'none', boots: 'none', cape: 'none' }
          },
          {
            id: 'valoria_knight',
            name: 'Set Besi Valoria',
            swatch: 'linear-gradient(135deg, #cfd6de 50%, #b8352a 50%)',
            desc: 'Helm besi, cuirass besi, pauldron, gauntlet, greaves, sabaton, dan jubah.',
            parts: { helm: 'knight', chest: 'knight', legs: 'knight', boots: 'knight', cape: 'knight' }
          },
          {
            id: 'ranger_tunic',
            name: 'Set Scout Hutan',
            swatch: 'linear-gradient(135deg, #35633f 50%, #7a5434 50%)',
            desc: 'Topi kulit, rompi scout, bahu kulit, bracer, celana scout, boots, dan cloak.',
            parts: { helm: 'ranger', chest: 'ranger', legs: 'ranger', boots: 'ranger', cape: 'ranger' }
          },
          {
            id: 'royal_paladin',
            name: 'Set Champion Emas',
            swatch: 'linear-gradient(135deg, #e8be5a 50%, #2b4f94 50%)',
            desc: 'Helm plume elit, zirah champion, bahu singa emas, gauntlet, greaves, sabaton, dan cloak.',
            parts: { helm: 'paladin', chest: 'paladin', legs: 'paladin', boots: 'paladin', cape: 'paladin' }
          },
          {
            id: 'shadow_rogue',
            name: 'Set Scout Bayangan',
            swatch: 'linear-gradient(135deg, #333842 50%, #702d41 50%)',
            desc: 'Varian visual gelap dengan tier pertahanan scout: helm kulit, rompi, bracer, celana, boots, dan cloak.',
            parts: { helm: 'rogue', chest: 'rogue', legs: 'rogue', boots: 'rogue', cape: 'rogue' }
          },
          {
            id: 'northern_viking',
            name: 'Set Warrior Utara',
            swatch: 'linear-gradient(135deg, #6b4a2f 50%, #dcd4c4 50%)',
            desc: 'Cuirass warrior, bahu warrior, bracer, celana warrior, boots, helm besi, dan cloak.',
            parts: { helm: 'viking', chest: 'viking', legs: 'viking', boots: 'viking', cape: 'viking' }
          },
          {
            id: 'arcane_mage',
            name: 'Set Scout Arkana',
            swatch: 'linear-gradient(135deg, #34478a 50%, #e8be5a 50%)',
            desc: 'Preset arkana yang memakai tier pertahanan scout pada blueprint studio.',
            parts: { helm: 'mage', chest: 'mage', legs: 'mage', boots: 'mage', cape: 'mage' }
          }
        ],
        weapons: [
          {
            id: 'wooden_sword',
            slot: 1,
            name: 'Pedang Kayu',
            shortName: 'Kayu',
            price: 0,
            damage: 15,
            range: 2.4,
            cooldown: 0.45,
            starter: true,
            arcColor: 0xffe4a8,
            desc: 'Pedang latihan standar dari kayu ek ringan.'
          },
          {
            id: 'iron_dagger',
            slot: 2,
            name: 'Pedang Besi',
            shortName: 'Besi',
            price: 50,
            damage: 28,
            range: 2.1,
            cooldown: 0.28,
            starter: false,
            arcColor: 0xe6f3ff,
            staminaCost: 13, parryCritBonus: 0.30, cleave: false,
            desc: 'Pedang besi blueprint studio. Damage dasar 28; serangan cepat satu target dengan bonus Parry/Crit DMG +30%.',
          },
          {
            id: 'knight_sword',
            slot: 3,
            name: 'Pedang Excalibur',
            shortName: 'Excalibur',
            price: 140,
            damage: 68,
            range: 2.8,
            cooldown: 0.50,
            starter: false,
            arcColor: 0x38bdf8,
            staminaCost: 7, goblinBonus: 1.15, cleave: false,
            desc: 'Excalibur Mythic Rune dari blueprint studio. Damage dasar 68 dan jangkauan menengah.',
          },
          {
            id: 'war_axe',
            slot: 4,
            name: 'Pedang Heavy',
            shortName: 'Heavy',
            price: 280,
            damage: 48,
            range: 3.2,
            cooldown: 0.78,
            starter: false,
            arcColor: 0xff8c5a,
            staminaCost: 11, cleave: true, cleaveArc: 0.35, golemArmorPierce: 0.30,
            desc: 'Pedang dua tangan Heavy dari blueprint studio. Cleave multi-target dengan +30% Armor Pierce khusus Golem Batu.',
          }
        ],
        resources: [
          {
            id: 'red_potion',
            name: 'Ramuan Merah',
            price: 20,
            healAmount: 40,
            desc: 'Memulihkan +40 HP secara instan.'
          },
          {
            id: 'whetstone',
            name: 'Batu Asah',
            price: 45,
            damageBonusPct: 0.20,
            duration: 30,
            desc: 'Meningkatkan +20% Damage selama 30 detik.'
          },
          {
            id: 'leather_shield',
            name: 'Perisai Kesatria',
            price: 80,
            maxHpBonus: 25,
            maxPurchases: 3,
            desc: 'Model Perisai Kesatria studio; +25 Max HP permanen & +6% reduksi tangkis (batas beli 3 kali).'
          },
          {
            id: 'bread',
            name: 'Roti Hangat',
            price: 12,
            restore: 40,
            desc: 'Mengisi +40% Lapar.'
          },
          {
            id: 'water',
            name: 'Air Minum',
            price: 8,
            restore: 40,
            desc: 'Mengisi +40% Haus.'
          }
        ],
        monsters: {
          slime: {
            id: 'slime',
            name: 'Slime Rimba',
            hp: 35,
            atk: 6,
            speed: 2.8,
            goldMin: 12,
            goldMax: 18,
            radius: 0.65,
            attackCooldown: 1.35,
            respawnTime: 10.0,
            count: 10
          },
          goblin: {
            id: 'goblin',
            name: 'Goblin Perampok',
            hp: 65,
            atk: 11,
            speed: 4.4,
            goldMin: 25,
            goldMax: 35,
            radius: 0.58,
            attackCooldown: 1.15,
            respawnTime: 13.0,
            count: 7
          },
          golem: {
            id: 'golem',
            name: 'Golem Batu',
            hp: 140,
            atk: 20,
            speed: 2.2,
            goldMin: 60,
            goldMax: 80,
            radius: 1.05,
            attackCooldown: 1.95,
            respawnTime: 18.0,
            count: 4
          }
        },
        ai: {
          chaseDistance: 16.0,
          attackDistance: 2.2,
          patrolRadius: 11.0,
          leashVillageRadius: 21.0,
          knockbackDuration: 0.16
        },
        shops: [
          {
            id: 'blacksmith',
            name: 'Rumah Pandai Besi',
            npcName: 'Bram',
            npcRole: 'Pandai Besi',
            greeting: '“Selamat datang, kesatria! Tukarkan gold-mu dengan senjata tempaan baja.”',
            x: MAP_CONFIG.village.shops.bram.x,
            z: MAP_CONFIG.village.shops.bram.z,
            rotY: Math.PI * 0.46,
            radius: 2.55,
            interactOffsetZ: 2.65
          },
          {
            id: 'alchemist',
            name: 'Rumah Alkemis',
            npcName: 'Lyra',
            npcRole: 'Alkemis',
            greeting: '“Gold yang berkilau! Mari tukarkan dengan ramuan, batu asah, atau perisai.”',
            x: MAP_CONFIG.village.shops.lyra.x,
            z: MAP_CONFIG.village.shops.lyra.z,
            rotY: -Math.PI * 0.46,
            radius: 2.55,
            interactOffsetZ: 2.65
          }
        ],
        palette: {
          grassMain: 0x59b044,
          grassAlt: 0x4b9d3b,
          grassWarm: 0x70be4e,
          dirtRoad: 0xaa855c,
          dirtEdge: 0x8e6b46,
          plazaStone: 0xbcb5a8,
          wheatMain: 0xebbf63,
          wheatAlt: 0xf4d37e,
          plasterCream: 0xefe1c6,
          plasterWarm: 0xe5d2b0,
          timber: 0x825937,
          timberDark: 0x5d3d24,
          roofRed: 0xc94a2b,
          roofOrange: 0xd9662d,
          roofDark: 0xb03a22,
          castleStone: 0xbab4ab,
          castleStoneDark: 0x999289,
          castleFlag: 0x7549a6,
          windowBlue: 0x4d76aa,
          treeLeaf1: 0x3b8f34,
          treeLeaf2: 0x56ab42,
          treeLeaf3: 0x78bd46,
          rockLight: 0x9e9a94,
          rockDark: 0x7d7873,
          mountain: 0x9b928b,
          snowCap: 0xe8ecf0,
          gold: 0xf0c24b,
          steel: 0xcfd6de,
          steelDark: 0x6f7882,
          knightRed: 0xb8352a
        }
      });

      // Jarak "oktagonal": bernilai sama di sepanjang satu cincin oktagon.
      function octDist(x, z) {
        const ax = Math.abs(x), az = Math.abs(z);
        return Math.max(ax, az, (ax + az) * Math.SQRT1_2);
      }

      // Jalan tanah & plaza. pad = jarak tambahan (dipakai juga oleh generator hutan).
      function isOnPath(x, z, pad = 0) {
        const R = MAP_CONFIG.roads, F = MAP_CONFIG.fountain, ax = Math.abs(x);
        if (ax < R.south.halfWidth + pad && z > R.south.z0 - pad && z < R.south.z1 + pad) return true;
        if (ax < R.north.halfWidth + pad && z > R.north.z0 - pad && z < R.north.z1 + pad) return true;
        if (Math.abs(z - R.eastWest.z) < R.eastWest.halfWidth + pad && ax < R.eastWest.reach + pad) return true;
        if (Math.abs(octDist(x, z) - R.ring.apothem) < R.ring.halfWidth + pad) return true;
        return distXZ(x, z, F.x, F.z) < F.pavingRadius + pad;
      }

      function getTerrainHeight(x, z) {
        if (window.VALORIA_MAP) return window.VALORIA_MAP.height(x, z);
        const T = MAP_CONFIG.terrain, M = MAP_CONFIG.moat;
        const edge = Math.max(Math.abs(x), Math.abs(z));
        const blend = clamp((edge - T.rollingStart) / (T.rollingFull - T.rollingStart), 0, 1);
        const smooth = blend * blend * (3 - 2 * blend);
        const rolling = Math.sin(x*0.045)*Math.cos(z*0.045)*2.2 + Math.sin(x*0.088+z*0.064)*1.15 + Math.cos(x*0.03-z*0.05)*0.9;
        let h = rolling * smooth;
        if (edge > T.hillStart) {
          const t = clamp((edge - T.hillStart) / (MAP_CONFIG.world.halfSize - T.hillStart), 0, 1);
          h += t * t * T.hillHeight * (0.75 + 0.3 * Math.sin(x*0.11 + z*0.09));
        }
        if (MAP_CONFIG.features.carveMoat) {
          const r = octDist(x, z);
          if (r > M.inner && r < M.outer) h -= M.depth * clamp(Math.min(r - M.inner, M.outer - r) / M.bank, 0, 1);
        }
        return safeNumber(h, 0);
      }

      // Tinggi dek jembatan di (x, z), atau null bila di luar jembatan.
      function getBridgeHeight(x, z) {
        const B = MAP_CONFIG.bridge;
        if (Math.abs(x) > B.clearWidth * 0.5 + B.parapet || z < B.z0 || z > B.z3) return null;
        if (z < B.z1) return B.deckY * (z - B.z0) / (B.z1 - B.z0);
        if (z > B.z2) return B.deckY * (B.z3 - z) / (B.z3 - B.z2);
        return B.deckY + B.arch * Math.sin(Math.PI * (z - B.z1) / (B.z2 - B.z1));
      }

      // Permukaan yang bisa diinjak (dipasang ke pemain & monster di patch collider).
      function getWalkableHeight(x, z) {
        const deck = getBridgeHeight(x, z);
        return deck === null ? getTerrainHeight(x, z) : deck;
      }