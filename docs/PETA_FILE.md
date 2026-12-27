# Peta file (apps/game/parts)

File berlabel DATA jangan dibuka AI. Edit sumber, jangan dist.

Potongan disimpan menurut fungsi dengan ekstensi `.html`, `.css`, atau `.js`.
`parts.json` tetap menentukan urutan sambungan. File berlabel DATA jangan dibuka
AI. Edit sumber, jangan dist.

- `ui/`
  - CSS: `001a_shell_base`, `001b_hud_status`, `001c_prompts_settings`,
    `001d_touch_controls`, `002_hud_gaya_gta_5_minimap`,
    `003b_settings_controls`–`003l_mobile_preview`
  - HTML: bagian head dari `001a_shell_base`, penutup style/head dari
    `003l_mobile_preview`, `004_body`, bagian markup `006a_settings_overlay`
  - JS: bagian script `006a_settings_overlay`, `017_tambahan_hud_gta_5_lapar`,
    dan script `025a_hud_status`–`025b_menu_touch`
- `inventory/`
  - CSS: `003a_inventory_frame`
  - JS: `018d_game_inventory_wardrobe`, `018d2a_inventory_helpers`–
    `018d2g_inventory_responsive`
- `player/`
  - JS: `010a_survivor_model_helpers`, `010b_player_rig`, `011a_armor_modular`,
    `014a_player_combat_armor`, `014b_player_movement_camera`,
    `018a_game_inti_simpan`, `018b_game_input`, `018e_game_combat_loop`,
    `019_import_karakter_dari_studio`, `021_const_charimport`
- `creatures/`
  - JS: `008a_golem_body_head`, `008b_golem_limbs`, `009a_model_goblin`,
    `009b_efek_animasi_goblin`, `009c_golem`, `009d_lowpoly_factory_senjata`,
    `011b_mesh_monster`, `015_6_enemyai_spawner`
- `world/`
  - JS: `011ca_shop_npc`, `011cb_buildings_decor`,
    `011d_bangunan_dan_dekorasi`, `012a_tree_factory`,
    `012b_tree_species_textures`, `013a_world_renderer`,
    `013b_terrain_village`, `023_pembuat_aset_dipakai_studio_game`
- `map/`
  - JS: `006b_map_config_terrain`, `024a1_map_loader`,
    `024a2_map_entities_physics`, `024a3_map_wind_storage`,
    `024b_hidupkan_map`
- `systems/`
  - JS: `007_modul_audio_prosedural_ringan`,
    `016_7_shop_ekonomi_wardrobe_armor`, `018c_game_rumah_menu`,
    `022_sistem_pertanian`
- `data/`
  - JS (isi tidak dibuka): `005_DATA_jangan_dibuka`,
    `020_DATA_jangan_dibuka`

Potongan yang melintasi tag pembungkus dipisah pada batas tag; hasil sambungan
tetap mempertahankan byte. Sisipan runtime makhluk berada sebelum bagian
`016_...` dan dibuat tepat satu kali oleh `tools/build.py`.

Patcher sekali-pasang berikut merujuk nama parts sebelum pemecahan; jangan dijalankan lagi. Skrip-skrip ini tidak dipanggil oleh `tools/build.py`:
`tools/pasang_menu.py`, `tools/pasang_npc.py`, `tools/pasang_monster_air.py`, `tools/pasang_objek.py`, `tools/pasang_tabrakan.py`, `tools/pasang_hidup.py`, `tools/pasang_editor.py`, `tools/pasang_muat_map.py`, `tools/pasang_tas.py`, `tools/pasang_tas2.py`, `tools/redesign_tas_v2.py`.
