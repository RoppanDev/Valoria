            /* Kolom Tengah: Portal Batu Rune + Slot Perlengkapan Kompak */
            #inventory-screen .tas-mid-top {
              display: flex !important;
              flex-direction: column !important;
              align-items: center !important;
              justify-content: center !important;
              gap: 5px !important;
              margin-bottom: 4px !important;
              flex: 0 0 auto !important;
            }
            #inventory-screen .tas-wardrobe-btn {
              font-family: var(--tas-font-display) !important;
              font-size: 12px !important;
              font-weight: 700 !important;
              letter-spacing: 0.14em !important;
              text-transform: uppercase !important;
              padding: 6px 26px !important;
              color: #f6e6c2 !important;
              background-color: #2f2418 !important;
              background-image:
                linear-gradient(180deg, rgba(64, 48, 28, 0.52) 0%, rgba(22, 16, 10, 0.72) 100%),
                var(--tas-tex-bronze, none) !important;
              background-size: 100% 100%, 180px 180px !important;
              border: 2px solid #b38c46 !important;
              border-radius: 5px !important;
              box-shadow: inset 0 1px 0 rgba(255, 236, 188, 0.3), 0 4px 12px rgba(0, 0, 0, 0.72) !important;
              cursor: pointer !important;
              transition: border-color 140ms ease, filter 140ms ease !important;
            }
            #inventory-screen .tas-wardrobe-btn:hover {
              border-color: var(--tas-gold-hi) !important;
              filter: brightness(1.16) !important;
            }

            #inventory-screen .tas-stage {
              position: relative !important;
              flex: 1 1 auto !important;
              min-height: 290px !important;
              display: grid !important;
              grid-template-columns: 88px minmax(180px, 1fr) 88px !important;
              align-items: stretch !important;
              gap: 4px !important;
              padding: 4px !important;
              border-radius: 6px !important;
              background-color: #0c1014 !important;
              background-image:
                var(--tas-tex-portal, none),
                radial-gradient(ellipse 65% 75% at 50% 60%, rgba(36, 98, 140, 0.36) 0%, rgba(12, 16, 20, 0.92) 72%),
                var(--tas-tex-stone, none) !important;
              background-repeat: no-repeat, no-repeat, repeat !important;
              background-position: center center, center center, center center !important;
              background-size: auto 100%, 100% 100%, 220px 220px !important;
              border: 1px solid rgba(114, 152, 180, 0.2) !important;
              box-shadow: inset 0 0 28px rgba(0, 0, 0, 0.76) !important;
              overflow: hidden !important;
            }

            #inventory-screen .tas-slot-col {
              position: relative !important;
              z-index: 3 !important;
              display: flex !important;
              flex-direction: column !important;
              align-items: center !important;
              justify-content: center !important;
              gap: 8px !important;
              background: transparent !important;
              border: none !important;
              box-shadow: none !important;
              padding: 2px 0 !important;
            }

            #inventory-screen .inv-ps {
              flex: 0 0 auto !important;
              width: 86px !important;
              height: auto !important;
              min-height: 0 !important;
              display: flex !important;
              flex-direction: column !important;
              align-items: center !important;
              justify-content: center !important;
              gap: 2px !important;
              padding: 1px !important;
              margin: 0 !important;
              background: transparent !important;
              border: none !important;
              box-shadow: none !important;
              clip-path: none !important;
              overflow: visible !important;
              cursor: pointer !important;
            }
            #inventory-screen .inv-ps::before,
            #inventory-screen .inv-ps::after {
              content: none !important;
              display: none !important;
            }
            #inventory-screen .inv-ps i {
              position: relative !important;
              overflow: hidden !important;
              width: 54px !important;
              height: 54px !important;
              flex: 0 0 54px !important;
              display: flex !important;
              align-items: center !important;
              justify-content: center !important;
              padding: 4px !important;
              font-style: normal !important;
              background-color: #1c1813 !important;
              background-image:
                var(--tas-tex-slate, none),
                radial-gradient(circle at 50% 38%, #41382e 0%, #171410 72%, #0c0a08 100%) !important;
              background-size: cover, 100% 100% !important;
              border: 2px solid #8f774c !important;
              border-radius: 6px !important;
              box-shadow:
                inset 0 2px 8px rgba(0, 0, 0, 0.88),
                inset 0 0 0 1px rgba(255, 232, 180, 0.22),
                0 4px 12px rgba(0, 0, 0, 0.85) !important;
              transition: border-color 140ms ease, box-shadow 140ms ease !important;
            }
            #inventory-screen .inv-ps:hover i {
              border-color: var(--tas-gold-hi) !important;
              box-shadow:
                0 0 14px rgba(246, 220, 147, 0.5),
                inset 0 0 10px rgba(246, 220, 147, 0.2),
                0 4px 12px rgba(0, 0, 0, 0.88) !important;
            }
            #inventory-screen .inv-ps i img,
            #inventory-screen .inv-ps i svg {
              max-width: 92% !important;
              max-height: 92% !important;
              width: 100% !important;
              height: 100% !important;
              object-fit: contain !important;
            }
            #inventory-screen .inv-ps > *:not(i) {
              background: transparent !important;
              border: none !important;
              box-shadow: none !important;
              padding: 0 !important;
              margin: 0 !important;
              font-size: 9.5px !important;
              line-height: 1.15 !important;
              text-align: center !important;
              letter-spacing: 0.03em !important;
              color: #eee2ca !important;
              text-shadow: 0 1px 4px #000, 0 0 6px #000 !important;
              max-width: 86px !important;
              white-space: normal !important;
              word-break: break-word !important;
            }
            #inventory-screen .inv-ps > small,
            #inventory-screen .inv-ps > b,
            #inventory-screen .inv-ps > em {
              color: #eccb7d !important;
              font-weight: 700 !important;
              font-size: 9px !important;
            }
            #inventory-screen .inv-ps hr { display: none !important; }

            #inventory-screen .tas-pv-wrap {
              position: relative !important;
              z-index: 2 !important;
              display: flex !important;
              align-items: center !important;
              justify-content: center !important;
              background: transparent !important;
              border: none !important;
              box-shadow: none !important;
              min-height: 0 !important;
            }
            #inventory-screen #inv-pv {
              position: relative !important;
              z-index: 2 !important;
              width: 100% !important;
              height: 100% !important;
              min-height: 280px !important;
              isolation: isolate !important;
              overflow: visible !important;
              background: radial-gradient(ellipse 68% 16% at 50% 89%, rgba(82, 198, 255, 0.58) 0%, rgba(36, 134, 210, 0.24) 48%, transparent 74%) !important;
              border: none !important;
              box-shadow: none !important;
            }
            #inventory-screen #inv-pv canvas {
              position: relative !important;
              z-index: 2 !important;
              filter: brightness(0.93) contrast(1.06) drop-shadow(0 10px 18px rgba(0, 12, 24, 0.72));
            }
            #inventory-screen #inv-pv::before {
              content: '';
              position: absolute;
              left: 50%;
              bottom: 11%;
              width: min(94%, 228px);
              aspect-ratio: 1;
              z-index: 1;
              pointer-events: none !important;
              background: url("${SVG_RUNE_DISC}") center / contain no-repeat;
              filter: drop-shadow(0 0 12px rgba(82, 198, 255, 0.88));
              transform: translate(-50%, 50%) rotateX(72deg) rotateZ(0deg);
              animation: tas-rune-spin 26s linear infinite;
            }
            #inventory-screen #inv-pv::after {
              content: '';
              position: absolute;
              left: 50%;
              bottom: 13%;
              width: 150px;
              height: 120px;
              z-index: 1;
              pointer-events: none !important;
              background-image:
                radial-gradient(circle 2.4px at 22% 82%, rgba(200, 248, 255, 0.9), transparent),
                radial-gradient(circle 1.8px at 46% 64%, rgba(120, 224, 255, 0.85), transparent),
                radial-gradient(circle 2.2px at 72% 76%, rgba(185, 242, 255, 0.88), transparent),
                radial-gradient(circle 1.6px at 34% 40%, rgba(140, 228, 255, 0.75), transparent),
                radial-gradient(circle 1.8px at 66% 36%, rgba(210, 250, 255, 0.78), transparent);
              animation: tas-mote-rise 4.6s ease-in-out infinite;
            }

            /* Petunjuk Drag untuk Putar dengan Panah Melengkung */
            #inventory-screen .tas-drag-hint {
              display: flex !important;
              align-items: center !important;
              justify-content: center !important;
              gap: 10px !important;
              margin: 2px 0 4px !important;
              font-family: var(--tas-font-display) !important;
              font-size: 10.5px !important;
              font-weight: 700 !important;
              letter-spacing: 0.14em !important;
              text-transform: uppercase !important;
              color: #e9d9ba !important;
              text-shadow: 0 1px 4px #000 !important;
              flex: 0 0 auto !important;
            }
            #inventory-screen .tas-drag-hint::before,
            #inventory-screen .tas-drag-hint::after {
              content: '';
              display: inline-block;
              width: 50px;
              height: 19px;
              background-repeat: no-repeat;
              background-size: contain;
              background-position: center;
              opacity: 0.92;
            }
            #inventory-screen .tas-drag-hint::before { background-image: url("${SVG_ARROW_L}"); }
            #inventory-screen .tas-drag-hint::after { background-image: url("${SVG_ARROW_R}"); }

            /* Hotbar Slots Senjata (1-4) */
            #inventory-screen .inv-q {
              position: relative !important;
              overflow: hidden !important;
              height: 54px !important;
              min-height: 54px !important;
              font-family: var(--tas-font-display) !important;
              font-size: 16px !important;
              font-weight: 700 !important;
              color: #d0bd98 !important;
              background-color: #1b1611 !important;
              background-image:
                var(--tas-tex-slate, none),
                radial-gradient(circle at 50% 44%, #32281e 0%, #120e0a 100%) !important;
              background-size: cover, 100% 100% !important;
              border: 2px solid #7c6034 !important;
              border-radius: 6px !important;
              box-shadow:
                inset 0 2px 8px rgba(0, 0, 0, 0.86),
                inset 0 0 0 1px rgba(246, 220, 147, 0.14),
                0 3px 8px rgba(0, 0, 0, 0.65) !important;
              transition: border-color 140ms ease, box-shadow 140ms ease !important;
            }
            #inventory-screen .inv-q:hover {
              border-color: var(--tas-gold) !important;
              box-shadow: 0 0 12px rgba(208, 166, 86, 0.42), inset 0 0 8px rgba(246, 220, 147, 0.14) !important;
            }
            #inventory-screen .inv-q.eq {
              color: #fff7e2 !important;
              background-image: radial-gradient(circle at 50% 45%, #855618 0%, #2d1e0a 72%, #170e05 100%) !important;
              border-color: #f7d67a !important;
              box-shadow:
                0 0 18px rgba(244, 186, 72, 0.6),
                inset 0 0 14px rgba(255, 220, 130, 0.36),
                0 3px 10px rgba(0, 0, 0, 0.72) !important;
            }
            #inventory-screen .inv-q:has(.tas-3d)::before {
              content: attr(data-v);
              position: absolute;
              top: 3px;
              left: 5px;
              z-index: 3;
              font-size: 11px;
              font-weight: 700;
              line-height: 1;
              color: var(--tas-gold-hi);
              text-shadow: 0 1px 3px #000, 0 0 5px #000;
              pointer-events: none !important;
            }

