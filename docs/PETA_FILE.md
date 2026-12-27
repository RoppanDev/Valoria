# Peta file (apps/game/parts)

File berlabel DATA jangan dibuka AI. Edit sumber, jangan dist.

- 011a_armor_modular: armor dan pakaian
- 011b_mesh_monster: model monster
- 011ca_shop_npc: toko dan NPC
- 011cb_buildings_decor: bangunan kecil dan dekorasi
- 011d_bangunan_dan_dekorasi: bangunan, sumur, lampu, pagar
- 009a_model_goblin
- 009b_efek_animasi_goblin
- 009c_golem
- 009d_lowpoly_factory_senjata
- 018a_game_inti_simpan
- 018b_game_input
- 018c_game_rumah_menu
- 018d_game_inventory_wardrobe
- 018e_game_combat_loop

- 001a_shell_base: kerangka dan dasar HUD
- 001b_hud_status: status dan panel HUD
- 001c_prompts_settings: prompt interaksi dan pengaturan
- 001d_touch_controls: kontrol sentuh
- 003a_inventory_frame: bingkai inventaris
- 003b_settings_controls: kontrol tampilan pengaturan
- 003c_settings_actions: aksi pengaturan
- 003d_hud_base: tema dasar HUD
- 003e_compass_minimap: kompas dan minimap
- 003f_mobile_layout: tata letak mobile
- 003g_mmorpg_v3: HUD MMORPG v3
- 003h_mmorpg_v5_base: dasar HUD MMORPG v5
- 003i_compass_unit_frame: kompas dan unit frame
- 003j_buffs_loot: buff dan loot
- 003k_touch_controls: kontrol sentuh HUD
- 003l_mobile_preview: pratinjau mobile
- 006a_settings_overlay: overlay pengaturan
- 006b_map_config_terrain: konfigurasi map dan terrain
- 008a_golem_body_head: badan dan kepala golem
- 008b_golem_limbs: lengan dan kaki golem
- 010a_survivor_model_helpers: helper model survivor
- 010b_player_rig: rig karakter pemain
- 012a_tree_factory: geometri dasar pohon
- 012b_tree_species_textures: spesies dan tekstur pohon
- 013a_world_renderer: world renderer dan chunk
- 013b_terrain_village: terrain dan village
- 014a_player_combat_armor: armor dan combat pemain
- 014b_player_movement_camera: gerak dan kamera pemain
- 018d2a_inventory_helpers: helper inventaris
- 018d2b_inventory_texture_base: tekstur dan dasar panel inventaris
- 018d2c_inventory_panel: bingkai panel inventaris
- 018d2d_inventory_left: kolom kiri inventaris
- 018d2e_inventory_center: kolom tengah inventaris
- 018d2f_inventory_right: kolom kanan inventaris
- 018d2g_inventory_responsive: responsivitas inventaris
- 024a1_map_loader: pemuatan map
- 024a2_map_entities_physics: entitas dan fisika map
- 024a3_map_wind_storage: angin dan penyimpanan map
- 025a_hud_status: status HUD
- 025b_menu_touch: menu dan kontrol sentuh

Patcher sekali-pasang berikut merujuk nama parts sebelum pemecahan; jangan dijalankan lagi. Skrip-skrip ini tidak dipanggil oleh `tools/build.py`:
`tools/pasang_menu.py`, `tools/pasang_npc.py`, `tools/pasang_monster_air.py`, `tools/pasang_objek.py`, `tools/pasang_tabrakan.py`, `tools/pasang_hidup.py`, `tools/pasang_editor.py`, `tools/pasang_muat_map.py`, `tools/pasang_tas.py`, `tools/pasang_tas2.py`, `tools/redesign_tas_v2.py`.
