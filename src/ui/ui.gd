class_name GameUI
extends CanvasLayer
## HUD, dialogue, the pause menu with all its tabs, title screen and overlays. Built in code.

const GOLD := Color(.86, .72, .42)
const PANEL := Color(.03, .03, .08, .84)

var head_font: Font
var deco_font: Font
var body_font: Font
var root: Control
var hud: Control
var hp_bar: ProgressBar
var mana_bar: ProgressBar
var stam_bar: ProgressBar
var xp_bar: ProgressBar
var level_lbl: Label
var gold_lbl: Label
var region_lbl: Label
var quest_lbl: Label
var prompt_lbl: Label
var toast_box: VBoxContainer
var boss_box: Control
var boss_bar: ProgressBar
var boss_name: Label
var vision_card: Control
var vision_title: Label
var vision_caption: Label
var vision_count: Label
var dialog: Control
var dialog_name: Label
var dialog_text: RichTextLabel
var dialog_lines: Array = []
var dialog_i := 0
var dialog_npc: Npc
var dialog_after: Callable
var menu: Control
var tabs: TabContainer
var title: Control
var fade: ColorRect
var region_t := 0.0
var vision_t := 0.0
var fps_lbl: Label
var map_tex: TextureRect
var map_markers: Control

func _unhandled_input(e: InputEvent) -> void:
	# the world is paused while the menu is open, so closing it is handled here
	if menu.visible and (e.is_action_pressed("menu") or e.is_action_pressed("pause") or e.is_action_pressed("map") or e.is_action_pressed("journal")):
		toggle_menu()
		get_viewport().set_input_as_handled()

func _ready() -> void:
	layer = 5
	process_mode = Node.PROCESS_MODE_ALWAYS
	head_font = _font("res://assets/fonts/Cinzel.ttf", 600)
	deco_font = load("res://assets/fonts/CinzelDecorative.ttf")
	body_font = _font("res://assets/fonts/EBGaramond.ttf", 500)
	root = Control.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(root)
	_build_hud()
	_build_dialog()
	_build_menu()
	fade = ColorRect.new()
	fade.color = Color(0, 0, 0, 0)
	fade.set_anchors_preset(Control.PRESET_FULL_RECT)
	fade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(fade)
	Game.toast.connect(_on_toast)
	Game.vision_found.connect(_on_vision)
	Game.quest_changed.connect(_refresh_quest)
	Game.stats_changed.connect(_refresh_stats)
	hud.visible = false

func _font(path: String, weight: int) -> Font:
	var v := FontVariation.new()
	v.base_font = load(path)
	v.variation_opentype = {TextServerManager.get_primary_interface().name_to_tag("wght"): weight}
	return v

func _label(text: String, size: int, font: Font = null, color := Color.WHITE) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_override("font", font if font else body_font)
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	l.add_theme_color_override("font_shadow_color", Color(0, 0, 0, .85))
	l.add_theme_constant_override("shadow_offset_x", 1)
	l.add_theme_constant_override("shadow_offset_y", 2)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

func _panel_style(c := PANEL, border := .5) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = c
	s.set_border_width_all(1)
	s.border_color = Color(GOLD.r, GOLD.g, GOLD.b, border)
	s.set_corner_radius_all(2)
	s.content_margin_left = 14
	s.content_margin_right = 14
	s.content_margin_top = 10
	s.content_margin_bottom = 10
	return s

func _bar(c: Color, w: float, h: float) -> ProgressBar:
	var b := ProgressBar.new()
	b.custom_minimum_size = Vector2(w, h)
	b.show_percentage = false
	var bg := StyleBoxFlat.new()
	bg.bg_color = Color(0, 0, 0, .6)
	bg.set_border_width_all(1)
	bg.border_color = Color(GOLD.r, GOLD.g, GOLD.b, .4)
	var fg := StyleBoxFlat.new()
	fg.bg_color = c
	b.add_theme_stylebox_override("background", bg)
	b.add_theme_stylebox_override("fill", fg)
	return b

