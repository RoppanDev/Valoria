import pathlib
import sys


def detect_parts_dir() -> pathlib.Path:
    candidates = [pathlib.Path("apps/game/parts"), pathlib.Path(".")]
    for path in candidates:
        if (path / "001_doctype_html.txt").exists() and (path / "003_inventory_gaya_gta_referensi.txt").exists():
            return path
    sys.exit("BATAL: folder parts (apps/game/parts) tidak ditemukan.")


def find_part(parts_dir: pathlib.Path, prefix: str) -> pathlib.Path:
    matches = sorted(parts_dir.glob(f"{prefix}*.txt"))
    if len(matches) != 1:
        sys.exit(f"BATAL: berkas dengan awalan '{prefix}' ditemukan {len(matches)} buah.")
    return matches[0]


def read_normalized(path: pathlib.Path):
    raw = path.read_bytes().decode("utf-8")
    newline = "\r\n" if "\r\n" in raw else "\n"
    return raw.replace("\r\n", "\n"), newline


def write_normalized(path: pathlib.Path, content: str, newline: str):
    if newline != "\n":
        content = content.replace("\n", newline)
    path.write_bytes(content.encode("utf-8"))


def replace_exact(content: str, old: str, new: str, label: str) -> str:
    count = content.count(old)
    if count != 1:
        sys.exit(f"BATAL: penanda '{label}' ditemukan {count} kali (harus 1).")
    return content.replace(old, new, 1)


def replace_between(content: str, start_anchor: str, end_anchor: str, replacement: str, label: str) -> str:
    if content.count(start_anchor) != 1:
        sys.exit(f"BATAL: penanda awal '{label}' tidak unik.")
    start_idx = content.index(start_anchor)
    end_idx = content.find(end_anchor, start_idx + len(start_anchor))
    if end_idx == -1:
        sys.exit(f"BATAL: penanda akhir '{label}' tidak ditemukan setelah penanda awal.")
    return content[:start_idx] + replacement + content[end_idx:]


