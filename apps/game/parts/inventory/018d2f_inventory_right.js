            /* Kolom Kanan: Gaya Buku Status RPG Klasik */
            #inventory-screen .tas-right-top {
              display: flex !important;
              align-items: center !important;
              justify-content: center !important;
              margin-bottom: 2px !important;
            }
            #inventory-screen .tas-right-top .tas-sub-hide { display: none !important; }

            #inventory-screen .tas-nameplate {
              text-align: center !important;
              padding: 7px 12px !important;
              margin: 2px 0 6px !important;
              background-color: #241c14 !important;
              background-image:
                linear-gradient(180deg, rgba(50, 38, 25, 0.56) 0%, rgba(20, 16, 12, 0.72) 100%),
                var(--tas-tex-bronze, none) !important;
              background-size: 100% 100%, 180px 180px !important;
              border: 1.5px solid #96743c !important;
              border-radius: 5px !important;
              box-shadow: inset 0 1px 0 rgba(255, 232, 182, 0.22), 0 3px 8px rgba(0, 0, 0, 0.55) !important;
            }
            #inventory-screen .tas-nameplate-title {
              font-family: var(--tas-font-display) !important;
              font-size: 15px !important;
              font-weight: 700 !important;
              letter-spacing: 0.1em !important;
              color: #f5ecda !important;
              text-shadow: 0 1px 4px #000 !important;
            }
            #inventory-screen .tas-nameplate-sub {
              font-size: 10px !important;
              letter-spacing: 0.05em !important;
              color: #c6b490 !important;
              margin-top: 2px !important;
            }

            /* Bar Vital Tebal Mengilap */
            #inventory-screen .tas-vital-row {
              display: grid !important;
              grid-template-columns: 64px 1fr 68px !important;
              align-items: center !important;
              gap: 8px !important;
              padding: 3px 0 !important;
              margin: 0 !important;
              background: transparent !important;
              border: none !important;
              box-shadow: none !important;
            }
            #inventory-screen .tas-vital-top { display: contents !important; }
            #inventory-screen .tas-vital-lbl {
              grid-column: 1 !important;
              grid-row: 1 !important;
              font-family: var(--tas-font-display) !important;
              font-size: 11px !important;
              font-weight: 700 !important;
              letter-spacing: 0.06em !important;
              text-transform: uppercase !important;
              color: #dfc898 !important;
              text-align: left !important;
              text-shadow: 0 1px 2px #000 !important;
            }
            #inventory-screen .tas-vital-track {
              grid-column: 2 !important;
              grid-row: 1 !important;
              position: relative !important;
              width: 100% !important;
              height: 14px !important;
              min-height: 14px !important;
              padding: 1px !important;
              border-radius: 3px !important;
              background: #090706 !important;
              border: 1.5px solid #6b5636 !important;
              box-shadow:
                inset 0 2px 5px rgba(0, 0, 0, 0.95),
                0 1px 0 rgba(255, 224, 160, 0.14) !important;
              overflow: hidden !important;
            }
            #inventory-screen .tas-vital-fill {
              position: relative !important;
              height: 100% !important;
              border-radius: 2px !important;
              box-shadow: inset 0 -2px 3px rgba(0, 0, 0, 0.42), inset 0 1px 1px rgba(255, 255, 255, 0.36) !important;
              transition: width 260ms ease !important;
            }
            #inventory-screen .tas-vital-fill::after {
              content: '';
              position: absolute;
              left: 0;
              right: 0;
              top: 0;
              height: 44%;
              background: linear-gradient(180deg, rgba(255, 255, 255, 0.34), rgba(255, 255, 255, 0.04));
              pointer-events: none;
            }
            #inventory-screen .tas-v-hp .tas-vital-fill {
              background: linear-gradient(180deg, #e56862 0%, #b72525 48%, #6d1010 100%) !important;
            }
            #inventory-screen .tas-v-stamina .tas-vital-fill {
              background: linear-gradient(180deg, #fbe480 0%, #d1a226 50%, #7f5a10 100%) !important;
            }
            #inventory-screen .tas-v-lapar .tas-vital-fill {
              background: linear-gradient(180deg, #eda960 0%, #bc6b22 50%, #6d380c 100%) !important;
            }
            #inventory-screen .tas-v-haus .tas-vital-fill {
              background: linear-gradient(180deg, #78d0f8 0%, #2a85c2 50%, #164974 100%) !important;
            }
            #inventory-screen .tas-vital-val {
              grid-column: 3 !important;
              grid-row: 1 !important;
              font-size: 12px !important;
              font-weight: 700 !important;
              font-variant-numeric: tabular-nums !important;
              color: #f6eedc !important;
              text-align: right !important;
              white-space: nowrap !important;
              text-shadow: 0 1px 3px #000 !important;
            }

            /* Stat Ledger Tanpa Kotak Dashboard + Header Kategori Murni CSS */
            #inventory-screen .tas-stat-row,
            #inventory-screen .tas-stat-grid {
              display: flex !important;
              flex-direction: column !important;
              gap: 0 !important;
              margin: 0 !important;
              padding: 0 !important;
              background: transparent !important;
              border: none !important;
              box-shadow: none !important;
            }
            #inventory-screen .tas-stat-card {
              position: relative !important;
              display: flex !important;
              flex-direction: row !important;
              align-items: center !important;
              justify-content: space-between !important;
              gap: 8px !important;
              padding: 7px 4px 7px 26px !important;
              margin: 0 !important;
              background: transparent !important;
              border: none !important;
              border-bottom: 1px solid rgba(204, 162, 82, 0.16) !important;
              border-radius: 0 !important;
              box-shadow: none !important;
            }
            #inventory-screen .tas-stat-gold {
              margin-top: 26px !important;
              border-top: 1px solid rgba(204, 162, 82, 0.34) !important;
            }
            #inventory-screen .tas-stat-gold::after {
              content: 'EKONOMI';
              position: absolute;
              left: 2px;
              top: -19px;
              font-family: var(--tas-font-display);
              font-size: 10.5px;
              font-weight: 700;
              letter-spacing: 0.14em;
              color: #e6c274;
              pointer-events: none;
            }
            #inventory-screen .tas-stat-dmg {
              margin-top: 28px !important;
              border-top: 1px solid rgba(204, 162, 82, 0.34) !important;
            }
            #inventory-screen .tas-stat-dmg::after {
              content: 'STATS PERLENGKAPAN';
              position: absolute;
              left: 2px;
              top: -19px;
              font-family: var(--tas-font-display);
              font-size: 10.5px;
              font-weight: 700;
              letter-spacing: 0.14em;
              color: #e6c274;
              pointer-events: none;
            }
            #inventory-screen .tas-stat-card::before {
              content: '';
              position: absolute;
              left: 2px;
              top: 50%;
              width: 18px;
              height: 18px;
              margin-top: -9px;
              background-repeat: no-repeat;
              background-size: contain;
              background-position: center;
              filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.8));
            }
            #inventory-screen .tas-stat-gold::before { background-image: url("${SVG_COIN}"); }
            #inventory-screen .tas-stat-kills::before { background-image: url("${SVG_SKULL}"); }
            #inventory-screen .tas-stat-dmg::before { background-image: url("${SVG_SWORD}"); }
            #inventory-screen .tas-stat-def::before { background-image: url("${SVG_SHIELD}"); }
            #inventory-screen .tas-stat-parry::before { background-image: url("${SVG_PARRY}"); }

            #inventory-screen .tas-stat-card .tas-stat-lbl {
              font-family: var(--tas-font-display) !important;
              font-size: 11px !important;
              font-weight: 700 !important;
              letter-spacing: 0.06em !important;
              text-transform: uppercase !important;
              color: #dac08c !important;
              text-shadow: 0 1px 2px #000 !important;
            }
            #inventory-screen .tas-stat-card .tas-stat-val {
              font-size: 13.5px !important;
              font-weight: 700 !important;
              font-variant-numeric: tabular-nums !important;
              color: #f4ecda !important;
              text-shadow: 0 1px 3px #000 !important;
            }
            #inventory-screen .tas-stat-gold .tas-stat-val { color: #f8d878 !important; }
            #inventory-screen .tas-stat-dmg .tas-stat-val { color: #f5dfb0 !important; }
            #inventory-screen .tas-stat-def .tas-stat-val { color: #d8e8f5 !important; }
            #inventory-screen .tas-stat-parry .tas-stat-val { color: #9ee2ff !important; }

            /* Efek Buff & Ramuan Aktif */
            #inventory-screen .tas-buff-box {
              margin-top: 8px !important;
              padding: 10px 4px 4px !important;
              background: transparent !important;
              border: none !important;
              border-top: 1px solid rgba(204, 162, 82, 0.34) !important;
              border-radius: 0 !important;
              box-shadow: none !important;
            }
            #inventory-screen .tas-buff-hdr {
              font-family: var(--tas-font-display) !important;
              font-size: 11px !important;
              font-weight: 700 !important;
              letter-spacing: 0.12em !important;
              text-transform: uppercase !important;
              color: #e6c274 !important;
              margin-bottom: 8px !important;
              text-shadow: 0 1px 2px #000 !important;
            }
            #inventory-screen .tas-buff-empty {
              position: relative !important;
              display: flex !important;
              align-items: center !important;
              gap: 10px !important;
              padding: 8px 10px !important;
              font-style: italic !important;
              font-size: 11.5px !important;
              color: #baa98b !important;
              background: rgba(14, 11, 8, 0.65) !important;
              border: 1px solid rgba(154, 122, 62, 0.36) !important;
              border-radius: 5px !important;
            }
            #inventory-screen .tas-buff-empty::before {
              content: '';
              flex: 0 0 28px;
              width: 28px;
              height: 28px;
              border-radius: 4px;
              border: 1px solid #826638;
              background:
                url("${SVG_FLASK}") center / 20px 20px no-repeat,
                radial-gradient(circle, #2a241c, #120e0b);
              opacity: 0.88;
            }

            /* Wardrobe Kartu & Ikon */
            #inventory-screen .wd-i {
              background: radial-gradient(circle at 50% 50%, rgba(201, 161, 82, 0.16), transparent 72%);
              border-radius: 4px;
            }
            #inventory-screen .wd-i .tas-3d { width: 64px !important; height: 64px !important; }

            /* Popup Detail Item & Tooltip Hover */
            #inventory-screen .inv-detail {
              display: none;
              position: fixed;
              z-index: 200;
              width: 260px !important;
              padding: 13px 15px !important;
              color: #e6dac2 !important;
              background-color: #18130e !important;
              background-image:
                linear-gradient(180deg, rgba(32, 25, 19, 0.72) 0%, rgba(14, 11, 8, 0.88) 100%),
                var(--tas-tex-leather, none) !important;
              background-size: 100% 100%, 200px 200px !important;
              border: 2px solid #cfa553 !important;
              border-radius: 6px !important;
              box-shadow:
                0 16px 38px rgba(0, 0, 0, 0.92),
                0 0 20px rgba(207, 165, 83, 0.2),
                inset 0 0 0 1px rgba(246, 220, 147, 0.18) !important;
            }
            #inventory-screen .inv-detail.show {
              display: flex !important;
              animation: tas-popup-in 140ms ease-out;
            }
            #inventory-screen .inv-detail button {
              font-family: var(--tas-font-display);
              letter-spacing: 0.06em;
              background: linear-gradient(180deg, #5c431b 0%, #2d200c 100%);
              border: 1.5px solid var(--tas-gold);
              border-radius: 4px;
              color: #fff2ce;
              cursor: pointer;
              transition: filter 140ms ease, border-color 140ms ease;
            }
            #inventory-screen .inv-detail button:hover {
              border-color: var(--tas-gold-hi);
              filter: brightness(1.16);
            }

            #tas-tip,
            #inventory-screen > div[style*="z-index:210"],
            #inventory-screen > div[style*="z-index: 210"] {
              width: 252px !important;
              padding: 11px 13px !important;
              color: #e2d5be !important;
              font-size: 12px !important;
              line-height: 1.48 !important;
              background-color: #18130e !important;
              background-image:
                linear-gradient(180deg, rgba(32, 25, 19, 0.72) 0%, rgba(14, 11, 8, 0.88) 100%),
                var(--tas-tex-leather, none) !important;
              border: 2px solid #cfa553 !important;
              border-radius: 6px !important;
              box-shadow:
                0 14px 32px rgba(0, 0, 0, 0.9),
                0 0 16px rgba(207, 165, 83, 0.18),
                inset 0 0 0 1px rgba(246, 220, 147, 0.16) !important;
            }
            #tas-tip b,
            #inventory-screen > div[style*="z-index:210"] b,
            #inventory-screen > div[style*="z-index: 210"] b {
              display: inline-block;
              margin-bottom: 3px;
              font-family: var(--tas-font-display);
              font-size: 13px;
              letter-spacing: 0.05em;
              color: #96e868 !important;
            }