func _build_hud() -> void:
	hud = Control.new()
	hud.set_anchors_preset(Control.PRESET_FULL_RECT)
	hud.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(hud)
	var box := VBoxContainer.new()
	box.position = Vector2(24, 20)
	box.add_theme_constant_override("separation", 3)
	hud.add_child(box)
	var top := HBoxContainer.new()
	level_lbl = _label("Lv 1", 22, head_font, GOLD)
	gold_lbl = _label("0 gold", 18, body_font, Color(1, .9, .6))
	top.add_child(level_lbl)
	top.add_child(_spacer(14))
	top.add_child(gold_lbl)
	box.add_child(top)
	hp_bar = _bar(Color(.72, .1, .12), 280, 15)
	mana_bar = _bar(Color(.16, .32, .9), 230, 11)
	stam_bar = _bar(Color(.26, .72, .4), 190, 8)
	xp_bar = _bar(Color(.85, .7, .3), 280, 4)
	for b in [hp_bar, mana_bar, stam_bar, xp_bar]:
		box.add_child(b)
	region_lbl = _label("", 54, deco_font, Color(1, 1, 1, 0))
	region_lbl.set_anchors_preset(Control.PRESET_CENTER_TOP)
	region_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	region_lbl.position = Vector2(-700, 96)
	region_lbl.size = Vector2(1400, 80)
	hud.add_child(region_lbl)
	quest_lbl = _label("", 19, body_font, Color(.95, .92, .8))
	quest_lbl.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	quest_lbl.position = Vector2(-430, 24)
	quest_lbl.size = Vector2(410, 300)
	quest_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	quest_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	hud.add_child(quest_lbl)
	prompt_lbl = _label("", 24, head_font, Color(1, 1, 1))
	prompt_lbl.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	prompt_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	prompt_lbl.position = Vector2(-500, -170)
	prompt_lbl.size = Vector2(1000, 40)
	hud.add_child(prompt_lbl)
	toast_box = VBoxContainer.new()
	toast_box.set_anchors_preset(Control.PRESET_CENTER_TOP)
	toast_box.position = Vector2(-400, 190)
	toast_box.size = Vector2(800, 200)
	toast_box.alignment = BoxContainer.ALIGNMENT_BEGIN
	toast_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud.add_child(toast_box)
	boss_box = VBoxContainer.new()
	boss_box.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	boss_box.position = Vector2(-380, -92)
	boss_box.size = Vector2(760, 60)
	boss_box.visible = false
	boss_name = _label("", 24, head_font, Color(1, .86, .7))
	boss_name.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	boss_bar = _bar(Color(.75, .08, .1), 760, 16)
	boss_box.add_child(boss_name)
	boss_box.add_child(boss_bar)
	hud.add_child(boss_box)
	vision_card = PanelContainer.new()
	vision_card.add_theme_stylebox_override("panel", _panel_style(Color(.02, .03, .1, .9), .9))
	vision_card.set_anchors_preset(Control.PRESET_CENTER_LEFT)
	vision_card.position = Vector2(36, 70)
	vision_card.custom_minimum_size = Vector2(440, 0)
	var vb := VBoxContainer.new()
	vision_count = _label("", 15, head_font, GOLD)
	vision_title = _label("", 30, deco_font, Color(.82, .92, 1))
	vision_title.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	vision_title.custom_minimum_size = Vector2(410, 0)
	vision_caption = _label("", 21, body_font, Color(.9, .9, .95))
	vision_caption.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	vision_caption.custom_minimum_size = Vector2(410, 0)
	vb.add_child(vision_count)
	vb.add_child(vision_title)
	vb.add_child(vision_caption)
	vision_card.add_child(vb)
	vision_card.visible = false
	hud.add_child(vision_card)
	fps_lbl = _label("", 14, body_font, Color(1, 1, 1, .5))
	fps_lbl.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	fps_lbl.position = Vector2(14, -28)
	hud.add_child(fps_lbl)
	var help := _label("WASD move   Space jump   Shift sprint   LMB attack   RMB block   Q bolt   C roll   E talk   R flask   H horse   Tab menu", 16, body_font, Color(1, 1, 1, .55))
	help.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	help.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	help.position = Vector2(-600, -32)
	help.size = Vector2(1200, 24)
	hud.add_child(help)