UNIFIED_HUD_CSS = r'''
    /* =====================================================================
       VALORIA FANTASY RPG HUD & UI — TEMA EMAS-PERUNGGU TERPADU (PC & MOBILE)
       ===================================================================== */
    :root {
      --bg-panel: rgba(21, 16, 11, 0.9);
      --bg-panel-solid: #1e1711;
      --bg-card: rgba(34, 26, 18, 0.9);
      --border-gold: rgba(208, 168, 86, 0.56);
      --border-gold-bright: #f5d88b;
      --text-parchment: #f3ebd9;
      --text-muted: #a69577;
      --accent-gold: #f5d88b;
      --accent-gold-deep: #8f621f;
      --hp-low: #9d2424;
      --hp-high: #d94a38;
      --stamina-low: #2b6e44;
      --stamina-high: #52c46c;
      --buff-blue: #3ca3f7;
      --danger: #e85545;
      --success: #58c973;
      --shadow-deep: 0 10px 28px rgba(0, 0, 0, 0.52);
      --radius-md: 10px;
      --radius-sm: 7px;
      --font-display: 'Cinzel', 'Palatino Linotype', 'Book Antiqua', Georgia, 'Times New Roman', serif;
      --font-ui: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    }

    /* Penyeragaman panel, tombol, modal, dan toast dari aksen #ff4d6a ke emas-perunggu */
    .med-panel {
      background: linear-gradient(180deg, rgba(30, 23, 17, 0.92), rgba(18, 13, 9, 0.94));
      border: 1px solid rgba(214, 168, 86, 0.55);
      border-radius: 10px;
      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(245, 216, 139, 0.16);
      clip-path: none;
    }

    .icon-btn, .shop-btn, .btn-primary, .gold-badge, .hud-chip {
      font-family: var(--font-display);
      border-radius: 7px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      font-weight: 700;
    }

    .icon-btn {
      background: linear-gradient(180deg, rgba(38, 29, 20, 0.92), rgba(20, 15, 10, 0.94));
      border: 1px solid rgba(214, 168, 86, 0.58);
      color: #f3ebd9;
      height: 34px;
      min-width: 34px;
      padding: 0 10px;
      font-size: 11px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.36), inset 0 1px 0 rgba(245, 216, 139, 0.14);
    }

    .icon-btn:hover, .icon-btn.active {
      background: linear-gradient(180deg, rgba(84, 60, 27, 0.95), rgba(45, 32, 15, 0.96));
      border-color: #f5d88b;
      color: #fff5d6;
      box-shadow: 0 0 12px rgba(245, 216, 139, 0.24);
      transform: translateY(-1px);
    }

    .icon-btn.is-muted {
      opacity: 0.62;
      border-color: rgba(166, 149, 119, 0.45);
      color: #c2b296;
    }

    .shop-btn, .btn-primary {
      background: linear-gradient(180deg, #f3d280, #b88229);
      border: 1px solid #ffe7a8;
      color: #1a1208;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 248, 224, 0.45);
      clip-path: none;
    }

    .shop-btn:hover:not(:disabled), .btn-primary:hover {
      background: linear-gradient(180deg, #fae29c, #cf9635);
      filter: brightness(1.04);
      transform: translateY(-1px);
    }

    .shop-btn.secondary {
      background: linear-gradient(180deg, #3f3122, #261d14);
      border: 1px solid rgba(214, 168, 86, 0.62);
      color: #f3ebd9;
    }

    .shop-btn.equipped {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(166, 149, 119, 0.35);
      color: #a69577;
    }

    .gold-badge {
      background: linear-gradient(180deg, rgba(44, 32, 16, 0.92), rgba(21, 15, 9, 0.92));
      border: 1px solid rgba(214, 168, 86, 0.62);
      color: #f5d88b;
    }

    .key-badge {
      background: linear-gradient(180deg, #f3d280, #b88229);
      color: #1a1208;
      border-radius: 5px;
      border: 1px solid #ffe7a8;
      box-shadow: 0 2px 0 #5f3f13;
      font-family: var(--font-display);
    }

    .hint-chip kbd {
      background: rgba(245, 216, 139, 0.08);
      border: 1px solid rgba(214, 168, 86, 0.45);
      border-radius: 4px;
      color: #f5d88b;
    }

    .shop-header {
      background: linear-gradient(180deg, rgba(46, 34, 20, 0.9), rgba(24, 18, 12, 0.92));
      border-bottom: 1px solid rgba(214, 168, 86, 0.36);
    }

    .shop-title-wrap h2, .shop-section h3, .small-modal h2 {
      font-family: var(--font-display);
      color: #f5d88b;
      letter-spacing: 0.12em;
    }

    .shop-item {
      border-radius: 8px;
      background: rgba(14, 10, 7, 0.56);
      border: 1px solid rgba(198, 152, 74, 0.34);
    }

    .shop-npc-badge {
      border-radius: 6px;
      background: linear-gradient(180deg, #e2b85f, #9c6f22);
      color: #1a1208;
      font-weight: 800;
    }

    .title-eyebrow {
      color: #f5d88b;
      letter-spacing: 0.24em;
    }

    .buff-pill {
      border-radius: 999px;
      background: linear-gradient(135deg, rgba(42, 31, 16, 0.92), rgba(22, 16, 10, 0.92));
      border: 1px solid rgba(245, 216, 139, 0.62);
      color: #f5d88b;
      font-family: var(--font-display);
      font-size: 10px;
      letter-spacing: 0.06em;
      padding: 4px 10px;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.42);
    }

    .pip {
      border-radius: 3px;
      border-color: rgba(214, 168, 86, 0.48);
    }
    .pip.filled {
      background: #f5d88b;
      border-color: #ffe8a8;
      box-shadow: 0 0 6px rgba(245, 216, 139, 0.45);
    }

    /* Penyeragaman aturan legacy inventory agar selaras dengan 018d2 */
    #inv-panel {
      background: #171410 !important;
      border-color: rgba(214, 168, 86, 0.56) !important;
    }
    .inv-head {
      color: #f5d88b;
      border-bottom-color: rgba(214, 168, 86, 0.34);
    }
    #inv-body > section {
      border-right-color: rgba(214, 168, 86, 0.28);
    }
    .inv-tab.on, .inv-q.eq {
      border-color: #f2c96b;
      background: rgba(200, 148, 61, 0.24);
      color: #fff4d1;
    }
    .inv-cell.sel, button.inv-ps:hover, .inv-slot:hover, .wd-c:hover, .wd-c.on {
      border-color: #f2c96b;
    }
    .wd-c.on {
      background: rgba(200, 148, 61, 0.16);
    }
    .inv-slot em {
      color: #f5d88b;
    }
    .inv-detail, .inv-ph, .sn {
      border-left-color: #c8943d;
    }
    .sbf small {
      color: #f5d88b;
    }
    button.inv-ps:hover i {
      color: #f5d88b;
    }

    /* =====================================================================
       TATA LETAK HUD DESKTOP (PC) — MMO RPG
       ===================================================================== */
    #compass-wrap {
      display: flex !important;
      position: fixed;
      top: calc(env(safe-area-inset-top, 0px) + 8px);
      left: 50%;
      transform: translateX(-50%);
      z-index: 30;
      padding: 2px 12px;
      border-radius: 999px;
      background: linear-gradient(180deg, rgba(24, 18, 12, 0.78), rgba(14, 10, 7, 0.62)) !important;
      border: 1px solid rgba(214, 168, 86, 0.42) !important;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4) !important;
      pointer-events: none;
    }

    #compass-strip {
      position: relative;
      width: 224px;
      height: 24px;
      overflow: hidden;
      border: 0;
      background: transparent;
      mask-image: linear-gradient(90deg, transparent 0%, #000 14%, #000 86%, transparent 100%);
      -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 14%, #000 86%, transparent 100%);
    }

    #compass-wrap::after {
      content: '';
      position: absolute;
      left: 50%;
      bottom: -3px;
      transform: translateX(-50%);
      width: 0;
      height: 0;
      border-left: 4px solid transparent;
      border-right: 4px solid transparent;
      border-bottom: 5px solid #f5d88b;
    }

    .compass-tick {
      top: 3px;
      font-family: var(--font-display);
      font-size: 11px;
      letter-spacing: 0.04em;
      color: #d2c19c;
    }
    .compass-tick.cardinal {
      color: #f5d88b;
      font-size: 12.5px;
    }
    .compass-tick.marker-village {
      color: #7ee39b;
    }
    .compass-tick.marker-enemy {
      color: #ff6e5e;
    }

    /* Kiri bawah (PC): Minimap berbingkai perunggu-emas + 4 ring vital */
    #gta-hud {
      position: fixed;
      left: calc(env(safe-area-inset-left, 0px) + 16px);
      bottom: calc(env(safe-area-inset-bottom, 0px) + 16px);
      top: auto;
      width: 196px;
      z-index: 28;
      display: flex;
      flex-direction: column;
      gap: 6px;
      pointer-events: none;
    }

    #minimap-wrap {
      position: relative;
      width: 100%;
      aspect-ratio: 1;
      border-radius: 12px;
      border: 2px solid #c8943d;
      outline: 1px solid rgba(21, 16, 11, 0.9);
      background: #1a140e;
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.56), inset 0 0 0 1px rgba(245, 216, 139, 0.28);
      clip-path: none;
      overflow: hidden;
    }

    #minimap-wrap::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: 10px;
      box-shadow: inset 0 0 18px rgba(0, 0, 0, 0.6);
      pointer-events: none;
    }

    #minimap-zone {
      top: 7px;
      padding: 3px 9px;
      border-radius: 999px;
      background: rgba(21, 16, 11, 0.88);
      border: 1px solid rgba(214, 168, 86, 0.58);
      font-family: var(--font-display);
      font-size: 9px;
      letter-spacing: 0.08em;
      color: #f5d88b;
    }

    #vitals {
      background: rgba(21, 16, 11, 0.72) !important;
      border: 1px solid rgba(214, 168, 86, 0.36) !important;
      border-radius: 10px !important;
      padding: 6px 4px 5px !important;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.38) !important;
    }

    #vitals .vital-ring {
      background: rgba(12, 9, 6, 0.65) !important;
      box-shadow: inset 0 0 0 1px rgba(214, 168, 86, 0.28) !important;
    }

    .vital span {
      font-family: var(--font-ui);
      font-size: 9px;
      color: #f3ebd9;
      letter-spacing: 0.01em;
    }

    #buff-container {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      min-height: 0;
    }

    /* Kanan atas: Bar aksi tunggal (#hud-actions) + Gold badge di bawahnya */
    #hud-actions {
      display: flex !important;
      position: fixed;
      top: calc(env(safe-area-inset-top, 0px) + 12px);
      right: calc(env(safe-area-inset-right, 0px) + 16px);
      z-index: 36;
      align-items: center;
      gap: 6px;
      pointer-events: auto;
    }

    #hud-actions .icon-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      height: 34px;
      padding: 0 10px;
      white-space: nowrap;
    }

    #hud-actions .icon-btn svg {
      flex: 0 0 15px;
      pointer-events: none;
    }

    #money-hud {
      position: fixed;
      top: calc(env(safe-area-inset-top, 0px) + 52px);
      right: calc(env(safe-area-inset-right, 0px) + 16px);
      z-index: 32;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-width: 112px;
      padding: 15px 12px 6px;
      border-radius: 10px;
      font: 800 16px var(--font-ui);
      color: #fff4c8;
      background: linear-gradient(145deg, rgba(44, 31, 14, 0.92), rgba(18, 13, 9, 0.92));
      border: 1px solid rgba(214, 168, 86, 0.62);
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(245, 216, 139, 0.22);
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.85);
      pointer-events: none;
    }

    #money-hud::before {
      width: 18px;
      height: 18px;
      flex: 0 0 18px;
    }

    #money-hud::after {
      content: 'GOLD';
      top: 4px;
      font-family: var(--font-display);
      font-size: 7.5px;
      letter-spacing: 0.16em;
      color: #f5d88b;
    }

    #money-hud small {
      color: #f5d88b;
      font-size: 10px;
    }

    #debug-panel {
      position: fixed;
      top: calc(env(safe-area-inset-top, 0px) + 106px);
      right: calc(env(safe-area-inset-right, 0px) + 16px);
      z-index: 35;
    }

    /* Hotbar senjata bawah tengah */
    #weapon-bar {
      position: fixed;
      bottom: calc(env(safe-area-inset-bottom, 0px) + 16px);
      left: 50%;
      transform: translateX(-50%);
      z-index: 29;
      display: flex;
      gap: 7px;
      padding: 6px;
      border-radius: 12px;
      background: rgba(18, 13, 9, 0.72);
      border: 1px solid rgba(214, 168, 86, 0.36);
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.42);
    }

    .weapon-slot {
      border-radius: 9px;
      width: 52px;
      height: 52px;
      background: linear-gradient(180deg, rgba(34, 26, 18, 0.9), rgba(16, 12, 8, 0.92));
      border: 1px solid rgba(198, 152, 74, 0.38);
      box-shadow: inset 0 1px 0 rgba(245, 216, 139, 0.1);
    }

    .weapon-slot:hover {
      border-color: #f5d88b;
      transform: translateY(-2px);
    }

    .weapon-slot.active {
      background: linear-gradient(180deg, rgba(96, 68, 28, 0.92), rgba(42, 30, 14, 0.94));
      border: 1.5px solid #f5d88b;
      box-shadow: 0 0 14px rgba(245, 216, 139, 0.32), inset 0 0 8px rgba(245, 216, 139, 0.18);
      transform: translateY(-2px);
    }

    .slot-key {
      color: #f5d88b;
    }

    /* Toast sistem & error ramping tepat di bawah kompas */
    #toast-container {
      top: calc(env(safe-area-inset-top, 0px) + 42px);
      width: min(88vw, 340px);
      gap: 5px;
      z-index: 60;
    }

    .toast {
      padding: 6px 12px;
      border-radius: 8px;
      background: rgba(21, 16, 11, 0.92);
      border: 1px solid rgba(214, 168, 86, 0.48);
      border-left: 3px solid #c8943d;
      color: #f3ebd9;
      font-family: var(--font-ui);
      font-size: 11.5px;
      font-weight: 600;
      letter-spacing: 0.02em;
      text-transform: none;
      text-align: center;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.42);
    }
    .toast.success { border-left-color: #58c973; color: #daf8e1; }
    .toast.error { border-left-color: #e85545; color: #ffd4cf; }

    /* Feed loot, panen, beli, jual, tempa, & pemakaian item */
    #loot-feed {
      position: fixed;
      right: calc(env(safe-area-inset-right, 0px) + 16px);
      bottom: calc(env(safe-area-inset-bottom, 0px) + 22px);
      z-index: 33;
      width: 244px;
      display: flex;
      flex-direction: column-reverse;
      gap: 6px;
      pointer-events: none;
    }

    .loot-item {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 7px 11px;
      border-radius: 9px;
      background: linear-gradient(90deg, rgba(24, 18, 12, 0.9), rgba(16, 12, 8, 0.84));
      border: 1px solid rgba(214, 168, 86, 0.42);
      border-right: 3px solid #c8943d;
      box-shadow: 0 5px 14px rgba(0, 0, 0, 0.4);
      color: #f3ebd9;
      font-family: var(--font-ui);
      animation: vsLootIn 0.24s cubic-bezier(0.22, 1, 0.36, 1) both;
      transition: opacity 0.35s ease, transform 0.35s ease;
    }

    .loot-item.is-leaving {
      opacity: 0;
      transform: translateX(18px);
    }

    .loot-item.loot-gold { border-right-color: #f5d88b; }
    .loot-item.loot-crop { border-right-color: #67d17e; }
    .loot-item.loot-buy { border-right-color: #4fb8ff; }
    .loot-item.loot-forge { border-right-color: #ffae4f; }
    .loot-item.loot-use { border-right-color: #d2c19c; }
    .loot-item.loot-spend { border-right-color: #e86c5a; }

    .loot-ico {
      width: 24px;
      height: 24px;
      flex: 0 0 24px;
      display: grid;
      place-items: center;
      font-size: 15px;
      border-radius: 6px;
      background: rgba(245, 216, 139, 0.1);
      border: 1px solid rgba(214, 168, 86, 0.3);
    }

    .loot-meta {
      min-width: 0;
      flex: 1;
      display: flex;
      flex-direction: column;
      line-height: 1.18;
    }

    .loot-name {
      font-size: 11.5px;
      font-weight: 700;
      color: #f3ebd9;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .loot-note {
      font-size: 9.5px;
      color: #a69577;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .loot-qty {
      font-family: var(--font-display);
      font-size: 12px;
      font-weight: 800;
      color: #f5d88b;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    .loot-item.loot-use .loot-qty,
    .loot-item.loot-spend .loot-qty { color: #e89b8d; }
    .loot-item.loot-crop .loot-qty { color: #7ee39b; }

    @keyframes vsLootIn {
      from { opacity: 0; transform: translateX(22px); }
      to { opacity: 1; transform: translateX(0); }
    }

    /* Penyeragaman UI Farm (022) & Sapaan NPC (018e) */
    #farm-bar button {
      background: linear-gradient(180deg, rgba(36, 27, 18, 0.94), rgba(18, 13, 9, 0.96)) !important;
      border: 1px solid #c8943d !important;
      color: #f5d88b !important;
      border-radius: 8px !important;
      font-family: var(--font-ui) !important;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.44);
    }

    #farm-shop > div {
      background: linear-gradient(180deg, #1e1711, #140f0a) !important;
      border: 1px solid rgba(214, 168, 86, 0.65) !important;
      color: #f3ebd9 !important;
      box-shadow: 0 18px 46px rgba(0, 0, 0, 0.7);
    }

    #farm-shop button {
      border-color: rgba(214, 168, 86, 0.46) !important;
      background: #2b2117 !important;
      color: #f3ebd9 !important;
    }

    #farm-shop [data-tab][style*="#3f8f4a"],
    #farm-shop [data-tab][style*="rgb(63, 143, 74)"] {
      background: linear-gradient(180deg, #c8943d, #7f571d) !important;
      border-color: #f5d88b !important;
      color: #161008 !important;
      font-weight: 700;
    }

    #farm-shop [data-body] > div {
      border-bottom-color: rgba(198, 152, 74, 0.24) !important;
    }

    #npc-sapa {
      background: rgba(21, 16, 11, 0.9) !important;
      border: 1px solid rgba(214, 168, 86, 0.54) !important;
      color: #f3ebd9 !important;
      font-family: var(--font-ui);
      font-size: 12px;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.46);
    }

    /* Mode edit layout di Pengaturan */
    body.ui-layout-edit #minimap-wrap,
    body.ui-layout-edit #vitals,
    body.ui-layout-edit #compass-wrap,
    body.ui-layout-edit #weapon-bar,
    body.ui-layout-edit #money-hud,
    body.ui-layout-edit #hud-actions,
    body.ui-layout-edit #loot-feed {
      outline: 2px dashed #f5d88b;
      outline-offset: 4px;
      cursor: grab;
      touch-action: none;
      pointer-events: auto;
    }

    body.ui-layout-edit #minimap-wrap::after,
    body.ui-layout-edit #vitals::after,
    body.ui-layout-edit #compass-wrap::after,
    body.ui-layout-edit #weapon-bar::after,
    body.ui-layout-edit #money-hud::after,
    body.ui-layout-edit #hud-actions::after,
    body.ui-layout-edit #loot-feed::after {
      content: 'GESER';
      position: absolute;
      font-size: 9px;
      color: #f5d88b;
      background: rgba(21, 16, 11, 0.92);
      border: 1px solid rgba(214, 168, 86, 0.6);
      padding: 2px 5px;
      border-radius: 4px;
      z-index: 100;
    }

    /* =====================================================================
       TATA LETAK HUD MOBILE / LAYAR SENTUH — TANPA CHAT, JOYSTICK LEGA
       ===================================================================== */
    @media (max-width: 900px), (pointer: coarse) {
      #compass-wrap {
        top: calc(env(safe-area-inset-top, 0px) + 4px);
        padding: 1px 8px;
      }

      #compass-strip {
        width: 152px;
        height: 20px;
      }

      .compass-tick { font-size: 9.5px; top: 2px; }
      .compass-tick.cardinal { font-size: 11px; }

      #gta-hud {
        left: calc(env(safe-area-inset-left, 0px) + 8px);
        top: calc(env(safe-area-inset-top, 0px) + 6px);
        bottom: auto;
        width: 132px;
        gap: 4px;
      }

      #minimap-wrap {
        width: 100%;
        border-radius: 10px;
      }

      #minimap-zone {
        font-size: 7.5px;
        padding: 2px 6px;
        top: 5px;
      }

      #vitals {
        padding: 4px 2px 3px !important;
        gap: 2px;
        border-radius: 8px !important;
      }

      .vital-ring {
        width: 26px;
        height: 26px;
        flex: 0 0 26px;
      }

      .vital-ring i, .vital-ring i svg {
        width: 12px;
        height: 12px;
      }

      .vital span {
        font-size: 7px;
      }

      #hud-actions {
        top: calc(env(safe-area-inset-top, 0px) + 6px);
        right: calc(env(safe-area-inset-right, 0px) + 8px);
        gap: 4px;
      }

      #hud-actions .icon-btn {
        height: 32px;
        min-width: 32px;
        padding: 0 8px;
        font-size: 10px;
      }

      #money-hud {
        top: calc(env(safe-area-inset-top, 0px) + 43px);
        right: calc(env(safe-area-inset-right, 0px) + 8px);
        min-width: 92px;
        padding: 13px 10px 5px;
        font-size: 13.5px;
        gap: 6px;
      }

      #money-hud::before {
        width: 14px;
        height: 14px;
        flex: 0 0 14px;
      }

      #toast-container {
        top: calc(env(safe-area-inset-top, 0px) + 32px);
        width: min(78vw, 250px);
      }

      .toast {
        font-size: 10px;
        padding: 4px 9px;
      }

      #loot-feed {
        right: calc(env(safe-area-inset-right, 0px) + 8px);
        top: calc(env(safe-area-inset-top, 0px) + 84px);
        bottom: auto;
        width: 168px;
        flex-direction: column;
        gap: 4px;
      }

      .loot-item {
        padding: 5px 8px;
        gap: 6px;
        border-radius: 7px;
      }

      .loot-ico { width: 20px; height: 20px; flex-basis: 20px; font-size: 12px; }
      .loot-name { font-size: 10px; }
      .loot-note { font-size: 8.5px; }
      .loot-qty { font-size: 10.5px; }

      #joystick-zone {
        left: calc(env(safe-area-inset-left, 0px) + 14px);
        bottom: calc(env(safe-area-inset-bottom, 0px) + 16px);
        width: 112px;
        height: 112px;
        background: rgba(21, 16, 11, 0.44);
        border: 2px solid rgba(214, 168, 86, 0.54);
      }

      #touch-buttons {
        right: calc(env(safe-area-inset-right, 0px) + 12px);
        bottom: calc(env(safe-area-inset-bottom, 0px) + 14px);
        width: 140px;
        height: 180px;
      }

      #weapon-bar {
        bottom: calc(env(safe-area-inset-bottom, 0px) + 12px);
        padding: 4px;
        gap: 5px;
        border-radius: 10px;
      }

      .weapon-slot {
        width: 44px;
        height: 44px;
        padding: 4px;
        border-radius: 8px;
      }

      #farm-bar {
        bottom: calc(env(safe-area-inset-bottom, 0px) + 74px) !important;
        max-width: 58vw !important;
      }

      #interact-prompt {
        bottom: calc(env(safe-area-inset-bottom, 0px) + 132px);
        padding: 5px 10px;
        font-size: 11px;
      }

      #npc-sapa {
        bottom: calc(env(safe-area-inset-bottom, 0px) + 178px) !important;
        max-width: 72vw !important;
        padding: 7px 11px !important;
        font-size: 11px !important;
      }

      #debug-panel {
        top: calc(env(safe-area-inset-top, 0px) + 88px);
        right: calc(env(safe-area-inset-right, 0px) + 8px);
        width: 210px;
      }
    }

    @media (max-width: 680px) {
      #hud-actions .hud-btn-label,
      #btn-f3 {
        display: none;
      }

      #hud-actions .icon-btn {
        padding: 0;
        width: 32px;
        min-width: 32px;
      }

      #gta-hud {
        width: 108px;
      }

      #compass-strip {
        width: 114px;
      }

      #loot-feed {
        width: 148px;
      }

      #weapon-bar {
        gap: 4px;
      }

      .weapon-slot {
        width: 38px;
        height: 38px;
      }
    }

    @media (max-width: 420px) {
      #gta-hud { width: 96px; }
      #compass-strip { width: 100px; }
      #hud-actions .icon-btn { width: 29px; min-width: 29px; height: 29px; }
      #money-hud { top: calc(env(safe-area-inset-top, 0px) + 39px); min-width: 82px; font-size: 12px; }
      #loot-feed { top: calc(env(safe-area-inset-top, 0px) + 78px); width: 136px; }
    }

    @media (prefers-reduced-motion: reduce) {
      .loot-item { animation: none !important; transition: none !important; }
    }
'''

