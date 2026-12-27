            /* Skalabilitas Layar Besar (1080p+) & Layar Sedang */
            @media (min-height: 780px) {
              #inventory-screen .inv-ps i {
                width: 64px !important;
                height: 64px !important;
                flex: 0 0 64px !important;
              }
              #inventory-screen .tas-slot-col { gap: 12px !important; }
              #inventory-screen .inv-q { height: 60px !important; min-height: 60px !important; }
            }
            @media (max-width: 1120px) {
              #inventory-screen .tas-body {
                grid-template-columns: minmax(290px, 1.2fr) minmax(320px, 1.15fr) minmax(240px, 0.9fr) !important;
              }
              #inventory-screen #inv-grid { grid-template-columns: repeat(5, minmax(0, 1fr)) !important; }
              #inventory-screen .tas-stage { grid-template-columns: 76px minmax(140px, 1fr) 76px !important; }
              #inventory-screen .inv-ps { width: 74px !important; }
              #inventory-screen .inv-ps i { width: 50px !important; height: 50px !important; flex: 0 0 50px !important; }
            }
            @media (max-width: 860px) {
              #inventory-screen .tas-modal { width: 97vw !important; height: 92vh !important; }
              #inventory-screen .tas-body {
                display: flex !important;
                flex-direction: column !important;
                overflow-y: auto !important;
              }
              #inventory-screen .tas-col {
                overflow: visible !important;
                border-right: none !important;
                border-bottom: 2px solid rgba(168, 128, 60, 0.4) !important;
              }
              #inventory-screen .tas-col-left::after,
              #inventory-screen .tas-col-mid::after { display: none !important; }
              #inventory-screen .tas-judul {
                width: 280px !important;
                margin-left: -140px !important;
                font-size: 16px !important;
                height: 52px !important;
              }
            }
            @media (prefers-reduced-motion: reduce) {
              #inventory-screen #inv-pv::before,
              #inventory-screen #inv-pv::after,
              #inventory-screen .inv-cell:hover::after,
              #inventory-screen .inv-ps:hover i::after,
              #inventory-screen .inv-q:hover::after,
              #inventory-screen .inv-detail.show {
                animation: none !important;
              }
            }`;
          document.head.appendChild(css);

          let decorating = false;
          let rafPending = false;

          function isLeaf(el) {
            return el && el.nodeType === 1 && el.children.length === 0;
          }

          function findLeafByRegex(root, rx) {
            if (!root) return null;
            const list = root.querySelectorAll('*');
            for (let i = 0; i < list.length; i++) {
              const el = list[i];
              if (el.classList && (el.classList.contains('tas-orn') || el.classList.contains('tas-clasp') || el.classList.contains('tas-bottom-gem'))) continue;
              if (isLeaf(el) && rx.test((el.textContent || '').trim())) return el;
            }
            return null;
          }

          function addClass(el, ...cls) {
            if (!el || !el.classList) return;
            cls.forEach((c) => {
              if (!el.classList.contains(c)) el.classList.add(c);
            });
          }

          function ensureModalOrnaments(modal) {
            [
              ['tas-orn', 'tas-orn-tl'],
              ['tas-orn', 'tas-orn-tr'],
              ['tas-orn', 'tas-orn-bl'],
              ['tas-orn', 'tas-orn-br'],
              ['tas-clasp', 'tas-clasp-l'],
              ['tas-clasp', 'tas-clasp-r'],
              ['tas-bottom-gem', 'tas-bottom-gem']
            ].forEach(([base, mod]) => {
              if (!modal.querySelector('.' + mod)) {
                const span = document.createElement('span');
                span.className = base === mod ? base : `${base} ${mod}`;
                span.setAttribute('aria-hidden', 'true');
                modal.appendChild(span);
              }
            });
          }

          function findProgressTrackAndFill(row) {
            const nodes = row.querySelectorAll('div, span');
            for (let i = 0; i < nodes.length; i++) {
              const fill = nodes[i];
              if (fill.children.length > 0) continue;
              const styleStr = fill.getAttribute('style') || '';
              if (/width\s*:\s*[\d.]+%/i.test(styleStr) || (fill.style && /%/.test(fill.style.width || ''))) {
                const track = fill.parentElement;
                if (track && track !== row) return { track, fill };
              }
            }
            return null;
          }

          function decorateVitalRow(colRight, labelRx, keyClass) {
            const lbl = findLeafByRegex(colRight, labelRx);
            if (!lbl) return;
            let row = lbl.parentElement;
            let found = null;
            for (let depth = 0; depth < 3 && row && row !== colRight; depth++) {
              found = findProgressTrackAndFill(row);
              if (found) break;
              row = row.parentElement;
            }
            if (!found || !row || row === colRight) return;
            addClass(row, 'tas-vital-row', keyClass);
            addClass(lbl, 'tas-vital-lbl');
            addClass(found.track, 'tas-vital-track');
            addClass(found.fill, 'tas-vital-fill');

            const leaves = [...row.querySelectorAll('*')].filter((el) => isLeaf(el) && el !== lbl && el !== found.fill && el !== found.track);
            const valEl = leaves.find((el) => /\d/.test(el.textContent || ''));
            if (valEl) addClass(valEl, 'tas-vital-val');

            if (lbl.parentElement && lbl.parentElement !== row && !lbl.parentElement.contains(found.track)) {
              addClass(lbl.parentElement, 'tas-vital-top');
            }
          }

          function decorateStatItem(colRight, labelRx, cardClass) {
            const lbl = findLeafByRegex(colRight, labelRx);
            if (!lbl) return null;
            let card = lbl.parentElement;
            if (!card || card === colRight) return null;
            if (card.children.length < 2 && card.parentElement && card.parentElement !== colRight) {
              card = card.parentElement;
            }
            if (card.querySelector('.tas-vital-track')) return null;
            addClass(card, 'tas-stat-card', cardClass);
            addClass(lbl, 'tas-stat-lbl');
            const valEl = [...card.children].find((el) => el !== lbl && /\d/.test(el.textContent || ''));
            if (valEl) addClass(valEl, 'tas-stat-val');
            return card;
          }

          function decorateInventoryPanel() {
            if (decorating) return;
            decorating = true;
            try {
              const grid = layar.querySelector('#inv-grid');
              const pv = layar.querySelector('#inv-pv');
              if (!grid || !pv) return;

              let bodyCols = grid.parentElement;
              while (bodyCols && bodyCols !== layar && !bodyCols.contains(pv)) {
                bodyCols = bodyCols.parentElement;
              }
              if (!bodyCols || bodyCols === layar) return;

              const modal = bodyCols.parentElement && bodyCols.parentElement !== layar ? bodyCols.parentElement : null;
              if (!modal) return;

              addClass(modal, 'tas-modal');
              addClass(bodyCols, 'tas-body');
              ensureModalOrnaments(modal);

              const colCandidates = [...bodyCols.children].filter((el) => el.nodeType === 1 && el.tagName !== 'STYLE' && el.tagName !== 'SCRIPT');
              const colLeft = colCandidates.find((el) => el.contains(grid));
              const colMid = colCandidates.find((el) => el.contains(pv));
              const colRight = colCandidates.find((el) => el !== colLeft && el !== colMid && el.id !== 'inv-detail');

              if (colLeft) addClass(colLeft, 'tas-col', 'tas-col-left');
              if (colMid) addClass(colMid, 'tas-col', 'tas-col-mid');
              if (colRight) addClass(colRight, 'tas-col', 'tas-col-right');

              const judul = findLeafByRegex(modal, /^(tas\s*&\s*karakter|tas\s*inventory)$/i);
              if (judul) {
                if (judul.textContent !== 'TAS INVENTORY') judul.textContent = 'TAS INVENTORY';
                addClass(judul, 'tas-judul');
                const header = [...modal.children].find((el) => el !== bodyCols && el.contains(judul));
                if (header) {
                  addClass(header, 'tas-header');
                  const closeBtn = [...header.querySelectorAll('button')].find((b) => /tutup/i.test(b.textContent || ''));
                  if (closeBtn) addClass(closeBtn, 'tas-close-btn');
                }
              }

              if (colLeft) {
                const invHdr = findLeafByRegex(colLeft, /^inventory$/i);
                if (invHdr) addClass(invHdr, 'tas-sec-hdr');
              }

              if (colMid) {
                const karHdr = findLeafByRegex(colMid, /^karakter$/i);
                if (karHdr) addClass(karHdr, 'tas-sec-hdr');

                const wdBtn = [...colMid.querySelectorAll('button')].find((b) => /^\s*wardrobe\s*$/i.test(b.textContent || ''));
                if (wdBtn) {
                  addClass(wdBtn, 'tas-wardrobe-btn');
                  if (karHdr && wdBtn.parentElement && wdBtn.parentElement.contains(karHdr) && wdBtn.parentElement !== colMid) {
                    addClass(wdBtn.parentElement, 'tas-mid-top');
                  }
                }

                const dragHint = findLeafByRegex(colMid, /drag\s*untuk\s*putar/i);
                if (dragHint) addClass(dragHint, 'tas-drag-hint');

                const slotHdr = findLeafByRegex(colMid, /^slots?\s*senjata$/i);
                if (slotHdr) addClass(slotHdr, 'tas-sec-hdr');

                let stage = pv.parentElement;
                while (stage && stage !== colMid && !stage.querySelector('.inv-ps')) {
                  stage = stage.parentElement;
                }
                if (stage && stage !== colMid) {
                  addClass(stage, 'tas-stage');
                  [...stage.children].forEach((ch) => {
                    if (ch === pv || ch.contains(pv)) {
                      if (ch !== pv) addClass(ch, 'tas-pv-wrap');
                    } else if (ch.querySelector && ch.querySelector('.inv-ps')) {
                      addClass(ch, 'tas-slot-col');
                    }
                  });
                }
              }

              if (colRight) {
                const sumHdr = findLeafByRegex(colRight, /^ringkasan(\s*status)?$/i);
                if (sumHdr) {
                  if (/^ringkasan$/i.test((sumHdr.textContent || '').trim())) {
                    sumHdr.textContent = 'RINGKASAN STATUS';
                  }
                  addClass(sumHdr, 'tas-sec-hdr');
                  const topRow = sumHdr.parentElement;
                  if (topRow && topRow !== colRight && topRow.children.length >= 2) {
                    addClass(topRow, 'tas-right-top');
                    [...topRow.children].forEach((sib) => {
                      if (sib !== sumHdr && /^\s*valoria\s*$/i.test((sib.textContent || '').trim())) {
                        addClass(sib, 'tas-sub-hide');
                      }
                    });
                  }
                }

                const survivor = findLeafByRegex(colRight, /valoria\s*survivor/i);
                if (survivor && survivor.parentElement && survivor.parentElement !== colRight) {
                  addClass(survivor, 'tas-nameplate-title');
                  addClass(survivor.parentElement, 'tas-nameplate');
                  const subLine = [...survivor.parentElement.children].find((el) => el !== survivor);
                  if (subLine) addClass(subLine, 'tas-nameplate-sub');
                }

                decorateVitalRow(colRight, /^hp$/i, 'tas-v-hp');
                decorateVitalRow(colRight, /^stamina$/i, 'tas-v-stamina');
                decorateVitalRow(colRight, /^lapar$/i, 'tas-v-lapar');
                decorateVitalRow(colRight, /^haus$/i, 'tas-v-haus');

                const cards = [
                  decorateStatItem(colRight, /^gold$/i, 'tas-stat-gold'),
                  decorateStatItem(colRight, /^monster\s*gugur$/i, 'tas-stat-kills'),
                  decorateStatItem(colRight, /^dmg\s*efektif$/i, 'tas-stat-dmg'),
                  decorateStatItem(colRight, /^pertahanan$/i, 'tas-stat-def'),
                  decorateStatItem(colRight, /^reduksi\s*tangkis$/i, 'tas-stat-parry')
                ].filter(Boolean);

                /* Meratakan baris 2-kolom stat lama menjadi satu ledger RPG mengalir */
                cards.forEach((c) => {
                  if (c.parentElement && c.parentElement !== colRight) {
                    addClass(c.parentElement, 'tas-stat-row');
                  }
                });
                if (cards.length >= 2) {
                  const p1 = cards[0].parentElement;
                  if (p1 && p1 !== colRight && cards.every((c) => p1.contains(c))) {
                    addClass(p1, 'tas-stat-grid');
                  } else if (p1 && p1.parentElement && p1.parentElement !== colRight && cards.every((c) => p1.parentElement.contains(c))) {
                    addClass(p1.parentElement, 'tas-stat-grid');
                  }
                }

                const buffHdr = findLeafByRegex(colRight, /^(buff\s*aktif|efek\s*buff\s*&\s*ramuan\s*aktif)$/i);
                if (buffHdr) {
                  if (/^buff\s*aktif$/i.test((buffHdr.textContent || '').trim())) {
                    buffHdr.textContent = 'EFEK BUFF & RAMUAN AKTIF';
                  }
                  addClass(buffHdr, 'tas-buff-hdr');
                  if (buffHdr.parentElement && buffHdr.parentElement !== colRight) {
                    addClass(buffHdr.parentElement, 'tas-buff-box');
                    const emptyBuff = findLeafByRegex(buffHdr.parentElement, /tidak\s*ada\s*buff\s*aktif/i);
                    if (emptyBuff) addClass(emptyBuff, 'tas-buff-empty');
                  }
                }
              }
            } catch (err) {
              console.warn('[Tas] Dekorasi layout gagal:', err);
            } finally {
              decorating = false;
            }
          }

          decorateInventoryPanel();

          if (window.MutationObserver && !layar._tasObserver) {
            const observer = new MutationObserver(() => {
              if (decorating || rafPending) return;
              rafPending = true;
              requestAnimationFrame(() => {
                rafPending = false;
                decorateInventoryPanel();
              });
            });
            observer.observe(layar, { childList: true, subtree: true });
            layar._tasObserver = observer;
          }

          layar.addEventListener('click', (e) => {
            if (e.target.closest('#inv-detail')) return;
            this._popup = !!e.target.closest('.inv-cell');
            setTimeout(() => this._posisiPopup(), 0);
          }, true);
        }