func _spacer(w: int) -> Control:
	var c := Control.new()
	c.custom_minimum_size = Vector2(w, 0)
	return c

func _build_dialog() -> void:
	dialog = PanelContainer.new()
	dialog.add_theme_stylebox_override("panel", _panel_style(Color(.02, .02, .06, .92), .8))
	dialog.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	dialog.position = Vector2(-470, -260)
	dialog.custom_minimum_size = Vector2(940, 200)
	var v := VBoxContainer.new()
	dialog_name = _label("", 24, head_font, GOLD)
	dialog_text = RichTextLabel.new()
	dialog_text.custom_minimum_size = Vector2(900, 112)
	dialog_text.add_theme_font_override("normal_font", body_font)
	dialog_text.add_theme_font_size_override("normal_font_size", 25)
	dialog_text.bbcode_enabled = false
	dialog_text.scroll_active = false
	dialog_text.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var hint := _label("Click or press E to continue", 16, body_font, Color(1, 1, 1, .5))
	v.add_child(dialog_name)
	v.add_child(dialog_text)
	v.add_child(hint)
	dialog.add_child(v)
	dialog.visible = false
	root.add_child(dialog)

func open_dialog(n: Npc) -> void:
	dialog_npc = n
	var d: Dictionary = n.def
	dialog_lines = d.lines
	if Game.talked.has(n.npc_id) and d.has("after"):
		dialog_lines = d.after
	dialog_i = 0
	dialog_name.text = "%s  -  %s" % [d.name, d.get("title", "")]
	dialog_text.text = dialog_lines[0]
	dialog.visible = true
	Game.player.lock(true)
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	Audio.sfx("talk")

func dialog_next() -> void:
	dialog_i += 1
	if dialog_i >= dialog_lines.size():
		_close_dialog()
		return
	dialog_text.text = dialog_lines[dialog_i]
	Audio.sfx("talk", 1.1)

func _close_dialog() -> void:
	dialog.visible = false
	Game.player.lock(false)
	var n := dialog_npc
	var d: Dictionary = n.def
	Game.talked[n.npc_id] = true
	if d.has("quest"):
		Game.start_quest(d.quest)
	if d.get("gift", "") == "horse":
		Game.unlock("horse")
	if d.get("rest", false):
		Game.hp = Game.max_hp()
		Game.mana = Game.max_mana()
		Game.stats_changed.emit()
		Game.toast.emit("You rest by the hearth. Fully restored.", Color(.7, 1, .8))
		Game.save_game()
	if d.has("shop"):
		open_shop(d.shop)

# ---- pause menu ----
func _build_menu() -> void:
	menu = PanelContainer.new()
	menu.add_theme_stylebox_override("panel", _panel_style(Color(.02, .02, .06, .95), .7))
	menu.set_anchors_preset(Control.PRESET_FULL_RECT)
	menu.offset_left = 90
	menu.offset_right = -90
	menu.offset_top = 50
	menu.offset_bottom = -50
	tabs = TabContainer.new()
	tabs.add_theme_font_override("font", head_font)
	tabs.add_theme_font_size_override("font_size", 19)
	menu.add_child(tabs)
	menu.visible = false
	root.add_child(menu)
	for t in ["Hero", "Gear", "Quests", "Atlas", "Map", "Settings"]:
		var s := ScrollContainer.new()
		s.name = t
		s.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
		var v := VBoxContainer.new()
		v.name = "body"
		v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		v.add_theme_constant_override("separation", 7)
		s.add_child(v)
		tabs.add_child(s)
	tabs.tab_changed.connect(func(_i): refresh_menu())

func _tab(n: String) -> VBoxContainer:
	var v: VBoxContainer = tabs.get_node(n).get_node("body")
	for c in v.get_children():
		c.queue_free()
	return v

func toggle_menu(tab := -1) -> void:
	menu.visible = not menu.visible
	Game.main.set_paused(menu.visible)
	if menu.visible:
		if tab >= 0:
			tabs.current_tab = tab
		refresh_menu()