NEW_HUD_ACTIONS = r'''    <!-- Tombol kanan atas (terpadu untuk PC dan mobile) -->
    <div id="hud-actions" aria-label="Menu cepat">
      <button id="btn-inventory" class="icon-btn" type="button" title="Tas (I)" aria-label="Tas">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>
        <span class="hud-btn-label">TAS</span>
      </button>
      <button id="btn-settings" class="icon-btn" type="button" title="Pengaturan (P / Esc)" aria-label="Pengaturan">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        <span class="hud-btn-label">ATUR</span>
      </button>
      <button id="btn-audio" class="icon-btn" type="button" title="Suara Aktif/Senyap" aria-label="Suara" aria-pressed="true">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
        <span class="hud-btn-label">AUDIO</span>
      </button>
      <button id="btn-f3" class="icon-btn" type="button" title="Toggle Debug Culling (F3)" aria-label="Debug F3">F3</button>
      <button id="btn-help" class="icon-btn" type="button" title="Panduan Kontrol" aria-label="Panduan Kontrol">?</button>
    </div>

    <!-- Feed log loot, panen, transaksi toko, dan penggunaan item -->
    <div id="loot-feed" aria-live="polite" aria-label="Log perolehan dan penggunaan item"></div>'''

NEW_SHOW_TOAST_AND_LOOT = r'''        showToast(msg, type = 'info') {
          const box = document.getElementById('toast-container');
          if (!box) return;
          while (box.children.length >= 3) box.firstElementChild.remove();
          const el = document.createElement('div');
          el.className = `toast ${type}`;
          el.textContent = msg;
          box.appendChild(el);
          setTimeout(() => el.remove(), 2450);
        },

        pushLoot(name, qty = 1, opts = {}) {
          const feed = document.getElementById('loot-feed');
          if (!feed) {
            const sign = qty > 0 ? `+${qty}` : `${qty}`;
            this.showToast(`${name} ${sign}`, qty < 0 ? 'info' : 'success');
            return;
          }
          const maxItems = window.innerWidth <= 900 ? 4 : 5;
          while (feed.children.length >= maxItems) {
            const oldest = feed.firstElementChild;
            if (!oldest) break;
            oldest.remove();
          }
          const kind = opts.kind || (qty < 0 ? 'use' : 'gold');
          const el = document.createElement('div');
          el.className = `loot-item loot-${kind}`;

          const ico = document.createElement('span');
          ico.className = 'loot-ico';
          ico.textContent = opts.icon || (kind === 'gold' ? '🪙' : kind === 'crop' ? '🌾' : kind === 'buy' ? '🛍' : kind === 'forge' ? '🔨' : '✦');

          const meta = document.createElement('div');
          meta.className = 'loot-meta';
          const title = document.createElement('span');
          title.className = 'loot-name';
          title.textContent = String(name || 'Item');
          meta.appendChild(title);
          if (opts.note) {
            const note = document.createElement('span');
            note.className = 'loot-note';
            note.textContent = String(opts.note);
            meta.appendChild(note);
          }

          const badge = document.createElement('span');
          badge.className = 'loot-qty';
          const num = Number(qty);
          if (opts.qtyText) badge.textContent = String(opts.qtyText);
          else if (kind === 'gold' || kind === 'spend') badge.textContent = `${num > 0 ? '+' : ''}${num} G`;
          else badge.textContent = `${num > 0 ? '+' : ''}${num}`;

          el.append(ico, meta, badge);
          feed.appendChild(el);
          setTimeout(() => el.classList.add('is-leaving'), 3200);
          setTimeout(() => el.remove(), 3600);
        },'''

