import pathlib
import sys

TARGET_FILE = pathlib.Path("apps/game/parts/018d2_inventory_3d.txt")
MARKER = "TAS_RPG_REDESIGN_V2"

NEW_METHOD = r"""        _pasangTas(layar) {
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
        }"""


def find_method_end(text: str, start_idx: int) -> int:
    """Mencari posisi penutup blok method berdasarkan keseimbangan kurung kurawal."""
    open_idx = text.find("{", start_idx)
    if open_idx == -1:
        sys.exit("BATAL: kurung kurawal pembuka _pasangTas tidak ditemukan.")
    depth = 0
    in_str = None
    i = open_idx
    n = len(text)
    while i < n:
        ch = text[i]
        if in_str:
            if ch == "\\":
                i += 2
                continue
            if ch == in_str:
                in_str = None
        else:
            if ch in ("'", '"', "`"):
                in_str = ch
            elif ch == "/" and i + 1 < n and text[i + 1] == "/":
                end_line = text.find("\n", i)
                i = n if end_line == -1 else end_line + 1
                continue
            elif ch == "/" and i + 1 < n and text[i + 1] == "*":
                end_blk = text.find("*/", i + 2)
                i = n if end_blk == -1 else end_blk + 2
                continue
            elif ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
                if depth == 0:
                    return i + 1
        i += 1
    sys.exit("BATAL: kurung kurawal penutup _pasangTas tidak ditemukan.")


def main() -> None:
    if not TARGET_FILE.exists():
        sys.exit("BATAL: apps/game/parts/018d2_inventory_3d.txt tidak ditemukan. Jalankan tools/pasang_tas.py terlebih dahulu.")

    content = TARGET_FILE.read_bytes().decode()
    if MARKER in content:
        print("INFO: Redesign V2 sudah terpasang. Dilewati.")
        return

    anchor = "        _pasangTas(layar) {"
    if content.count(anchor) != 1:
        sys.exit("BATAL: tanda _pasangTas(layar) tidak ditemukan secara tunggal.")

    eol = "\r\n" if "\r\n" in content else "\n"
    start_idx = content.index(anchor)
    end_idx = find_method_end(content, start_idx)

    replacement = NEW_METHOD.replace("\n", eol)
    updated = content[:start_idx] + replacement + content[end_idx:]
    TARGET_FILE.write_bytes(updated.encode())
    print("TERPASANG V2")


if __name__ == "__main__":
    main()