func _button(text: String, cb: Callable, size := 20) -> Button:
	var b := Button.new()
	b.text = text
	b.add_theme_font_override("font", head_font)
	b.add_theme_font_size_override("font_size", size)
	b.add_theme_stylebox_override("normal", _panel_style(Color(.08, .08, .16, .9), .5))
	b.add_theme_stylebox_override("hover", _panel_style(Color(.2, .16, .32, .95), .9))
	b.add_theme_stylebox_override("pressed", _panel_style(Color(.3, .2, .1, .95), 1))
	b.add_theme_stylebox_override("focus", _panel_style(Color(.2, .16, .32, .95), .9))
	b.pressed.connect(func():
		Audio.sfx("click")
		cb.call())
	return b

func refresh_menu() -> void:
	match tabs.get_tab_title(tabs.current_tab):
		"Hero":
			_tab_hero()
		"Gear":
			_tab_gear()
		"Quests":
			_tab_quests()
		"Atlas":
			_tab_atlas()
		"Map":
			_tab_map()
		"Settings":
			_tab_settings()

func _tab_hero() -> void:
	var v := _tab("Hero")
	v.add_child(_label("Level %d" % Game.level, 34, deco_font, GOLD))
	v.add_child(_label("Experience  %d / %d" % [Game.xp, Game.xp_needed()], 22))
	v.add_child(_label("Health %d    Mana %d    Attack %d    Magic %d    Armour %d" % [Game.max_hp(), Game.max_mana(), Game.attack_power(), Game.magic_power(), Game.defense()], 22))
	v.add_child(_label("Visions %d / 119     Sigils %d / 4     Played %d min" % [Game.visions.size(), Game.sigils.size(), int(Game.play_time / 60.0)], 22))
	v.add_child(_label("Skill points: %d" % Game.skill_points, 24, head_font, Color(.7, .9, 1)))
	for s in [["str", "Strength", "Harder sword hits"], ["vit", "Vitality", "More health and stamina"], ["arc", "Arcana", "More mana, stronger bolts"]]:
		var h := HBoxContainer.new()
		h.add_child(_label("%s  %d   %s" % [s[1], Game.skills[s[0]], s[2]], 22))
		var key: String = s[0]
		if Game.skill_points > 0:
			h.add_child(_spacer(20))
			h.add_child(_button("+", func():
				Game.skills[key] += 1
				Game.skill_points -= 1
				Game.hp = min(Game.hp + 18, Game.max_hp())
				Game.stats_changed.emit()
				refresh_menu()))
		v.add_child(h)
	v.add_child(_label("Abilities", 24, head_font, GOLD))
	var names := {"double_jump": "Double Jump", "air_dash": "Air Dash (Shift in the air)", "glide": "Cape Glide (hold Space falling)", "moon_step": "Moon Step (third jump)", "horse": "Horse Whistle (H)"}
	for k in names:
		v.add_child(_label(("  ✦ " if Game.abilities[k] else "  ✧ ") + (names[k] if Game.abilities[k] else "???"), 21))

func _tab_gear() -> void:
	var v := _tab("Gear")
	v.add_child(_label("Equipped", 24, head_font, GOLD))
	for slot in ["weapon", "armor", "ring"]:
		var it := Game.item(Game.equip[slot])
		v.add_child(_label("%s:  %s" % [slot.capitalize(), it.get("name", "nothing")], 22))
	v.add_child(_label("Owned", 24, head_font, GOLD))
	for id in Game.owned:
		var it := Game.item(id)
		var key: String = id
		v.add_child(_button("Equip %s" % it.name, func():
			Game.equip[it.type] = key
			Game.stats_changed.emit()
			refresh_menu(), 17))
	v.add_child(_label("Consumables", 24, head_font, GOLD))
	for id in Game.inventory:
		var it := Game.item(id)
		if int(Game.inventory[id]) > 0:
			v.add_child(_label("%s x%d   %s" % [it.name, Game.inventory[id], it.desc], 21))