NEW_DRAW_MINIMAP = r'''        drawMinimap(player, enemyMgr) {
          const cv = document.getElementById('minimap');
          if (!cv) return;
          const ctx = cv.getContext('2d');
          const W = cv.width;
          const c = W / 2;
          const MD = window.VALORIA_MAP_DATA;
          const viewSpan = MD ? Math.min(110, Math.max(76, Math.min(MD.width, MD.depth) * 0.42)) : 96;
          const k = W / viewSpan;
          const yaw = player.camYaw || 0;
          const cs = Math.cos(yaw);
          const sn = Math.sin(yaw);
          const px = player.position.x;
          const pz = player.position.z;
          const toScreen = (x, z) => {
            const dx = x - px;
            const dz = z - pz;
            return [c + (dx * cs - dz * sn) * k, c + (dx * sn + dz * cs) * k];
          };

          ctx.clearRect(0, 0, W, W);
          ctx.fillStyle = '#1c1711';
          ctx.fillRect(0, 0, W, W);

          ctx.save();
          ctx.translate(c, c);
          ctx.rotate(yaw);
          ctx.scale(k, k);
          ctx.translate(-px, -pz);

          if (MD && MD.bakeCanvas) {
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(MD.bakeCanvas, -MD.width * 0.5, -MD.depth * 0.5, MD.width, MD.depth);
            ctx.fillStyle = 'rgba(22, 16, 10, 0.1)';
            ctx.fillRect(-MD.width * 0.5, -MD.depth * 0.5, MD.width, MD.depth);

            // Zona aman & penanda NPC / toko dari data map Studio (024)
            (MD.entities || []).forEach((e) => {
              if (!e || e.hidden || !e.pos) return;
              const ex = e.pos[0];
              const ez = e.pos[2];
              if (e.assetId === 'safe_zone') {
                const rad = (e.meta && e.meta.radius) || Math.max((e.scale && e.scale[0]) || 1, (e.scale && e.scale[2]) || 1) * 4 || 12;
                ctx.beginPath();
                ctx.arc(ex, ez, rad, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(104, 214, 134, 0.08)';
                ctx.fill();
                ctx.setLineDash([2.2, 2.0]);
                ctx.lineWidth = 1.6 / k;
                ctx.strokeStyle = 'rgba(126, 227, 155, 0.8)';
                ctx.stroke();
                ctx.setLineDash([]);
              } else if (String(e.assetId).startsWith('npc_')) {
                ctx.beginPath();
                ctx.arc(ex, ez, 4.6 / k, 0, Math.PI * 2);
                ctx.fillStyle = '#f5d88b';
                ctx.fill();
                ctx.lineWidth = 1.4 / k;
                ctx.strokeStyle = '#1b1208';
                ctx.stroke();
              }
            });
          } else {
            // Fallback peta bawaan Desa Valoria saat VALORIA_MAP_DATA belum termuat
            const B = CONFIG.world.playBoundary;
            ctx.fillStyle = '#4c6d3d';
            ctx.fillRect(-B, -B, B * 2, B * 2);
            ctx.fillStyle = '#2d6d8c';
            ctx.fillRect(-57, -57, 114, 7);
            ctx.fillRect(-57, -50, 7, 100);
            ctx.fillRect(50, -50, 7, 100);
            ctx.fillRect(-54, 50, 49, 7);
            ctx.fillRect(5, 50, 49, 7);
            ctx.strokeStyle = '#b9aa8e';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-48, -48); ctx.lineTo(48, -48); ctx.lineTo(48, 48); ctx.lineTo(4, 48);
            ctx.moveTo(-4, 48); ctx.lineTo(-48, 48); ctx.lineTo(-48, -48);
            ctx.stroke();
            ctx.fillStyle = '#a89674';
            ctx.fillRect(-4.2, 48, 8.4, 11);
            ctx.fillStyle = '#7e7469';
            ctx.fillRect(-13, -11, 26, 22);
            ctx.fillStyle = '#afa493';
            ctx.fillRect(-8, -6, 16, 12);
            ctx.strokeStyle = '#c5ae82';
            ctx.lineWidth = 4.6;
            ctx.beginPath();
            ctx.moveTo(0, 64); ctx.lineTo(0, 27);
            ctx.moveTo(-25, 25); ctx.lineTo(25, 25);
            ctx.moveTo(-23, -23); ctx.lineTo(23, -23);
            ctx.moveTo(-23, -23); ctx.lineTo(-23, 25);
            ctx.moveTo(23, -23); ctx.lineTo(23, 25);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, 27, 8.5, 0, Math.PI * 2);
            ctx.fillStyle = '#d3cbb8';
            ctx.fill();
            MAP_CONFIG.village.houses.forEach((h) => {
              ctx.fillStyle = '#85583f';
              ctx.fillRect(h.x - 3.8, h.z - 3.3, 7.6, 6.6);
            });
            CONFIG.shops.forEach((sh) => {
              ctx.fillStyle = '#f0c965';
              ctx.fillRect(sh.x - 3, sh.z - 2.6, 6, 5.2);
            });
            ctx.beginPath();
            ctx.arc(0, 0, CONFIG.world.safeVillageRadius, 0, Math.PI * 2);
            ctx.setLineDash([2.5, 2.2]);
            ctx.lineWidth = 1.6 / k;
            ctx.strokeStyle = 'rgba(126, 227, 155, 0.72)';
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Penanda kios & petak lahan pertanian (022)
          if (window.Farm) {
            const st = window.Farm.stall && window.Farm.stall();
            if (st && st.position) {
              ctx.beginPath();
              ctx.arc(st.position.x, st.position.z, 4.6 / k, 0, Math.PI * 2);
              ctx.fillStyle = '#67d17e';
              ctx.fill();
              ctx.lineWidth = 1.4 / k;
              ctx.strokeStyle = '#14100a';
              ctx.stroke();
            }
            const plots = (window.Farm.plots && window.Farm.plots()) || [];
            plots.forEach((o) => {
              if (!o || !o.d) return;
              ctx.fillStyle = o.d.crop ? (o.d.g >= 1 ? '#f5d88b' : '#5cae48') : '#754b2c';
              ctx.fillRect(o.d.x - 1.6, o.d.z - 1.6, 3.2, 3.2);
            });
          }

          ctx.restore();

          // Garis bantu radar perunggu halus
          ctx.save();
          ctx.strokeStyle = 'rgba(245, 216, 139, 0.14)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(c, c, W * 0.34, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // Titik musuh aktif
          (enemyMgr && enemyMgr.enemies ? enemyMgr.enemies : []).forEach((e) => {
            if (!e.alive) return;
            const q = toScreen(e.x, e.z);
            const dist = Math.hypot(q[0] - c, q[1] - c);
            if (dist > c - 10) return;
            ctx.beginPath();
            ctx.arc(q[0], q[1], 5.2, 0, Math.PI * 2);
            ctx.fillStyle = '#e84d3d';
            ctx.fill();
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = '#170f09';
            ctx.stroke();
          });

          // Penanda arah pemain di pusat minimap
          ctx.save();
          ctx.translate(c, c);
          ctx.beginPath();
          ctx.moveTo(0, -11);
          ctx.lineTo(8, 9);
          ctx.lineTo(0, 4.5);
          ctx.lineTo(-8, 9);
          ctx.closePath();
          ctx.fillStyle = '#fff5d8';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#5c3c12';
          ctx.stroke();
          ctx.restore();

          // Indikator arah Utara (U) selaras dengan kompas atas
          const nx = c + sn * (c - 18);
          const ny = c - cs * (c - 18);
          ctx.beginPath();
          ctx.arc(nx, ny, 12, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(21, 16, 11, 0.88)';
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = '#f5d88b';
          ctx.stroke();
          ctx.font = '800 13px Cinzel, Georgia, serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#f5d88b';
          ctx.fillText('U', nx, ny + 0.5);
        },

        '''


