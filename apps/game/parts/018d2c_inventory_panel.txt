            /* Panel Utama Lebar dengan Bingkai Logam Perunggu Bertekstur */
            #inventory-screen .tas-modal {
              position: relative !important;
              width: min(95vw, 1380px) !important;
              max-width: 1380px !important;
              height: min(88vh, 800px) !important;
              max-height: 820px !important;
              display: flex !important;
              flex-direction: column !important;
              overflow: visible !important;
              padding: 0 !important;
              border-radius: 8px !important;
              border: 4px solid #967034 !important;
              background-color: #1c1610 !important;
              background-image:
                linear-gradient(180deg, rgba(28, 22, 16, 0.36) 0%, rgba(12, 9, 7, 0.56) 100%),
                var(--tas-tex-leather, none) !important;
              background-size: 100% 100%, 256px 256px !important;
              box-shadow:
                inset 0 0 0 2px #1c140a,
                inset 0 0 0 3px rgba(246, 220, 147, 0.45),
                inset 0 0 42px rgba(0, 0, 0, 0.8),
                0 0 0 2px #140f08,
                0 0 0 5px rgba(178, 134, 62, 0.32),
                0 28px 72px rgba(0, 0, 0, 0.92) !important;
            }

            /* Ornamen Sudut, Pengait Samping, dan Permata Bawah Bingkai */
            #inventory-screen .tas-orn {
              position: absolute !important;
              width: 48px !important;
              height: 48px !important;
              z-index: 12 !important;
              pointer-events: none !important;
              background-repeat: no-repeat !important;
              background-size: contain !important;
              background-image: url("${SVG_CORNER}") !important;
              filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.88));
            }
            #inventory-screen .tas-orn-tl { top: -8px; left: -8px; }
            #inventory-screen .tas-orn-tr { top: -8px; right: -8px; transform: scaleX(-1); }
            #inventory-screen .tas-orn-bl { bottom: -8px; left: -8px; transform: scaleY(-1); }
            #inventory-screen .tas-orn-br { bottom: -8px; right: -8px; transform: scale(-1, -1); }

            #inventory-screen .tas-clasp {
              position: absolute !important;
              top: 50% !important;
              width: 22px !important;
              height: 68px !important;
              margin-top: -34px !important;
              z-index: 11 !important;
              pointer-events: none !important;
              background-repeat: no-repeat !important;
              background-size: contain !important;
              background-image: url("${SVG_CLASP}") !important;
              filter: drop-shadow(0 2px 5px rgba(0, 0, 0, 0.88));
            }
            #inventory-screen .tas-clasp-l { left: -15px; transform: scaleX(-1); }
            #inventory-screen .tas-clasp-r { right: -15px; }

            #inventory-screen .tas-bottom-gem {
              position: absolute !important;
              left: 50% !important;
              bottom: -11px !important;
              width: 96px !important;
              height: 20px !important;
              margin-left: -48px !important;
              z-index: 12 !important;
              pointer-events: none !important;
              background: url("${SVG_BOTTOM_GEM}") center / contain no-repeat !important;
              filter: drop-shadow(0 2px 5px rgba(0, 0, 0, 0.9));
            }

            /* Header Atas Bertekstur Perunggu dengan Crest SVG Tengah */
            #inventory-screen .tas-header {
              position: relative !important;
              flex: 0 0 auto !important;
              min-height: 52px !important;
              display: flex !important;
              align-items: center !important;
              justify-content: flex-end !important;
              padding: 7px 22px 7px 24px !important;
              border-radius: 4px 4px 0 0 !important;
              background-color: #2b2013 !important;
              background-image:
                linear-gradient(180deg, rgba(64, 46, 22, 0.56) 0%, rgba(22, 16, 10, 0.72) 100%),
                var(--tas-tex-bronze, none) !important;
              background-size: 100% 100%, 256px 256px !important;
              border-bottom: 2px solid #a87e39 !important;
              box-shadow:
                inset 0 1px 0 rgba(255, 232, 178, 0.28),
                0 4px 14px rgba(0, 0, 0, 0.72) !important;
              z-index: 6 !important;
            }

            #inventory-screen .tas-judul {
              position: absolute !important;
              left: 50% !important;
              top: -15px !important;
              margin-left: -196px !important;
              width: 392px !important;
              height: 64px !important;
              display: flex !important;
              align-items: center !important;
              justify-content: center !important;
              gap: 10px !important;
              padding: 6px 36px 0 !important;
              font-family: var(--tas-font-display) !important;
              font-size: 21px !important;
              font-weight: 700 !important;
              line-height: 1 !important;
              color: #faeaaf !important;
              letter-spacing: 0.14em !important;
              text-transform: uppercase !important;
              white-space: nowrap !important;
              text-shadow: 0 2px 10px rgba(246, 214, 130, 0.45), 0 2px 0 #140d05 !important;
              background: url("${SVG_CREST_HEADER}") center / 100% 100% no-repeat !important;
              border: none !important;
              clip-path: none !important;
              box-shadow: none !important;
              filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.9));
              z-index: 9 !important;
            }
            #inventory-screen .tas-judul::before,
            #inventory-screen .tas-judul::after {
              content: '' !important;
              display: inline-block !important;
              width: 17px !important;
              height: 17px !important;
              margin: 0 !important;
              flex: 0 0 17px !important;
              background: url("${SVG_DIAMOND_BLUE}") center / contain no-repeat !important;
              filter: drop-shadow(0 0 6px rgba(78, 198, 255, 0.85)) !important;
            }

            #inventory-screen .tas-close-btn {
              position: relative !important;
              z-index: 10 !important;
              font-family: var(--tas-font-display) !important;
              font-size: 12px !important;
              font-weight: 700 !important;
              letter-spacing: 0.1em !important;
              text-transform: uppercase !important;
              padding: 7px 15px !important;
              color: #f4e5c4 !important;
              background-color: #2e2317 !important;
              background-image:
                linear-gradient(180deg, rgba(64, 48, 28, 0.56) 0%, rgba(22, 16, 10, 0.72) 100%),
                var(--tas-tex-bronze, none) !important;
              background-size: 100% 100%, 180px 180px !important;
              border: 1.5px solid #bc9247 !important;
              border-radius: 4px !important;
              box-shadow: inset 0 1px 0 rgba(255, 232, 182, 0.28), 0 3px 8px rgba(0, 0, 0, 0.65) !important;
              cursor: pointer !important;
              transition: filter 140ms ease, border-color 140ms ease !important;
            }
            #inventory-screen .tas-close-btn:hover {
              border-color: var(--tas-gold-hi) !important;
              filter: brightness(1.18) !important;
            }

            /* Susunan 3 Kolom Luas */
            #inventory-screen .tas-body {
              flex: 1 1 auto !important;
              min-height: 0 !important;
              display: grid !important;
              grid-template-columns: minmax(340px, 1.38fr) minmax(380px, 1.28fr) minmax(270px, 0.9fr) !important;
              gap: 0 !important;
              overflow: hidden !important;
              border-radius: 0 0 4px 4px !important;
              background: transparent !important;
            }

            #inventory-screen .tas-col {
              position: relative !important;
              min-width: 0 !important;
              min-height: 0 !important;
              display: flex !important;
              flex-direction: column !important;
              padding: 12px 16px 12px !important;
              border: none !important;
              box-shadow: none !important;
              overflow-y: auto !important;
              overflow-x: hidden !important;
            }
            #inventory-screen .tas-col-left {
              background-color: #17130f !important;
              background-image:
                linear-gradient(180deg, rgba(20, 16, 12, 0.56) 0%, rgba(10, 8, 6, 0.72) 100%),
                var(--tas-tex-stone, none) !important;
              background-size: 100% 100%, 256px 256px !important;
              border-right: 2px solid rgba(176, 134, 62, 0.56) !important;
              box-shadow: inset -6px 0 18px rgba(0, 0, 0, 0.65) !important;
            }
            #inventory-screen .tas-col-mid {
              padding: 10px 12px 10px !important;
              background:
                radial-gradient(ellipse 92% 76% at 50% 42%, rgba(28, 62, 88, 0.34) 0%, rgba(15, 13, 11, 0.92) 70%, #0d0a08 100%) !important;
              border-right: 2px solid rgba(176, 134, 62, 0.56) !important;
              box-shadow: inset 0 0 36px rgba(0, 0, 0, 0.72) !important;
              overflow: hidden !important;
            }
            #inventory-screen .tas-col-right {
              background-color: #1b1611 !important;
              background-image:
                linear-gradient(180deg, rgba(24, 19, 14, 0.42) 0%, rgba(12, 9, 7, 0.64) 100%),
                var(--tas-tex-leather, none) !important;
              background-size: 100% 100%, 256px 256px !important;
              box-shadow: inset 6px 0 18px rgba(0, 0, 0, 0.65) !important;
              gap: 6px !important;
            }