func _tab_quests() -> void:
	var v := _tab("Quests")
	for st in ["active", "done"]:
		v.add_child(_label("Current" if st == "active" else "Completed", 24, head_font, GOLD))
		for id in Game.quests:
			if Game.quests[id] == st:
				var q: Dictionary = Game.content.quests[id]
				v.add_child(_label(q.title, 23, head_font))
				if st == "active":
					var l := _label(q.desc, 20)
					l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
					l.custom_minimum_size = Vector2(1000, 0)
					v.add_child(l)

func _tab_atlas() -> void:
	var v := _tab("Atlas")
	v.add_child(_label("The Torn Atlas   %d / 119 pages" % Game.visions.size(), 28, deco_font, GOLD))
	var g := GridContainer.new()
	g.columns = 3
	g.add_theme_constant_override("h_separation", 18)
	g.add_theme_constant_override("v_separation", 3)
	v.add_child(g)
	var keys: Array = Game.world.visions.keys()
	keys.sort()
	var n := 1
	for k in keys:
		var found: bool = Game.visions.has(k)
		var t: String = "%03d  %s" % [n, Game.world.visions[k].title if found else "? ? ?"]
		var l := _label(t, 18, body_font, Color(.85, .9, 1) if found else Color(1, 1, 1, .32))
		l.custom_minimum_size = Vector2(380, 0)
		if found:
			l.tooltip_text = Game.world.visions[k].caption
			l.mouse_filter = Control.MOUSE_FILTER_PASS
		g.add_child(l)
		n += 1

func _tab_map() -> void:
	var v := _tab("Map")
	v.add_child(_label("Click a waystone to travel. Waystones you have not touched stay dark.", 19))
	var holder := Control.new()
	var size := 640.0
	holder.custom_minimum_size = Vector2(size, size)
	v.add_child(holder)
	var tr := TextureRect.new()
	tr.texture = load("res://assets/world/map.png")
	tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	tr.size = Vector2(size, size)
	holder.add_child(tr)
	var to_map := func(x: float, z: float) -> Vector2:
		return Vector2((x + Game.HALF) / 6144.0, (z + Game.HALF) / 6144.0) * size
	for r in Game.world.regions:
		var l := _label(r.name, 11, head_font, Color(1, 1, 1, .85))
		l.position = to_map.call(r.x, r.z) - Vector2(40, 8)
		holder.add_child(l)
	for s in Game.main.populate.stones:
		var known: bool = Game.waystones.has(s.id)
		var b := Button.new()
		b.text = "◆"
		b.flat = true
		b.add_theme_color_override("font_color", Color(.5, .85, 1) if known else Color(.3, .3, .35))
		b.position = to_map.call(s.pos.x, s.pos.z) - Vector2(11, 16)
		b.tooltip_text = s.name
		b.disabled = not known
		var at: Vector3 = s.pos
		b.pressed.connect(func():
			toggle_menu()
			Game.main.travel_to(at))
		holder.add_child(b)
	var me := _label("✦", 26, body_font, Color(1, .35, .25))
	me.position = to_map.call(Game.player.global_position.x, Game.player.global_position.z) - Vector2(8, 16)
	holder.add_child(me)

func _tab_settings() -> void:
	var v := _tab("Settings")
	v.add_child(_label("Graphics", 24, head_font, GOLD))
	var h := HBoxContainer.new()
	for i in 4:
		var names := ["Low", "Medium", "High", "Ultra"]
		var idx := i
		h.add_child(_button(("▸ " if Game.quality == i else "") + names[i], func():
			Game.quality = idx
			Game.save_settings()
			Game.main.apply_quality()
			refresh_menu()))
	v.add_child(h)
	v.add_child(_label("Grass and tree density change after restarting the game.", 18, body_font, Color(1, 1, 1, .6)))
	_slider(v, "Mouse sensitivity", Game.mouse_sens, .2, 2.5, func(x): Game.mouse_sens = x)
	_slider(v, "Music", Game.vol_music, 0.0, 1.0, func(x):
		Game.vol_music = x
		Audio.update_volume())
	_slider(v, "Sound", Game.vol_sfx, 0.0, 1.0, func(x): Game.vol_sfx = x)
	var row := HBoxContainer.new()
	row.add_child(_button("Save", func():
		Game.save_game()
		Game.toast.emit("Game saved", Color(.7, 1, .8))))
	row.add_child(_spacer(12))
	row.add_child(_button("Quit to Desktop", func():
		Game.save_game()
		Game.save_settings()
		get_tree().quit()))
	v.add_child(row)