def main():
    parts_dir = detect_parts_dir()
    p001 = find_part(parts_dir, "001_")
    p003 = find_part(parts_dir, "003_")
    p004 = find_part(parts_dir, "004_")
    p016 = find_part(parts_dir, "016_")
    p017 = find_part(parts_dir, "017_")
    p018b = find_part(parts_dir, "018b_")
    p018d = find_part(parts_dir, "018d_")
    p018e = find_part(parts_dir, "018e_")
    p021 = find_part(parts_dir, "021_")
    p022 = find_part(parts_dir, "022_")

    paths = [p001, p003, p004, p016, p017, p018b, p018d, p018e, p021, p022]
    originals = {}
    newlines = {}
    for p in paths:
        originals[p], newlines[p] = read_normalized(p)

    if "pushLoot(" in originals[p016] or "VALORIA FANTASY RPG HUD" in originals[p003]:
        sys.exit("BATAL: pembaruan HUD Fantasi RPG sudah terpasang sebelumnya.")

    updated = dict(originals)

    # 1. 001: viewport-fit=cover & buka kunci #hud-actions dan #compass-wrap di mobile
    updated[p001] = replace_exact(
        updated[p001],
        '<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />',
        '<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />',
        "001 viewport",
    )
    updated[p001] = replace_exact(
        updated[p001],
        "\n    #hud-actions { display:none !important;",
        "\n    #hud-actions {",
        "001 #hud-actions desktop",
    )
    updated[p001] = replace_exact(
        updated[p001],
        "\n      #hud-actions { display:none !important;",
        "\n      #hud-actions {",
        "001 #hud-actions mobile",
    )
    updated[p001] = replace_exact(
        updated[p001],
        "      #compass-wrap {\n        display: none;\n      }",
        "      #compass-wrap {\n        display: flex;\n      }",
        "001 #compass-wrap mobile",
    )

    # 2. 003: suntik tema emas-perunggu terpadu + layout PC/mobile + #loot-feed
    updated[p003] = replace_exact(
        updated[p003],
        "  </style>\n</head>",
        UNIFIED_HUD_CSS + "\n  </style>\n</head>",
        "003 akhir style",
    )

    # 3. 004: tombol #hud-actions lengkap (#btn-settings) & wadah #loot-feed
    old_actions = (
        '    <!-- Tombol kanan atas -->\n'
        '    <div id="hud-actions">\n'
        '      <button id="btn-inventory" class="icon-btn" title="Tas (I)">TAS [I]</button>\n'
        '      <button id="btn-audio" class="icon-btn" title="Suara Aktif/Senyap">AUDIO</button>\n'
        '      <button id="btn-f3" class="icon-btn" title="Toggle Debug Culling (F3)">F3</button>\n'
        '      <button id="btn-help" class="icon-btn" title="Panduan Kontrol">?</button>\n'
        '    </div>'
    )
    updated[p004] = replace_exact(updated[p004], old_actions, NEW_HUD_ACTIONS, "004 #hud-actions")

    # 4. 016: UI.pushLoot + pembatasan tumpukan toast + notifikasi tempa
    old_toast = (
        "        showToast(msg, type = 'info') {\n"
        "          const box = document.getElementById('toast-container');\n"
        "          const el = document.createElement('div');\n"
        "          el.className = `toast ${type}`; el.textContent = msg; box.appendChild(el);\n"
        "          setTimeout(() => el.remove(), 2450);\n"
        "        },"
    )
    updated[p016] = replace_exact(updated[p016], old_toast, NEW_SHOW_TOAST_AND_LOOT, "016 showToast")
    updated[p016] = replace_exact(
        updated[p016],
        "UI.showToast(`${weapon.name} berhasil ditempa +${level + 1}!`, 'success');",
        "UI.pushLoot(`${weapon.name} +${level + 1}`, 1, { kind: 'forge', icon: '🔨', note: `Tempa · -${forgeCost} G` });",
        "016 forge loot",
    )

    # 5. 017: rombak penuh drawMinimap() agar membaca VALORIA_MAP_DATA.bakeCanvas (024)
    updated[p017] = replace_between(
        updated[p017],
        "        drawMinimap(player, enemyMgr) {",
        "        updateDebugPanel(fps, world, player, enemyMgr) {",
        NEW_DRAW_MINIMAP,
        "017 drawMinimap",
    )

    # 6. 018b: sambung #btn-settings, perbarui toggle #btn-audio, bersihkan referensi #ci-tas/#ci-set, update layoutNodes
    old_audio_js = (
        "          const audioBtn = document.getElementById('btn-audio');\n"
        "          audioBtn.addEventListener('click', () => {\n"
        "            SoundEngine.unlock(); SoundEngine.muted = !SoundEngine.muted;\n"
        "            audioBtn.textContent = SoundEngine.muted ? 'MUTE' : 'AUDIO';\n"
        "            UI.showToast(SoundEngine.muted ? 'Audio disenyapkan' : 'Audio diaktifkan');\n"
        "          });"
    )
    new_audio_js = (
        "          const audioBtn = document.getElementById('btn-audio');\n"
        "          audioBtn.addEventListener('click', () => {\n"
        "            SoundEngine.unlock(); SoundEngine.muted = !SoundEngine.muted;\n"
        "            const label = audioBtn.querySelector('.hud-btn-label');\n"
        "            if (label) label.textContent = SoundEngine.muted ? 'MUTE' : 'AUDIO';\n"
        "            else audioBtn.textContent = SoundEngine.muted ? 'MUTE' : 'AUDIO';\n"
        "            audioBtn.classList.toggle('is-muted', SoundEngine.muted);\n"
        "            audioBtn.setAttribute('aria-pressed', SoundEngine.muted ? 'false' : 'true');\n"
        "            UI.showToast(SoundEngine.muted ? 'Audio disenyapkan' : 'Audio diaktifkan');\n"
        "          });"
    )
    updated[p018b] = replace_exact(updated[p018b], old_audio_js, new_audio_js, "018b audioBtn")
    updated[p018b] = replace_exact(
        updated[p018b],
        "          this.openSettings = openSettings;",
        "          this.openSettings = openSettings;\n          const settingsBtn = document.getElementById('btn-settings');\n          if (settingsBtn) settingsBtn.addEventListener('click', () => { if (this.state === 'playing') openSettings(); });",
        "018b settingsBtn",
    )
    updated[p018b] = replace_exact(
        updated[p018b],
        "if (!MOBILE) { const st = document.createElement('style'); st.textContent = '#touch-controls,#ci-tas,#ci-set{display:none!important}'; document.head.appendChild(st); }",
        "if (!MOBILE) { const st = document.createElement('style'); st.textContent = '#touch-controls{display:none!important}'; document.head.appendChild(st); }",
        "018b bersihkan ci-tas/ci-set",
    )
    updated[p018b] = replace_exact(
        updated[p018b],
        "const layoutNodes = ['minimap-wrap','vitals','compass-wrap','weapon-bar','money-hud'].map(id => document.getElementById(id)).filter(Boolean);",
        "const layoutNodes = ['minimap-wrap','vitals','compass-wrap','weapon-bar','money-hud','hud-actions','loot-feed'].map(id => document.getElementById(id)).filter(Boolean);",
        "018b layoutNodes",
    )

    # 7. 018d: feed penggunaan item konsumsi + seragamkan sisa warna #ff4d6a
    old_use_item = (
        "        useItem(id) {\n"
        "          const p = this.player, r = CONFIG.resources.find((x) => x.id === id);\n"
        "          if (!r || !(p.inv[id] > 0)) return;\n"
        "          if (id === 'red_potion') { if (p.hp >= p.maxHp) { UI.showToast('HP sudah penuh', 'error'); return; } p.hp = Math.min(p.maxHp, p.hp + r.healAmount); SoundEngine.heal(); }\n"
        "          else if (id === 'bread' || id === 'water') { const k = id === 'bread' ? 'hunger' : 'thirst'; if ((p[k] === undefined ? 100 : p[k]) >= 99) { UI.showToast('Sudah kenyang', 'error'); return; } p[k] = Math.min(100, (p[k] === undefined ? 100 : p[k]) + r.restore); SoundEngine.heal(); }\n"
        "          else if (id === 'whetstone') { p.whetstoneTimer = r.duration; SoundEngine.buy(); }\n"
        "          p.inv[id]--;\n"
        "        }"
    )
    new_use_item = (
        "        useItem(id) {\n"
        "          const p = this.player, r = CONFIG.resources.find((x) => x.id === id);\n"
        "          if (!r || !(p.inv[id] > 0)) return;\n"
        "          let note = 'Digunakan';\n"
        "          if (id === 'red_potion') { if (p.hp >= p.maxHp) { UI.showToast('HP sudah penuh', 'error'); return; } p.hp = Math.min(p.maxHp, p.hp + r.healAmount); note = `+${r.healAmount} HP`; SoundEngine.heal(); }\n"
        "          else if (id === 'bread' || id === 'water') { const k = id === 'bread' ? 'hunger' : 'thirst'; if ((p[k] === undefined ? 100 : p[k]) >= 99) { UI.showToast('Sudah kenyang', 'error'); return; } p[k] = Math.min(100, (p[k] === undefined ? 100 : p[k]) + r.restore); note = `+${r.restore}% ${id === 'bread' ? 'Lapar' : 'Haus'}`; SoundEngine.heal(); }\n"
        "          else if (id === 'whetstone') { p.whetstoneTimer = r.duration; note = `+20% DMG (${r.duration}d)`; SoundEngine.buy(); }\n"
        "          p.inv[id]--;\n"
        "          const useIcon = { red_potion: '🧪', bread: '🍞', water: '💧', whetstone: '✨' }[id] || '✦';\n"
        "          UI.pushLoot(r.name, -1, { kind: 'use', icon: useIcon, note });\n"
        "        }"
    )
    updated[p018d] = replace_exact(updated[p018d], old_use_item, new_use_item, "018d useItem")
    updated[p018d] = replace_exact(
        updated[p018d],
        "linear-gradient(90deg,#b52a3e,#ff4d6a)",
        "linear-gradient(90deg,#9d2424,#d94a38)",
        "018d hp bar gradient",
    )
    updated[p018d] = replace_exact(
        updated[p018d],
        "<b style=\"color:#ff4d6a\">${p.gold} G</b>",
        "<b style=\"color:#f5d88b\">${p.gold} G</b>",
        "018d gold color",
    )

    # 8. 018e: feed transaksi toko, gold monster gugur, dan tema sapaan NPC
    updated[p018e] = replace_exact(
        updated[p018e],
        "UI.showToast(`Berhasil membeli ${weapon.name}!`, 'success');",
        "UI.pushLoot(weapon.name, 1, { kind: 'buy', icon: '⚔', note: `Dibeli · -${weapon.price} G` });",
        "018e beli senjata",
    )
    updated[p018e] = replace_exact(
        updated[p018e],
        "SoundEngine.buy(); UI.showToast(res.name + ' masuk tas', 'success');",
        "SoundEngine.buy(); UI.pushLoot(res.name, 1, { kind: 'buy', icon: ({ red_potion: '🧪', bread: '🍞', water: '💧', whetstone: '✨' }[res.id] || '📦'), note: `Dibeli · -${res.price} G` });",
        "018e beli resource",
    )
    updated[p018e] = replace_exact(
        updated[p018e],
        "SoundEngine.buy(); UI.showToast(`Perisai Kulit +${res.maxHpBonus} Max HP (${this.player.shieldPurchases}/3)`, 'success');",
        "SoundEngine.buy(); UI.pushLoot('Perisai Kulit', 1, { kind: 'buy', icon: '🛡', note: `+${res.maxHpBonus} Max HP · -${res.price} G` });",
        "018e beli perisai",
    )
    updated[p018e] = replace_exact(
        updated[p018e],
        "SoundEngine.coin(); UI.spawnFloatingText(`+${goldReward} G`, new THREE.Vector3(enemy.x, enemy.y + 2.25, enemy.z), this.world.camera, 'gold');",
        "SoundEngine.coin(); UI.spawnFloatingText(`+${goldReward} G`, new THREE.Vector3(enemy.x, enemy.y + 2.25, enemy.z), this.world.camera, 'gold'); UI.pushLoot('Gold', goldReward, { kind: 'gold', icon: '🪙', note: (enemy && enemy.name) || 'Monster gugur' });",
        "018e gold monster",
    )

    # 9. 021: hapus aturan zoom lama & tombol duplikat #ci-tas / #ci-set di HP
    old_021_css = (
        "          const css=document.createElement('style');css.textContent='*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}'+\n"
        "            '#vitals{zoom:.68}#minimap-wrap{zoom:.6}#money-hud{zoom:.7}#compass-wrap{zoom:.6;opacity:.75}#weapon-bar{zoom:.62}'+\n"
        "            '#touch-buttons{zoom:.76;opacity:.78}#joystick-zone{opacity:.6}#interact-prompt{zoom:.75}#chunk-map-wrap{display:none!important}'+\n"
        "            '';document.head.appendChild(css);"
    )
    new_021_css = (
        "          const css=document.createElement('style');css.textContent='*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}#chunk-map-wrap{display:none!important}';document.head.appendChild(css);"
    )
    updated[p021] = replace_exact(updated[p021], old_021_css, new_021_css, "021 zoom css")

    old_021_bar = (
        "            const bar=document.createElement('div');bar.style.cssText='position:fixed;right:8px;top:calc(env(safe-area-inset-top,0px) + 72px);z-index:40;display:flex;gap:6px';\n"
        "            const make=(id,text,fn)=>{const b=document.createElement('button');b.id=id;b.type='button';b.textContent=text;\n"
        "              b.style.cssText='min-width:38px;height:34px;padding:0 9px;border-radius:9px;border:1px solid rgba(201,164,74,.7);background:rgba(16,20,30,.7);color:#ffe4a8;font-size:12px;touch-action:manipulation';\n"
        "              b.onclick=fn;bar.appendChild(b);};\n"
        "            make('ci-tas','🎒 Tas',()=>{if(game.state==='playing')game.openInventory();});\n"
        "            make('ci-set','⚙',()=>{if(game.state==='playing')game.openSettings();});\n"
        "            bar.querySelectorAll('button').forEach(b=>b.addEventListener('touchend',e=>{e.preventDefault();b.onclick();},{passive:false}));\n"
        "            document.body.appendChild(bar);\n"
        "            setInterval(()=>{bar.style.display=game.state==='playing'?'flex':'none';},300);"
    )
    updated[p021] = replace_exact(
        updated[p021],
        old_021_bar,
        "            // Tombol Tas dan Pengaturan kini terpusat di #hud-actions agar tidak ganda.",
        "021 ci-tas/ci-set",
    )

    # 10. 022: sambungkan panen, pasang lahan, siram/pupuk, dan beli/jual Toko Tani ke UI.pushLoot
    updated[p022] = replace_exact(
        updated[p022],
        "say(t.linked?'Lahan tersambung':'Lahan dipasang');",
        "if(UI.pushLoot)UI.pushLoot('Lahan Tani',-1,{kind:'use',icon:'🟫',note:t.linked?'Dipasang tersambung':'Dipasang'});else say(t.linked?'Lahan tersambung':'Lahan dipasang');",
        "022 pasang lahan",
    )
    updated[p022] = replace_exact(
        updated[p022],
        "say(GOODS[k].name+' dipakai');",
        "if(UI.pushLoot)UI.pushLoot(GOODS[k].name,-1,{kind:'use',icon:GOODS[k].icon,note:'Dipakai di lahan'});else say(GOODS[k].name+' dipakai');",
        "022 boost lahan",
    )
    updated[p022] = replace_exact(
        updated[p022],
        "say(`${c.icon} ${c.name} x${n} masuk tas`);",
        "if(UI.pushLoot)UI.pushLoot(c.name,n,{kind:'crop',icon:c.icon,note:'Panen'});else say(`${c.icon} ${c.name} x${n} masuk tas`);",
        "022 panen",
    )
    updated[p022] = replace_exact(
        updated[p022],
        "()=>{p.gold-=it.price;bag[k]=(bag[k]||0)+1;}",
        "()=>{p.gold-=it.price;bag[k]=(bag[k]||0)+1;if(UI.pushLoot)UI.pushLoot(it.name,1,{kind:'buy',icon:it.icon,note:`Dibeli · -${it.price} G`});}",
        "022 beli tani",
    )
    updated[p022] = replace_exact(
        updated[p022],
        "()=>{p.gold+=n*c.each;bag['h_'+k]=0;say(`Terjual +${n*c.each} Gold`);}",
        "()=>{const gain=n*c.each;p.gold+=gain;bag['h_'+k]=0;if(UI.pushLoot)UI.pushLoot('Gold',gain,{kind:'gold',icon:'🪙',note:`Jual ${c.name} x${n}`});else say(`Terjual +${gain} Gold`);}",
        "022 jual tani",
    )

    for p in paths:
        if updated[p] != originals[p]:
            write_normalized(p, updated[p], newlines[p])
            print(f"DIPERBARUI: {p}")

    print("SELESAI: seluruh 10 berkas HUD Fantasi RPG berhasil diperbarui.")


if __name__ == "__main__":
    main()