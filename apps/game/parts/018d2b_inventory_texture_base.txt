        _pasangTas(layar) {
          /* TAS_RPG_REDESIGN_V2 */
          const SVG_CORNER = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 52 52'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23fae29c'/%3E%3Cstop offset='0.48' stop-color='%23c89842'/%3E%3Cstop offset='1' stop-color='%23563c16'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M2 50V13C2 6 6 2 13 2H50V10H15C11 10 10 11 10 15V50Z' fill='%23231a11' stroke='url(%23g)' stroke-width='2.4'/%3E%3Cpath d='M6 44V15C6 9 9 6 15 6H44' fill='none' stroke='%23f5d484' stroke-width='1.1' opacity='0.88'/%3E%3Cpath d='M10 10L28 10L10 28Z' fill='url(%23g)' opacity='0.94'/%3E%3Cpath d='M16 17L26 11L20 21L11 27Z' fill='%23dca952' opacity='0.78'/%3E%3Ccircle cx='13' cy='13' r='3.1' fill='%23f9e5ac' stroke='%234f3612' stroke-width='1.2'/%3E%3Ccircle cx='39' cy='6' r='2.1' fill='%23e8c06b' stroke='%23422c0e' stroke-width='1'/%3E%3Ccircle cx='6' cy='39' r='2.1' fill='%23e8c06b' stroke='%23422c0e' stroke-width='1'/%3E%3C/svg%3E";
          const SVG_CLASP = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 72'%3E%3Cdefs%3E%3ClinearGradient id='b' x1='0' y1='0' x2='1' y2='0'%3E%3Cstop offset='0' stop-color='%235a3f19'/%3E%3Cstop offset='0.48' stop-color='%23e2bd6c'/%3E%3Cstop offset='1' stop-color='%234c3413'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M2 9L15 2L22 15V57L15 70L2 63Z' fill='%23221910' stroke='url(%23b)' stroke-width='2.1'/%3E%3Cpath d='M12 22L17 36L12 50L7 36Z' fill='url(%23b)' stroke='%233d290f' stroke-width='1'/%3E%3Ccircle cx='12' cy='12.5' r='2.2' fill='%23f6d98f'/%3E%3Ccircle cx='12' cy='59.5' r='2.2' fill='%23f6d98f'/%3E%3C/svg%3E";
          const SVG_CREST_HEADER = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 420 68' preserveAspectRatio='none'%3E%3Cdefs%3E%3ClinearGradient id='bg' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23503b1e'/%3E%3Cstop offset='0.45' stop-color='%23261b0e'/%3E%3Cstop offset='1' stop-color='%23150f08'/%3E%3C/linearGradient%3E%3ClinearGradient id='rim' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23fae29a'/%3E%3Cstop offset='0.3' stop-color='%23be903d'/%3E%3Cstop offset='0.55' stop-color='%23f7dc8e'/%3E%3Cstop offset='0.82' stop-color='%238c6424'/%3E%3Cstop offset='1' stop-color='%23e6be6a'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M6 26L26 10L168 10L210 3L252 10L394 10L414 26L382 62L38 62Z' fill='url(%23bg)' stroke='url(%23rim)' stroke-width='3.2' stroke-linejoin='round'/%3E%3Cpath d='M16 27L32 15L170 15L210 9L250 15L388 15L404 27L377 56L43 56Z' fill='none' stroke='%23f6dc96' stroke-width='1.1' opacity='0.52' stroke-linejoin='round'/%3E%3Ccircle cx='34' cy='21' r='2.2' fill='%23f7dc92'/%3E%3Ccircle cx='386' cy='21' r='2.2' fill='%23f7dc92'/%3E%3Cpath d='M188 57L210 64L232 57' fill='url(%23rim)' opacity='0.85'/%3E%3C/svg%3E";
          const SVG_DIAMOND_BLUE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cdefs%3E%3ClinearGradient id='d' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23e2f8ff'/%3E%3Cstop offset='0.48' stop-color='%234ec6ff'/%3E%3Cstop offset='1' stop-color='%231667a8'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpolygon points='12,2 22,12 12,22 2,12' fill='url(%23d)' stroke='%23f5d484' stroke-width='1.5'/%3E%3Cpolygon points='12,5.5 17,12 12,15 7,12' fill='%23f0fcff' opacity='0.6'/%3E%3C/svg%3E";
          const SVG_BOTTOM_GEM = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 20'%3E%3Cpath d='M2 10H36M60 10H94' stroke='%23c89c4a' stroke-width='1.6'/%3E%3Cpolygon points='48,2 60,10 48,18 36,10' fill='%23231a11' stroke='%23f2cf7c' stroke-width='1.8'/%3E%3Cpolygon points='48,5.5 54,10 48,14.5 42,10' fill='%23d8ad56'/%3E%3C/svg%3E";
          const SVG_RUNE_DISC = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 260 260'%3E%3Cdefs%3E%3CradialGradient id='rg' cx='50%25' cy='50%25' r='50%25'%3E%3Cstop offset='0' stop-color='%2388e5ff' stop-opacity='0.52'/%3E%3Cstop offset='0.52' stop-color='%233ab6f5' stop-opacity='0.24'/%3E%3Cstop offset='1' stop-color='%233ab6f5' stop-opacity='0'/%3E%3C/radialGradient%3E%3C/defs%3E%3Ccircle cx='130' cy='130' r='124' fill='url(%23rg)'/%3E%3Ccircle cx='130' cy='130' r='118' fill='none' stroke='%2378dcff' stroke-width='3.2' opacity='0.95'/%3E%3Ccircle cx='130' cy='130' r='107' fill='none' stroke='%2343b9f5' stroke-width='1.8' stroke-dasharray='7 5' opacity='0.9'/%3E%3Ccircle cx='130' cy='130' r='92' fill='none' stroke='%23baf2ff' stroke-width='2.1' opacity='0.84'/%3E%3Ccircle cx='130' cy='130' r='74' fill='none' stroke='%2350c4ff' stroke-width='1.5' stroke-dasharray='3 6' opacity='0.85'/%3E%3Ccircle cx='130' cy='130' r='54' fill='none' stroke='%2396e6ff' stroke-width='1.8' opacity='0.8'/%3E%3Cpolygon points='130,22 224,184 36,184' fill='none' stroke='%2370d6ff' stroke-width='1.6' opacity='0.6'/%3E%3Cpolygon points='130,238 224,76 36,76' fill='none' stroke='%2370d6ff' stroke-width='1.6' opacity='0.6'/%3E%3Cg stroke='%23def8ff' stroke-width='2.1' stroke-linecap='round' opacity='0.92'%3E%3Cpath d='M127 20l3 8 3-8M127 240l3-8 3 8M20 127l8 3-8 3M240 127l-8 3 8 3M56 56l7 4-4 7M204 56l-7 4 4 7M56 204l7-4-4-7M204 204l-7-4 4-7' fill='none'/%3E%3C/g%3E%3C/svg%3E";
          const SVG_ARROW_L = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 26'%3E%3Cdefs%3E%3ClinearGradient id='al' x1='0' y1='0' x2='1' y2='0'%3E%3Cstop offset='0' stop-color='%23f2e2ac'/%3E%3Cstop offset='1' stop-color='%236c5b44'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M60 6C42 18 22 20 11 13L16 6L3 8L7 21L10 16C24 24 44 22 62 9Z' fill='url(%23al)' stroke='%231b140d' stroke-width='1'/%3E%3C/svg%3E";
          const SVG_ARROW_R = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 26'%3E%3Cdefs%3E%3ClinearGradient id='ar' x1='1' y1='0' x2='0' y2='0'%3E%3Cstop offset='0' stop-color='%23f2e2ac'/%3E%3Cstop offset='1' stop-color='%236c5b44'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M4 6C22 18 42 20 53 13L48 6L61 8L57 21L54 16C40 24 20 22 2 9Z' fill='url(%23ar)' stroke='%231b140d' stroke-width='1'/%3E%3C/svg%3E";
          const SVG_COIN = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cdefs%3E%3CradialGradient id='cg' cx='35%25' cy='32%25' r='68%25'%3E%3Cstop offset='0' stop-color='%23fff3b8'/%3E%3Cstop offset='0.5' stop-color='%23eab638'/%3E%3Cstop offset='1' stop-color='%2389560e'/%3E%3C/radialGradient%3E%3C/defs%3E%3Ccircle cx='12' cy='12' r='10' fill='url(%23cg)' stroke='%23543608' stroke-width='1.5'/%3E%3Ccircle cx='12' cy='12' r='6.5' fill='none' stroke='%23ffeda6' stroke-width='1' opacity='0.82'/%3E%3Cpath d='M12 7.5L14.5 12L12 16.5L9.5 12Z' fill='%23fff6cc' opacity='0.88'/%3E%3C/svg%3E";
          const SVG_SKULL = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 3C7.6 3 4.5 6 4.5 10c0 2.5 1.2 4.3 2.5 5.4V19a1.5 1.5 0 0 0 1.5 1.5h7A1.5 1.5 0 0 0 17 19v-3.6c1.3-1.1 2.5-2.9 2.5-5.4 0-4-3.1-7-7.5-7z' fill='%23ddd1b8' stroke='%23473926' stroke-width='1.4'/%3E%3Ccircle cx='9' cy='10.5' r='1.8' fill='%23231b13'/%3E%3Ccircle cx='15' cy='10.5' r='1.8' fill='%23231b13'/%3E%3Cpath d='M10.5 16v3M13.5 16v3' stroke='%233d3021' stroke-width='1.3'/%3E%3C/svg%3E";
          const SVG_SWORD = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M19.5 3.5l1 1-9.5 9.5-2-2 9.5-9.5 1 1z' fill='%23eaf0f7' stroke='%23475361' stroke-width='1'/%3E%3Cpath d='M7 11l6 6-1.5 1.5-2-2-3.5 3.5-2-2 3.5-3.5-2-2L7 11z' fill='%23d4a64c' stroke='%234d3411' stroke-width='1'/%3E%3C/svg%3E";
          const SVG_SHIELD = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cdefs%3E%3ClinearGradient id='sg' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%2399d8f7'/%3E%3Cstop offset='1' stop-color='%232c6896'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M12 2.5L4.5 5.5v6c0 4.8 3.2 8.7 7.5 10 4.3-1.3 7.5-5.2 7.5-10v-6L12 2.5z' fill='url(%23sg)' stroke='%23e8c674' stroke-width='1.6'/%3E%3Cpath d='M12 5v14' stroke='%23dcf4ff' stroke-width='1' opacity='0.62'/%3E%3C/svg%3E";
          const SVG_PARRY = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 2l2.6 6.4L21 9l-5 4.4 1.5 6.6L12 16.5 6.5 20 8 13.4 3 9l6.4-.6L12 2z' fill='%23f7d87c' stroke='%23593e14' stroke-width='1.2'/%3E%3C/svg%3E";
          const SVG_FLASK = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M9 3h6v2h-1v4l4.5 7.5c.8 1.3-.2 3-1.7 3H7.2c-1.5 0-2.5-1.7-1.7-3L10 9V5H9V3z' fill='%232b4252' stroke='%23d9b462' stroke-width='1.5'/%3E%3Cpath d='M7.8 15h8.4l1.4 2.4c.2.4 0 .8-.4.8H6.8c-.4 0-.6-.4-.4-.8L7.8 15z' fill='%2352c2f5' opacity='0.85'/%3E%3C/svg%3E";

          function createSeededRandom(seed) {
            let state = seed >>> 0;
            return function () {
              state = (state * 1664525 + 1013904223) >>> 0;
              return state / 4294967296;
            };
          }

          function makeCanvas(width, height) {
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            return canvas;
          }

          function generateTextures() {
            const result = {};
            try {
              /* 1. Tekstur kulit/batu hangat gelap agar permukaan panel berdimensi */
              const leather = makeCanvas(256, 256);
              const lctx = leather.getContext('2d');
              const lrnd = createSeededRandom(104729);
              lctx.fillStyle = '#201913';
              lctx.fillRect(0, 0, 256, 256);
              for (let i = 0; i < 460; i++) {
                const x = lrnd() * 256;
                const y = lrnd() * 256;
                const r = 8 + lrnd() * 26;
                lctx.fillStyle = lrnd() > 0.44
                  ? `rgba(${56 + Math.floor(lrnd() * 18)}, ${43 + Math.floor(lrnd() * 14)}, ${30 + Math.floor(lrnd() * 10)}, 0.16)`
                  : 'rgba(10, 8, 6, 0.2)';
                lctx.beginPath();
                lctx.arc(x, y, r, 0, Math.PI * 2);
                lctx.fill();
              }
              for (let i = 0; i < 2800; i++) {
                const x = Math.floor(lrnd() * 256);
                const y = Math.floor(lrnd() * 256);
                const v = 32 + Math.floor(lrnd() * 32);
                lctx.fillStyle = `rgba(${v + 16}, ${v + 8}, ${Math.max(0, v - 4)}, ${0.12 + lrnd() * 0.16})`;
                lctx.fillRect(x, y, 1 + (lrnd() > 0.65 ? 1 : 0), 1);
              }
              result.leather = `url("${leather.toDataURL('image/png')}")`;

              /* 2. Tekstur logam perunggu tempa untuk bingkai, header, dan tombol */
              const bronze = makeCanvas(256, 256);
              const bctx = bronze.getContext('2d');
              const brnd = createSeededRandom(202612);
              const bGrad = bctx.createLinearGradient(0, 0, 256, 256);
              bGrad.addColorStop(0, '#6a4e26');
              bGrad.addColorStop(0.28, '#3f2e17');
              bGrad.addColorStop(0.55, '#7a5a2d');
              bGrad.addColorStop(0.82, '#322411');
              bGrad.addColorStop(1, '#5d4420');
              bctx.fillStyle = bGrad;
              bctx.fillRect(0, 0, 256, 256);
              for (let i = 0; i < 580; i++) {
                const y = brnd() * 256;
                const x = brnd() * 256;
                const len = 18 + brnd() * 76;
                bctx.strokeStyle = brnd() > 0.44
                  ? `rgba(248, 212, 130, ${0.06 + brnd() * 0.1})`
                  : `rgba(18, 12, 5, ${0.14 + brnd() * 0.16})`;
                bctx.lineWidth = 0.7 + brnd() * 1.1;
                bctx.beginPath();
                bctx.moveTo(x, y);
                bctx.lineTo(x + len, y + (brnd() - 0.5) * 3);
                bctx.stroke();
              }
              for (let i = 0; i < 180; i++) {
                const x = brnd() * 256;
                const y = brnd() * 256;
                bctx.fillStyle = brnd() > 0.5 ? 'rgba(20, 13, 6, 0.25)' : 'rgba(240, 200, 114, 0.12)';
                bctx.beginPath();
                bctx.arc(x, y, 1 + brnd() * 3.8, 0, Math.PI * 2);
                bctx.fill();
              }
              result.bronze = `url("${bronze.toDataURL('image/png')}")`;

              /* 3. Tekstur batu blok gelap untuk dinding latar dan wadah grid */
              const stone = makeCanvas(256, 256);
              const sctx = stone.getContext('2d');
              const srnd = createSeededRandom(314159);
              sctx.fillStyle = '#15120f';
              sctx.fillRect(0, 0, 256, 256);
              const rowH = 32;
              for (let row = 0; row < 256 / rowH; row++) {
                const y = row * rowH;
                const offset = (row % 2) * 32;
                for (let x = -32; x < 288; x += 64) {
                  const bx = x + offset;
                  const shade = 26 + Math.floor(srnd() * 16);
                  sctx.fillStyle = `rgb(${shade + 4}, ${shade + 1}, ${shade - 3})`;
                  sctx.fillRect(bx + 1.5, y + 1.5, 61, rowH - 3);
                  sctx.fillStyle = 'rgba(255, 232, 185, 0.06)';
                  sctx.fillRect(bx + 1.5, y + 1.5, 61, 2);
                  sctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
                  sctx.fillRect(bx + 1.5, y + rowH - 3, 61, 2);
                }
              }
              for (let i = 0; i < 2000; i++) {
                const x = srnd() * 256;
                const y = srnd() * 256;
                const a = 0.05 + srnd() * 0.14;
                sctx.fillStyle = srnd() > 0.5 ? `rgba(220,200,166,${a})` : `rgba(0,0,0,${a + 0.1})`;
                sctx.fillRect(x, y, 1.5, 1.5);
              }
              result.stone = `url("${stone.toDataURL('image/png')}")`;

              /* 4. Tekstur pelat besi batu untuk slot inventaris dan perlengkapan */
              const slate = makeCanvas(128, 128);
              const slctx = slate.getContext('2d');
              const slrnd = createSeededRandom(88991);
              const slGrad = slctx.createRadialGradient(64, 52, 8, 64, 64, 88);
              slGrad.addColorStop(0, '#3e352b');
              slGrad.addColorStop(0.65, '#1e1914');
              slGrad.addColorStop(1, '#0e0b09');
              slctx.fillStyle = slGrad;
              slctx.fillRect(0, 0, 128, 128);
              for (let i = 0; i < 720; i++) {
                const x = slrnd() * 128;
                const y = slrnd() * 128;
                slctx.fillStyle = slrnd() > 0.5 ? 'rgba(255,230,178,0.06)' : 'rgba(0,0,0,0.2)';
                slctx.fillRect(x, y, 1 + slrnd() * 2, 1);
              }
              slctx.strokeStyle = 'rgba(242, 204, 126, 0.14)';
              slctx.lineWidth = 1;
              slctx.strokeRect(4.5, 4.5, 119, 119);
              result.slate = `url("${slate.toDataURL('image/png')}")`;

              /* 5. Latar gerbang batu kuno berukir rune biru untuk panggung karakter */
              const portal = makeCanvas(600, 620);
              const pctx = portal.getContext('2d');
              const prnd = createSeededRandom(77331);
              const cx = 300;
              const archTopY = 212;
              const outerR = 196;
              const innerR = 140;
              const pillarBottomY = 556;

              /* Dinding gua batu bernuansa biru malam */
              pctx.fillStyle = '#0c1116';
              pctx.fillRect(0, 0, 600, 620);
              for (let row = 0; row < 19; row++) {
                const y = row * 34;
                const off = (row % 2) * 34;
                for (let x = -34; x < 640; x += 68) {
                  const shade = 20 + Math.floor(prnd() * 16);
                  const blueTint = Math.floor(Math.max(0, 1 - Math.abs(x + 34 - cx) / 320) * 18);
                  pctx.fillStyle = `rgb(${shade}, ${shade + 4 + Math.floor(blueTint * 0.65)}, ${shade + 10 + blueTint})`;
                  pctx.fillRect(x + off + 1.5, y + 1.5, 65, 31);
                  pctx.fillStyle = 'rgba(138, 202, 240, 0.05)';
                  pctx.fillRect(x + off + 1.5, y + 1.5, 65, 2);
                  pctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
                  pctx.fillRect(x + off + 1.5, y + 30.5, 65, 2);
                }
              }

              /* Cahaya kabut portal di dalam lengkungan */
              pctx.save();
              pctx.beginPath();
              pctx.arc(cx, archTopY, innerR, Math.PI, 0, false);
              pctx.lineTo(cx + innerR, pillarBottomY);
              pctx.lineTo(cx - innerR, pillarBottomY);
              pctx.closePath();
              pctx.clip();

              const mistGrad = pctx.createLinearGradient(0, archTopY - innerR, 0, pillarBottomY);
              mistGrad.addColorStop(0, '#07111b');
              mistGrad.addColorStop(0.28, '#0c2236');
              mistGrad.addColorStop(0.6, '#154266');
              mistGrad.addColorStop(0.85, '#257eb3');
              mistGrad.addColorStop(1, '#58ccff');
              pctx.fillStyle = mistGrad;
              pctx.fillRect(cx - innerR, archTopY - innerR, innerR * 2, pillarBottomY - (archTopY - innerR));

              const coreGlow = pctx.createRadialGradient(cx, 505, 16, cx, 455, 200);
              coreGlow.addColorStop(0, 'rgba(150, 236, 255, 0.72)');
              coreGlow.addColorStop(0.42, 'rgba(56, 178, 240, 0.3)');
              coreGlow.addColorStop(1, 'rgba(10, 32, 54, 0)');
              pctx.fillStyle = coreGlow;
              pctx.fillRect(cx - innerR, archTopY - innerR, innerR * 2, pillarBottomY - (archTopY - innerR));

              for (let i = 0; i < 7; i++) {
                const bx = cx - 102 + i * 34 + (prnd() - 0.5) * 14;
                const bw = 20 + prnd() * 24;
                const ray = pctx.createLinearGradient(bx, pillarBottomY, bx, 120);
                ray.addColorStop(0, 'rgba(156, 236, 255, 0.25)');
                ray.addColorStop(0.55, 'rgba(72, 188, 244, 0.08)');
                ray.addColorStop(1, 'rgba(72, 188, 244, 0)');
                pctx.fillStyle = ray;
                pctx.fillRect(bx - bw / 2, 120, bw, pillarBottomY - 120);
              }
              for (let i = 0; i < 65; i++) {
                const px = cx - innerR + 12 + prnd() * (innerR * 2 - 24);
                const py = 120 + prnd() * (pillarBottomY - 130);
                pctx.fillStyle = `rgba(198, 246, 255, ${0.2 + prnd() * 0.56})`;
                pctx.beginPath();
                pctx.arc(px, py, 0.9 + prnd() * 2.2, 0, Math.PI * 2);
                pctx.fill();
              }
              pctx.restore();

              /* Batu lengkungan (voussoir) portal */
              const segCount = 13;
              for (let i = 0; i < segCount; i++) {
                const a0 = Math.PI + (i / segCount) * Math.PI + 0.016;
                const a1 = Math.PI + ((i + 1) / segCount) * Math.PI - 0.016;
                const isKey = i === Math.floor(segCount / 2);
                const rOut = isKey ? outerR + 14 : outerR + (prnd() - 0.5) * 4;
                const rIn = isKey ? innerR - 4 : innerR;
                pctx.beginPath();
                pctx.arc(cx, archTopY, rOut, a0, a1, false);
                pctx.arc(cx, archTopY, rIn, a1, a0, true);
                pctx.closePath();
                const sVal = isKey ? 56 : 36 + Math.floor(prnd() * 14);
                pctx.fillStyle = `rgb(${sVal - 4}, ${sVal + 3}, ${sVal + 13})`;
                pctx.fill();
                pctx.strokeStyle = 'rgba(0, 0, 0, 0.74)';
                pctx.lineWidth = 2.4;
                pctx.stroke();

                pctx.beginPath();
                pctx.arc(cx, archTopY, rIn + 3, a0 + 0.01, a1 - 0.01, false);
                pctx.strokeStyle = 'rgba(116, 224, 255, 0.5)';
                pctx.lineWidth = 2.4;
                pctx.stroke();
              }

              /* Pilar batu kiri & kanan portal */
              const pillarW = outerR - innerR;
              [cx - outerR, cx + innerR].forEach((pxStart, sideIdx) => {
                const blockCount = 7;
                const bh = (pillarBottomY - archTopY) / blockCount;
                for (let b = 0; b < blockCount; b++) {
                  const by = archTopY + b * bh;
                  const sVal = 32 + Math.floor(prnd() * 14);
                  pctx.fillStyle = `rgb(${sVal - 3}, ${sVal + 3}, ${sVal + 13})`;
                  pctx.fillRect(pxStart + 1.5, by + 1.5, pillarW - 3, bh - 3);
                  pctx.fillStyle = 'rgba(206, 236, 255, 0.08)';
                  pctx.fillRect(pxStart + 2, by + 2, pillarW - 4, 2.5);
                  pctx.strokeStyle = 'rgba(0, 0, 0, 0.78)';
                  pctx.lineWidth = 2;
                  pctx.strokeRect(pxStart + 1.5, by + 1.5, pillarW - 3, bh - 3);

                  const edgeX = sideIdx === 0 ? pxStart + pillarW - 3 : pxStart + 3;
                  const glow = pctx.createLinearGradient(edgeX, by, sideIdx === 0 ? edgeX - 18 : edgeX + 18, by);
                  glow.addColorStop(0, 'rgba(104, 220, 255, 0.6)');
                  glow.addColorStop(1, 'rgba(104, 220, 255, 0)');
                  pctx.fillStyle = glow;
                  pctx.fillRect(sideIdx === 0 ? edgeX - 18 : edgeX, by + 2, 18, bh - 4);
                }
              });

              /* Segmen rune Elder Futhark yang eksplisit agar tajam di semua ukuran */
              const runeSegments = [
                [[-4, -9, -4, 9], [-4, -8, 5, -3], [-4, -2, 4, 3]],
                [[0, -9, 0, 9], [-6, -2, 0, 3], [6, -2, 0, 3]],
                [[-5, -9, 5, -9], [0, -9, 0, 9], [-5, -3, 0, -9], [5, -3, 0, -9]],
                [[-5, -8, 5, 8], [5, -8, -5, 8]],
                [[-4, -9, -4, 9], [-4, -9, 4, -4], [4, -4, -4, 1], [-4, 1, 5, 9]],
                [[0, -9, -6, -1], [-6, -1, 0, 7], [0, 7, 6, -1], [6, -1, 0, -9]],
                [[-4, -9, -4, 9], [-4, -4, 5, 0], [5, 0, -4, 4]],
                [[-5, -8, -5, 8], [5, -8, 5, 8], [-5, -8, 5, 8], [5, -8, -5, 8]]
              ];
              function drawGlowingRune(rx, ry, angle, idx, scale) {
                const segs = runeSegments[idx % runeSegments.length];
                pctx.save();
                pctx.translate(rx, ry);
                pctx.rotate(angle);
                pctx.scale(scale, scale);
                pctx.lineCap = 'round';
                pctx.lineJoin = 'round';
                [
                  ['rgba(52, 198, 255, 0.32)', 7.2],
                  ['rgba(96, 224, 255, 0.78)', 3.4],
                  ['rgba(228, 252, 255, 0.98)', 1.5]
                ].forEach(([stroke, width]) => {
                  pctx.strokeStyle = stroke;
                  pctx.lineWidth = width;
                  pctx.beginPath();
                  segs.forEach(([x1, y1, x2, y2]) => {
                    pctx.moveTo(x1, y1);
                    pctx.lineTo(x2, y2);
                  });
                  pctx.stroke();
                });
                pctx.restore();
              }

              const runeR = (outerR + innerR) / 2;
              for (let i = 0; i < 11; i++) {
                const ang = Math.PI + ((i + 0.5) / 11) * Math.PI;
                drawGlowingRune(cx + Math.cos(ang) * runeR, archTopY + Math.sin(ang) * runeR, ang + Math.PI / 2, i, 1.0);
              }
              for (let i = 0; i < 7; i++) {
                const ry = archTopY + 24 + i * 48;
                drawGlowingRune(cx - runeR, ry, 0, i + 2, 1.02);
                drawGlowingRune(cx + runeR, ry, 0, i + 5, 1.02);
              }

              /* Pendaran lantai altar dan vignet tepi agar menyatu mulus */
              const floorGrad = pctx.createRadialGradient(cx, pillarBottomY + 6, 20, cx, pillarBottomY + 6, 230);
              floorGrad.addColorStop(0, 'rgba(98, 220, 255, 0.48)');
              floorGrad.addColorStop(0.56, 'rgba(22, 66, 98, 0.38)');
              floorGrad.addColorStop(1, 'rgba(10, 14, 18, 0)');
              pctx.fillStyle = floorGrad;
              pctx.fillRect(0, pillarBottomY - 40, 600, 110);

              const vGrad = pctx.createRadialGradient(cx, 295, 145, cx, 295, 330);
              vGrad.addColorStop(0, 'rgba(10, 11, 12, 0)');
              vGrad.addColorStop(0.72, 'rgba(12, 10, 9, 0.25)');
              vGrad.addColorStop(1, 'rgba(13, 10, 8, 0.94)');
              pctx.fillStyle = vGrad;
              pctx.fillRect(0, 0, 600, 620);

              result.portal = `url("${portal.toDataURL('image/png')}")`;
            } catch (err) {
              console.warn('[Tas] Pembuatan tekstur prosedural gagal:', err);
            }
            return result;
          }

          const tex = generateTextures();
          if (tex.leather) layar.style.setProperty('--tas-tex-leather', tex.leather);
          if (tex.bronze) layar.style.setProperty('--tas-tex-bronze', tex.bronze);
          if (tex.stone) layar.style.setProperty('--tas-tex-stone', tex.stone);
          if (tex.slate) layar.style.setProperty('--tas-tex-slate', tex.slate);
          if (tex.portal) layar.style.setProperty('--tas-tex-portal', tex.portal);

          const prevCss = document.getElementById('tas-css');
          if (prevCss) prevCss.remove();

          const css = document.createElement('style');
          css.id = 'tas-css';
          css.textContent = `
            @keyframes tas-sheen {
              0% { transform: translateX(-165%) skewX(-24deg); opacity: 0; }
              32% { opacity: 0.46; }
              100% { transform: translateX(265%) skewX(-24deg); opacity: 0; }
            }
            @keyframes tas-rune-spin {
              0% { transform: translate(-50%, 50%) rotateX(72deg) rotateZ(0deg); }
              100% { transform: translate(-50%, 50%) rotateX(72deg) rotateZ(360deg); }
            }
            @keyframes tas-mote-rise {
              0% { transform: translate(-50%, 16px) scale(0.9); opacity: 0; }
              25% { opacity: 0.88; }
              80% { opacity: 0.42; }
              100% { transform: translate(-50%, -96px) scale(1.1); opacity: 0; }
            }
            @keyframes tas-popup-in {
              0% { opacity: 0; transform: translateY(4px) scale(0.98); }
              100% { opacity: 1; transform: translateY(0) scale(1); }
            }

            #inventory-screen {
              --tas-gold-hi: #f6dc93;
              --tas-gold: #c99d4b;
              --tas-gold-dim: #6e5326;
              --tas-emerald: #88e257;
              --tas-cyan: #52c6ff;
              --tas-ivory: #ede2cb;
              --tas-font-display: Georgia, 'Palatino Linotype', 'Book Antiqua', serif;
              background: radial-gradient(ellipse 85% 75% at 50% 45%, rgba(28, 22, 16, 0.7) 0%, rgba(10, 8, 6, 0.88) 64%, rgba(4, 3, 2, 0.96) 100%) !important;
              color: var(--tas-ivory);
            }

            #inventory-screen * {
              scrollbar-width: thin;
              scrollbar-color: #9e7732 #110d09;
            }
            #inventory-screen *::-webkit-scrollbar { width: 7px; height: 7px; }
            #inventory-screen *::-webkit-scrollbar-track { background: #110d09; border-radius: 4px; }
            #inventory-screen *::-webkit-scrollbar-thumb {
              background: linear-gradient(180deg, #b88c3e, #66491c);
              border: 1px solid #261c0f;
              border-radius: 4px;
            }