func _slider(parent: Control, text: String, val: float, lo: float, hi: float, cb: Callable) -> void:
	var h := HBoxContainer.new()
	var l := _label(text, 21)
	l.custom_minimum_size = Vector2(240, 0)
	var s := HSlider.new()
	s.min_value = lo
	s.max_value = hi
	s.step = .01
	s.value = val
	s.custom_minimum_size = Vector2(300, 22)
	s.value_changed.connect(func(x):
		cb.call(x)
		Game.save_settings())
	h.add_child(l)
	h.add_child(s)
	parent.add_child(h)

func open_shop(id: String) -> void:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", _panel_style(Color(.02, .02, .06, .95), .8))
	p.set_anchors_preset(Control.PRESET_CENTER)
	p.position = Vector2(-340, -270)
	p.custom_minimum_size = Vector2(680, 540)
	var v := VBoxContainer.new()
	p.add_child(v)
	root.add_child(p)
	Game.player.lock(true)
	_fill_shop(v, p, id)

func _fill_shop(v: VBoxContainer, p: Control, id: String) -> void:
	for c in v.get_children():
		c.queue_free()
	v.add_child(_label("Wares     (you have %d gold)" % Game.gold, 26, head_font, GOLD))
	for it_id in Game.content.shops[id]:
		var it := Game.item(it_id)
		var key: String = it_id
		var owned_it: bool = Game.owned.has(key)
		var t: String = "%s   %d gold" % [it.name, it.price]
		if owned_it:
			t = "%s   owned" % it.name
		var b := _button(t, func():
			if owned_it or Game.gold < int(it.price):
				Audio.sfx("deny")
				return
			Game.add_gold(-int(it.price))
			if it.type == "potion":
				Game.add_item(key)
			else:
				Game.owned[key] = true
				Game.equip[it.type] = key
			Game.stats_changed.emit()
			Audio.sfx("buy")
			_fill_shop(v, p, id), 18)
		b.tooltip_text = it.desc
		v.add_child(b)
	v.add_child(_button("Leave", func():
		p.queue_free()
		Game.player.lock(false)))

# ---- title and overlays ----
func show_title(on_new: Callable, on_continue: Callable) -> void:
	title = Control.new()
	title.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.add_child(title)
	var t := _label("ASTRAL AGES", 104, deco_font, Color(.9, .94, 1))
	t.set_anchors_preset(Control.PRESET_CENTER_TOP)
	t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	t.position = Vector2(-800, 80)
	t.size = Vector2(1600, 140)
	title.add_child(t)
	var sub := _label("a hundred and nineteen pages of every fantasy", 28, body_font, GOLD)
	sub.set_anchors_preset(Control.PRESET_CENTER_TOP)
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub.position = Vector2(-600, 210)
	sub.size = Vector2(1200, 50)
	title.add_child(sub)
	var v := VBoxContainer.new()
	v.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	v.position = Vector2(70, -300)
	v.add_theme_constant_override("separation", 9)
	v.custom_minimum_size = Vector2(320, 0)
	title.add_child(v)
	if Game.has_save():
		v.add_child(_button("Continue", on_continue, 24))
	v.add_child(_button("New Game", on_new, 24))
	var q := _button("Quality: " + ["Low", "Medium", "High", "Ultra"][Game.quality], func(): pass, 20)
	q.pressed.connect(func():
		Game.quality = (Game.quality + 1) % 4
		Game.save_settings()
		Game.main.apply_quality()
		q.text = "Quality: " + ["Low", "Medium", "High", "Ultra"][Game.quality])
	v.add_child(q)
	v.add_child(_button("Quit", func(): get_tree().quit(), 20))

