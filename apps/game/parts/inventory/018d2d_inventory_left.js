            /* Paku Kuningan Vertikal di Pembatas Kolom */
            #inventory-screen .tas-col-left::after,
            #inventory-screen .tas-col-mid::after {
              content: '';
              position: absolute;
              top: 22px;
              bottom: 22px;
              right: 2px;
              width: 6px;
              pointer-events: none;
              background:
                radial-gradient(circle 2.6px at 50% 0%, #f5d484 58%, #4d3614 95%, transparent 100%),
                radial-gradient(circle 2.6px at 50% 50%, #f5d484 58%, #4d3614 95%, transparent 100%),
                radial-gradient(circle 2.6px at 50% 100%, #f5d484 58%, #4d3614 95%, transparent 100%);
              background-size: 6px 100%;
              background-repeat: no-repeat;
              opacity: 0.85;
            }

            /* Judul Sub-bagian Berornamen Garis Emas */
            #inventory-screen .tas-sec-hdr {
              display: flex !important;
              align-items: center !important;
              justify-content: center !important;
              gap: 10px !important;
              width: 100% !important;
              margin: 2px 0 6px !important;
              font-family: var(--tas-font-display) !important;
              font-size: 12.5px !important;
              font-weight: 700 !important;
              letter-spacing: 0.16em !important;
              text-transform: uppercase !important;
              color: #f2d48e !important;
              text-shadow: 0 1px 6px rgba(0, 0, 0, 0.9), 0 0 8px rgba(242, 212, 142, 0.25) !important;
            }
            #inventory-screen .tas-sec-hdr::before,
            #inventory-screen .tas-sec-hdr::after {
              content: '';
              flex: 1 1 20px;
              height: 1px;
              background: linear-gradient(90deg, transparent, rgba(212, 170, 88, 0.82));
            }
            #inventory-screen .tas-sec-hdr::after {
              background: linear-gradient(270deg, transparent, rgba(212, 170, 88, 0.82));
            }

            /* Kolom Kiri: Tab Filter & Grid 6x5 Lebar */
            #inventory-screen .inv-tab {
              font-family: var(--tas-font-display) !important;
              font-size: 11.5px !important;
              font-weight: 700 !important;
              letter-spacing: 0.09em !important;
              text-transform: uppercase !important;
              padding: 7px 14px !important;
              color: #d2c2a3 !important;
              background-color: #241c14 !important;
              background-image:
                linear-gradient(180deg, rgba(50, 38, 24, 0.56) 0%, rgba(20, 15, 10, 0.72) 100%),
                var(--tas-tex-bronze, none) !important;
              background-size: 100% 100%, 180px 180px !important;
              border: 1.5px solid #72562b !important;
              border-radius: 4px !important;
              box-shadow: inset 0 1px 0 rgba(255, 232, 180, 0.16), 0 2px 5px rgba(0, 0, 0, 0.55) !important;
              transition: border-color 140ms ease, color 140ms ease, box-shadow 140ms ease !important;
            }
            #inventory-screen .inv-tab:hover {
              color: var(--tas-gold-hi) !important;
              border-color: var(--tas-gold) !important;
            }
            #inventory-screen .inv-tab.on {
              color: #fff7e2 !important;
              background-image: linear-gradient(180deg, #bf9038 0%, #6f4e18 100%) !important;
              border-color: var(--tas-gold-hi) !important;
              box-shadow:
                0 0 14px rgba(246, 220, 147, 0.36),
                inset 0 1px 0 rgba(255, 244, 206, 0.45),
                inset 0 -2px 6px rgba(0, 0, 0, 0.45) !important;
            }

            #inventory-screen #inv-grid {
              display: grid !important;
              grid-template-columns: repeat(6, minmax(0, 1fr)) !important;
              gap: 8px !important;
              padding: 12px !important;
              flex: 1 1 auto !important;
              align-content: start !important;
              background-color: #100d0a !important;
              background-image:
                linear-gradient(180deg, rgba(10, 8, 6, 0.62), rgba(16, 13, 10, 0.72)),
                var(--tas-tex-stone, none) !important;
              background-size: 100% 100%, 220px 220px !important;
              border: 2px solid rgba(172, 132, 62, 0.58) !important;
              border-radius: 6px !important;
              box-shadow:
                inset 0 4px 18px rgba(0, 0, 0, 0.9),
                inset 0 0 0 1px rgba(246, 220, 147, 0.12),
                0 2px 10px rgba(0, 0, 0, 0.65) !important;
              overflow-y: auto !important;
            }

            #inventory-screen .inv-cell,
            #inventory-screen .tas-kosong,
            #inventory-screen .wd-c {
              position: relative !important;
              overflow: hidden !important;
              aspect-ratio: 1 !important;
              background-color: #1d1813 !important;
              background-image:
                var(--tas-tex-slate, none),
                radial-gradient(circle at 50% 42%, #362c22 0%, #16120e 72%, #0c0907 100%) !important;
              background-size: cover, 100% 100% !important;
              border: 1.5px solid #7d6134 !important;
              border-radius: 5px !important;
              clip-path: none !important;
              box-shadow:
                inset 0 2px 8px rgba(0, 0, 0, 0.85),
                inset 0 0 0 1px rgba(246, 220, 147, 0.12) !important;
              transition: border-color 140ms ease, box-shadow 140ms ease !important;
            }
            #inventory-screen .tas-kosong {
              background-image: radial-gradient(circle at 50% 50%, #1d1813 0%, #0d0a08 100%) !important;
              border-color: rgba(118, 90, 44, 0.45) !important;
              opacity: 0.74 !important;
              box-shadow: inset 0 3px 10px rgba(0, 0, 0, 0.92) !important;
            }
            #inventory-screen .inv-cell[draggable="true"],
            #inventory-screen .inv-q[draggable="true"] { cursor: grab; }
            #inventory-screen .inv-cell[draggable="true"]:active,
            #inventory-screen .inv-q[draggable="true"]:active { cursor: grabbing; }

            #inventory-screen .inv-cell::after,
            #inventory-screen .inv-ps i::after,
            #inventory-screen .inv-q::after {
              content: '';
              position: absolute;
              inset: -12% auto -12% -34%;
              width: 48%;
              background: linear-gradient(90deg, transparent, rgba(255, 232, 174, 0.3), transparent);
              opacity: 0;
              pointer-events: none !important;
              z-index: 2;
            }
            #inventory-screen .inv-cell:hover::after,
            #inventory-screen .inv-ps:hover i::after,
            #inventory-screen .inv-q:hover::after {
              animation: tas-sheen 520ms ease forwards;
            }

            #inventory-screen .inv-cell:hover,
            #inventory-screen .wd-c:hover {
              border-color: var(--tas-gold-hi) !important;
              box-shadow: 0 0 12px rgba(246, 220, 147, 0.4), inset 0 0 10px rgba(246, 220, 147, 0.16) !important;
            }
            #inventory-screen .inv-cell.sel {
              border-color: var(--tas-emerald) !important;
              background-image: radial-gradient(circle at 50% 42%, #2c4024 0%, #162012 72%, #0c120a 100%) !important;
              box-shadow: 0 0 14px rgba(136, 226, 87, 0.54), inset 0 0 12px rgba(136, 226, 87, 0.26) !important;
            }
            #inventory-screen .inv-cell b {
              position: absolute !important;
              right: 4px !important;
              bottom: 4px !important;
              z-index: 3 !important;
              padding: 1px 6px !important;
              font-size: 11px !important;
              font-weight: 700 !important;
              line-height: 1.2 !important;
              font-variant-numeric: tabular-nums !important;
              color: #fff2ce !important;
              background: rgba(10, 8, 6, 0.9) !important;
              border: 1px solid rgba(208, 166, 86, 0.55) !important;
              border-radius: 3px !important;
              text-shadow: 0 1px 2px #000 !important;
              pointer-events: none !important;
            }

            #inventory-screen .tas-3d {
              position: relative;
              z-index: 1;
              width: 100%;
              height: 100%;
              object-fit: contain;
              filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.78));
              transition: transform 140ms ease;
              pointer-events: none !important;
            }
            #inventory-screen .inv-cell:hover .tas-3d,
            #inventory-screen .inv-ps:hover .tas-3d,
            #inventory-screen .inv-q:hover .tas-3d,
            #inventory-screen .wd-c:hover .tas-3d {
              transform: scale(1.07);
            }