func hide_title() -> void:
	if title:
		title.queue_free()
		title = null
	hud.visible = true
	_refresh_stats()
	_refresh_quest()

func caption(text: String, seconds := 5.0) -> void:
	var l := _label(text, 34, body_font, Color(1, 1, 1))
	l.set_anchors_preset(Control.PRESET_CENTER)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.position = Vector2(-560, 150)
	l.size = Vector2(1120, 120)
	root.add_child(l)
	var tw := create_tween()
	tw.tween_interval(seconds)
	tw.tween_property(l, "modulate:a", 0.0, 1.2)
	tw.tween_callback(l.queue_free)

func fade_to(a: float, time: float) -> void:
	var tw := create_tween()
	tw.tween_property(fade, "color:a", a, time)

func show_ending() -> void:
	fade_to(.85, 3.0)
	var l := _label("The sun goes out, and comes back kinder.\n\n%d of 119 Visions recovered.\nThe Atlas remembers you.\n\nYou may keep walking. The island has no hurry." % Game.visions.size(), 34, body_font, Color(1, 1, 1))
	l.set_anchors_preset(Control.PRESET_CENTER)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.position = Vector2(-600, -200)
	l.size = Vector2(1200, 400)
	root.add_child(l)
	var tw := create_tween()
	tw.tween_interval(10.0)
	tw.tween_property(l, "modulate:a", 0.0, 2.0)
	tw.tween_callback(l.queue_free)
	tw.tween_callback(func(): fade_to(0.0, 2.0))

# ---- updates ----
func _on_toast(text: String, c: Color) -> void:
	var l := _label(text, 25, head_font, c)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	toast_box.add_child(l)
	var tw := create_tween()
	tw.tween_interval(3.0)
	tw.tween_property(l, "modulate:a", 0.0, .8)
	tw.tween_callback(l.queue_free)

func _on_vision(id: String) -> void:
	var v: Dictionary = Game.world.visions[id]
	vision_count.text = "VISION  %d / 119" % Game.visions.size()
	vision_title.text = v.title
	vision_caption.text = v.caption
	vision_card.visible = true
	vision_card.modulate.a = 1.0
	vision_t = 6.0
	if id == "IMG_9532":
		Game.toast.emit("Low Battery: 20% mana remaining.", Color(1, .6, .5))

func show_region(n: String) -> void:
	region_lbl.text = n
	region_t = 5.0

func _refresh_quest() -> void:
	var t := ""
	var shown := 0
	for id in Game.quests:
		if Game.quests[id] == "active" and shown < 3:
			var q: Dictionary = Game.content.quests[id]
			t += q.title + "\n"
			shown += 1
	quest_lbl.text = t

func _refresh_stats() -> void:
	hp_bar.max_value = Game.max_hp()
	hp_bar.value = Game.hp
	mana_bar.max_value = Game.max_mana()
	xp_bar.max_value = Game.xp_needed()
	xp_bar.value = Game.xp
	level_lbl.text = "Lv %d" % Game.level
	gold_lbl.text = "%d gold" % Game.gold

func boss_show(n: String, b: Boss) -> void:
	boss_box.visible = true
	boss_name.text = n
	boss_bar.max_value = b.max_hp
	boss_bar.value = b.hp

func boss_hide() -> void:
	boss_box.visible = false

func _process(dt: float) -> void:
	if hud.visible:
		mana_bar.value = Game.mana
		stam_bar.max_value = Game.max_stamina()
		stam_bar.value = Game.stamina
		hp_bar.value = Game.hp
		fps_lbl.text = "%d fps" % Engine.get_frames_per_second()
	if region_t > 0.0:
		region_t -= dt
		var a := clampf(min(region_t, 5.0 - region_t), 0.0, 1.0)
		region_lbl.add_theme_color_override("font_color", Color(1, 1, 1, a))
	if vision_t > 0.0:
		vision_t -= dt
		vision_card.modulate.a = clampf(vision_t, 0.0, 1.0)
		if vision_t <= 0.0:
			vision_card.visible = false
