class_name GameUI
extends CanvasLayer
## HUD, compass, dialogue, title screen, shop and overlays. The pause menu lives in menu.gd.

var root: Control
var hud: Control
var hp_bar: TextureProgressBar
var mana_bar: TextureProgressBar
var stam_bar: TextureProgressBar
var xp_bar: TextureProgressBar
var level_lbl: Label
var gold_lbl: Label
var flask_lbl: Label
var region_box: VBoxContainer
var region_lbl: Label
var region_sub: Label
var quest_box: PanelContainer
var quest_title: Label
var quest_desc: Label
var quest_dist: Label
var prompt_box: HBoxContainer
var prompt_lbl: Label
var toast_box: VBoxContainer
var boss_box: VBoxContainer
var boss_bar: TextureProgressBar
var boss_name: Label
var vision_card: PanelContainer
var vision_title: Label
var vision_caption: Label
var vision_count: Label
var compass: Compass
var fps_lbl: Label
var controls_panel: PanelContainer
var dialog: PanelContainer
var dialog_name: Label
var dialog_title: Label
var dialog_text: Label
var dialog_lines: Array = []
var dialog_i := 0
var dialog_npc: Npc
var menu: GameMenu
var title: Control
var title_buttons: VBoxContainer
var fade: ColorRect
var region_t := 0.0
var vision_t := 0.0
var type_t := 0.0

func _ready() -> void:
	layer = 5
	process_mode = Node.PROCESS_MODE_ALWAYS
	root = Control.new()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(root)
	_build_hud()
	_build_dialog()
	menu = GameMenu.new()
	menu.visible = false
	root.add_child(menu)
	fade = ColorRect.new()
	fade.color = Color(0, 0, 0, 0)
	fade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	fade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(fade)
	Game.toast.connect(_on_toast)
	Game.vision_found.connect(_on_vision)
	Game.quest_changed.connect(_refresh_quest)
	Game.stats_changed.connect(_refresh_stats)
	hud.visible = false

func _unhandled_input(e: InputEvent) -> void:
	if menu.visible and (e.is_action_pressed("menu") or e.is_action_pressed("pause") or e.is_action_pressed("map") or e.is_action_pressed("journal")):
		toggle_menu()
		get_viewport().set_input_as_handled()
	if e is InputEventKey and e.pressed and not e.echo and e.keycode == KEY_F1 and hud.visible:
		controls_panel.visible = not controls_panel.visible

# ------------------------------------------------------------------ HUD
func _anchor(c: Control, preset: int, pos: Vector2, size := Vector2.ZERO) -> Control:
	c.set_anchors_preset(preset)
	c.position = pos
	if size != Vector2.ZERO:
		c.size = size
	return c

func _build_hud() -> void:
	hud = Control.new()
	hud.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	hud.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(hud)

	# vitals, bottom left: a level medallion beside three bars
	var vit := HBoxContainer.new()
	vit.add_theme_constant_override("separation", 12)
	_anchor(vit, Control.PRESET_BOTTOM_LEFT, Vector2(28, -128))
	hud.add_child(vit)
	var medal := PanelContainer.new()
	medal.add_theme_stylebox_override("panel", UITheme.flat(Color(.04, .04, .1, .9), UITheme.GOLD, 2, 40, 0))
	medal.custom_minimum_size = Vector2(72, 72)
	var mv := VBoxContainer.new()
	mv.alignment = BoxContainer.ALIGNMENT_CENTER
	mv.add_theme_constant_override("separation", -6)
	var lv := UITheme.label("LEVEL", 11, "head", UITheme.GOLD_DIM)
	lv.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	level_lbl = UITheme.label("1", 32, "head_bold", UITheme.GOLD)
	level_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	mv.add_child(lv)
	mv.add_child(level_lbl)
	medal.add_child(mv)
	vit.add_child(medal)
	var bars := VBoxContainer.new()
	bars.add_theme_constant_override("separation", 5)
	bars.alignment = BoxContainer.ALIGNMENT_CENTER
	hp_bar = UITheme.bar(Color(.82, .16, .16), 330, 20)
	mana_bar = UITheme.bar(Color(.25, .45, 1), 270, 14)
	stam_bar = UITheme.bar(Color(.4, .85, .5), 210, 9)
	xp_bar = UITheme.bar(Color(1, .8, .35), 330, 5)
	for b in [hp_bar, mana_bar, stam_bar, xp_bar]:
		bars.add_child(b)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 6)
	row.add_child(UITheme.icon("ic_chest", 18, Color(1, .85, .5)))
	gold_lbl = UITheme.label("0", 17, "head", Color(1, .88, .55))
	row.add_child(gold_lbl)
	row.add_child(Control.new())
	row.get_child(2).custom_minimum_size.x = 14
	row.add_child(UITheme.keycap("R"))
	flask_lbl = UITheme.label("3 flasks", 16, "body", UITheme.MUTED)
	row.add_child(flask_lbl)
	bars.add_child(row)
	vit.add_child(bars)

	compass = Compass.new()
	_anchor(compass, Control.PRESET_CENTER_TOP, Vector2(-320, 16), Vector2(640, 46))
	hud.add_child(compass)

	region_box = VBoxContainer.new()
	region_box.alignment = BoxContainer.ALIGNMENT_CENTER
	_anchor(region_box, Control.PRESET_CENTER_TOP, Vector2(-500, 98), Vector2(1000, 120))
	region_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var d1 := UITheme.divider(520)
	d1.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	region_lbl = UITheme.label("", 52, "deco", Color(.96, .95, 1))
	region_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	region_sub = UITheme.label("", 18, "head", UITheme.GOLD)
	region_sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var d2 := UITheme.divider(520)
	d2.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	for c in [d1, region_lbl, region_sub, d2]:
		region_box.add_child(c)
	region_box.modulate.a = 0.0
	hud.add_child(region_box)

	quest_box = UITheme.panel("frame_soft", 18)
	_anchor(quest_box, Control.PRESET_TOP_RIGHT, Vector2(-410, 20))
	quest_box.custom_minimum_size = Vector2(390, 0)
	var qv := VBoxContainer.new()
	qv.add_theme_constant_override("separation", 2)
	var qh := HBoxContainer.new()
	qh.add_child(UITheme.icon("ic_quest", 22))
	quest_title = UITheme.label("", 19, "head_bold", UITheme.GOLD)
	qh.add_child(quest_title)
	qv.add_child(qh)
	quest_desc = UITheme.wrap(UITheme.label("", 17, "body", UITheme.INK), 350)
	qv.add_child(quest_desc)
	quest_dist = UITheme.label("", 15, "head", UITheme.MUTED)
	qv.add_child(quest_dist)
	quest_box.add_child(qv)
	quest_box.visible = false
	hud.add_child(quest_box)

	prompt_box = HBoxContainer.new()
	prompt_box.alignment = BoxContainer.ALIGNMENT_CENTER
	prompt_box.add_theme_constant_override("separation", 10)
	_anchor(prompt_box, Control.PRESET_CENTER_BOTTOM, Vector2(-400, -210), Vector2(800, 40))
	prompt_box.add_child(UITheme.keycap("E"))
	prompt_lbl = UITheme.label("", 23, "head", UITheme.INK)
	prompt_box.add_child(prompt_lbl)
	prompt_box.visible = false
	hud.add_child(prompt_box)

	toast_box = VBoxContainer.new()
	_anchor(toast_box, Control.PRESET_CENTER_TOP, Vector2(-450, 236), Vector2(900, 200))
	toast_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	toast_box.add_theme_constant_override("separation", 4)
	hud.add_child(toast_box)

	boss_box = VBoxContainer.new()
	_anchor(boss_box, Control.PRESET_CENTER_BOTTOM, Vector2(-420, -120), Vector2(840, 70))
	boss_name = UITheme.label("", 26, "head_bold", Color(1, .86, .7))
	boss_name.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	boss_bar = UITheme.bar(Color(.85, .12, .14), 840, 22)
	var bd := UITheme.divider(840)
	boss_box.add_child(boss_name)
	boss_box.add_child(boss_bar)
	boss_box.add_child(bd)
	boss_box.visible = false
	hud.add_child(boss_box)

	vision_card = UITheme.panel("frame", 26)
	_anchor(vision_card, Control.PRESET_CENTER_LEFT, Vector2(30, -40))
	vision_card.custom_minimum_size = Vector2(470, 0)
	var vb := VBoxContainer.new()
	var vh := HBoxContainer.new()
	vh.add_child(UITheme.icon("ic_vision", 26))
	vision_count = UITheme.label("", 15, "head_bold", UITheme.GOLD)
	vh.add_child(vision_count)
	vb.add_child(vh)
	vision_title = UITheme.wrap(UITheme.label("", 32, "deco", Color(.85, .93, 1)), 420)
	vision_caption = UITheme.wrap(UITheme.label("", 21, "body", UITheme.INK), 420)
	vb.add_child(vision_title)
	vb.add_child(UITheme.divider(420))
	vb.add_child(vision_caption)
	vision_card.add_child(vb)
	vision_card.visible = false
	hud.add_child(vision_card)

	fps_lbl = UITheme.label("", 14, "body", Color(1, 1, 1, .6))
	_anchor(fps_lbl, Control.PRESET_TOP_LEFT, Vector2(14, 10))
	hud.add_child(fps_lbl)

	var hint := HBoxContainer.new()
	hint.add_theme_constant_override("separation", 8)
	_anchor(hint, Control.PRESET_BOTTOM_RIGHT, Vector2(-190, -46))
	hint.add_child(UITheme.keycap("F1"))
	hint.add_child(UITheme.label("Controls", 17, "head", UITheme.MUTED))
	hud.add_child(hint)

	controls_panel = UITheme.panel("frame", 26)
	_anchor(controls_panel, Control.PRESET_CENTER_RIGHT, Vector2(-440, -240))
	var cg := GridContainer.new()
	cg.columns = 2
	cg.add_theme_constant_override("h_separation", 18)
	cg.add_theme_constant_override("v_separation", 6)
	for pair in [["WASD", "Move"], ["Mouse", "Look"], ["Space", "Jump, again to double jump, hold to glide"], ["Shift", "Sprint, in the air to dash"], ["LMB", "Sword combo"], ["RMB", "Block"], ["Q", "Moonbolt"], ["C", "Roll"], ["E", "Talk"], ["R", "Drink a flask"], ["H", "Whistle for your horse"], ["Tab", "Menu"], ["M", "Map"], ["J", "Atlas"], ["F11", "Fullscreen"]]:
		cg.add_child(UITheme.keycap(pair[0]))
		cg.add_child(UITheme.label(pair[1], 18, "body", UITheme.INK))
	controls_panel.add_child(cg)
	controls_panel.visible = false
	hud.add_child(controls_panel)

# ------------------------------------------------------------------ dialogue
func _build_dialog() -> void:
	dialog = UITheme.panel("frame", 30)
	dialog.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	dialog.position = Vector2(-520, -300)
	dialog.custom_minimum_size = Vector2(1040, 220)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 6)
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 14)
	dialog_name = UITheme.label("", 28, "head_bold", UITheme.GOLD)
	dialog_title = UITheme.label("", 18, "head", UITheme.MUTED)
	dialog_title.size_flags_vertical = Control.SIZE_SHRINK_END
	h.add_child(dialog_name)
	h.add_child(dialog_title)
	v.add_child(h)
	v.add_child(UITheme.divider(980))
	dialog_text = UITheme.wrap(UITheme.label("", 25, "body", UITheme.INK), 980)
	dialog_text.custom_minimum_size.y = 100
	v.add_child(dialog_text)
	var hint := HBoxContainer.new()
	hint.alignment = BoxContainer.ALIGNMENT_END
	hint.add_child(UITheme.keycap("E"))
	hint.add_child(UITheme.label("continue", 16, "head", UITheme.MUTED))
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
	dialog_name.text = d.name
	dialog_title.text = d.get("title", "")
	_show_line()
	dialog.visible = true
	Game.player.lock(true)
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	Audio.sfx("talk")

func _show_line() -> void:
	dialog_text.text = dialog_lines[dialog_i]
	dialog_text.visible_ratio = 0.0
	type_t = 0.0

func dialog_next() -> void:
	if dialog_text.visible_ratio < 1.0:
		dialog_text.visible_ratio = 1.0     # first press finishes the line
		return
	dialog_i += 1
	if dialog_i >= dialog_lines.size():
		_close_dialog()
		return
	_show_line()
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

# ------------------------------------------------------------------ menu
func toggle_menu(tab := -1) -> void:
	if menu.visible:
		menu.close()
		if Game.main.in_game:
			Game.main.set_paused(false)
		elif title:
			title.visible = true
	else:
		menu.open(tab, Game.main.in_game)
		if Game.main.in_game:
			Game.main.set_paused(true)

# ------------------------------------------------------------------ shop
func open_shop(id: String) -> void:
	var dim := ColorRect.new()
	dim.color = Color(0, 0, 0, .5)
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.add_child(dim)
	var p := UITheme.panel("frame", 32)
	p.set_anchors_preset(Control.PRESET_CENTER)
	p.position = Vector2(-380, -330)
	p.custom_minimum_size = Vector2(760, 0)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 8)
	p.add_child(v)
	dim.add_child(p)
	Game.player.lock(true)
	_fill_shop(v, dim, id)

func _fill_shop(v: VBoxContainer, dim: Control, id: String) -> void:
	for c in v.get_children():
		c.queue_free()
	var h := HBoxContainer.new()
	h.add_child(UITheme.label("WARES", 30, "head_bold", UITheme.GOLD))
	var sp := Control.new()
	sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.add_child(sp)
	h.add_child(UITheme.icon("ic_chest", 22, Color(1, .85, .5)))
	h.add_child(UITheme.label("%d gold" % Game.gold, 22, "head", Color(1, .88, .55)))
	v.add_child(h)
	v.add_child(UITheme.divider(690))
	for it_id in Game.content.shops[id]:
		var it := Game.item(it_id)
		var key: String = it_id
		var owned_it: bool = Game.owned.has(key)
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 14)
		var info := VBoxContainer.new()
		info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		info.add_theme_constant_override("separation", -2)
		var stat := ""
		if it.has("atk"):
			stat = "Attack +%d" % it.atk
		elif it.has("def"):
			stat = "Armour +%d" % it.def
		elif it.has("heal"):
			stat = "Heals %d" % it.heal
		elif it.has("mana"):
			stat = "Mana +%d" % it.mana
		elif it.has("hp"):
			stat = "Health +%d" % it.hp
		info.add_child(UITheme.label(it.name, 21, "head", UITheme.INK))
		info.add_child(UITheme.label("%s   -   %s" % [stat, it.desc], 16, "body", UITheme.MUTED))
		row.add_child(info)
		var can: bool = not owned_it and Game.gold >= int(it.price)
		var b := UITheme.button("Owned" if owned_it else "%d gold" % it.price, func():
			if not can:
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
			_fill_shop(v, dim, id), 17)
		b.custom_minimum_size.x = 130
		b.disabled = not can
		row.add_child(b)
		v.add_child(row)
	v.add_child(UITheme.divider(690))
	var leave := UITheme.button("Leave", func():
		dim.queue_free()
		Game.player.lock(false))
	leave.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	v.add_child(leave)

# ------------------------------------------------------------------ title
func show_title(on_new: Callable, on_continue: Callable) -> void:
	title = Control.new()
	title.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.add_child(title)
	var shade := TextureRect.new()
	var g := GradientTexture2D.new()
	var gr := Gradient.new()
	gr.colors = PackedColorArray([Color(0, 0, 0, .7), Color(0, 0, 0, 0)])
	g.gradient = gr
	g.fill_from = Vector2(0, .5)
	g.fill_to = Vector2(.6, .5)
	shade.texture = g
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	shade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	title.add_child(shade)
	var col := VBoxContainer.new()
	col.set_anchors_preset(Control.PRESET_CENTER_LEFT)
	col.position = Vector2(90, -260)
	col.add_theme_constant_override("separation", 6)
	title.add_child(col)
	col.add_child(UITheme.label("ASTRAL AGES", 96, "deco", Color(.93, .95, 1)))
	var d := UITheme.divider(560)
	col.add_child(d)
	col.add_child(UITheme.label("a hundred and nineteen pages of every fantasy", 26, "body", UITheme.GOLD))
	var gap := Control.new()
	gap.custom_minimum_size.y = 40
	col.add_child(gap)
	title_buttons = VBoxContainer.new()
	title_buttons.add_theme_constant_override("separation", 10)
	col.add_child(title_buttons)
	var add := func(text: String, cb: Callable):
		var b := UITheme.button(text, cb, 24)
		b.custom_minimum_size = Vector2(380, 56)
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		title_buttons.add_child(b)
	if Game.has_save():
		add.call("Continue", on_continue)
	add.call("New Game", on_new)
	add.call("Settings", func():
		title.visible = false
		menu.open(5, false))
	add.call("Quit", func(): get_tree().quit())
	var foot := UITheme.label("Godot 4.7   -   F11 fullscreen", 15, "body", Color(1, 1, 1, .4))
	foot.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	foot.position = Vector2(90, -44)
	title.add_child(foot)

func hide_title_buttons() -> void:
	title_buttons.visible = false

func hide_title() -> void:
	if title:
		title.queue_free()
		title = null
	hud.visible = true
	_refresh_stats()
	_refresh_quest()

func caption(text: String, seconds := 5.0) -> void:
	var l := UITheme.label(text, 34, "body", Color(1, 1, 1))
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
	var v := VBoxContainer.new()
	v.set_anchors_preset(Control.PRESET_CENTER)
	v.position = Vector2(-600, -220)
	v.custom_minimum_size = Vector2(1200, 0)
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	var t := UITheme.label("The sun goes out, and comes back kinder.", 44, "deco", Color(1, .95, .85))
	t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.add_child(t)
	var d := UITheme.divider(700)
	d.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	v.add_child(d)
	var b := UITheme.label("%d of 119 Visions recovered. The Atlas remembers you.\nYou may keep walking. The island has no hurry." % Game.visions.size(), 28, "body", UITheme.INK)
	b.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.add_child(b)
	root.add_child(v)
	v.modulate.a = 0.0
	var tw := create_tween()
	tw.tween_interval(2.0)
	tw.tween_property(v, "modulate:a", 1.0, 2.0)
	tw.tween_interval(9.0)
	tw.tween_property(v, "modulate:a", 0.0, 2.0)
	tw.tween_callback(v.queue_free)
	tw.tween_callback(func(): fade_to(0.0, 2.0))

# ------------------------------------------------------------------ updates
func _on_toast(text: String, c: Color) -> void:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", UITheme.flat(Color(.02, .02, .06, .72), Color(c.r, c.g, c.b, .6), 1, 3, 10))
	p.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	var l := UITheme.label(text, 22, "head", c)
	p.add_child(l)
	toast_box.add_child(p)
	p.modulate.a = 0.0
	var tw := create_tween()
	tw.tween_property(p, "modulate:a", 1.0, .25)
	tw.tween_interval(3.2)
	tw.tween_property(p, "modulate:a", 0.0, .8)
	tw.tween_callback(p.queue_free)

func _on_vision(id: String) -> void:
	var v: Dictionary = Game.world.visions[id]
	vision_count.text = "  VISION  %d / 119" % Game.visions.size()
	vision_title.text = v.title
	vision_caption.text = v.caption
	vision_card.visible = true
	vision_card.modulate.a = 1.0
	vision_t = 6.5
	if id == "IMG_9532":
		Game.toast.emit("Low Battery: 20% mana remaining.", Color(1, .6, .5))

func show_region(n: String) -> void:
	region_lbl.text = n
	var r: Dictionary = Game.region_at(Game.player.global_position.x, Game.player.global_position.z) if Game.player else {}
	var fam := {"dark": "Dark Fantasy", "astral": "Astral Fantasy", "light": "Light Fantasy", "space": "Space Fantasy", "adventure": "Adventure Fantasy", "ages": "The Ages"}
	region_sub.text = fam.get(r.get("family", ""), "")
	region_t = 5.5

func _refresh_quest() -> void:
	var best := ""
	for id in Game.quests:
		if Game.quests[id] == "active":
			best = id
			if id.begins_with("main"):
				break
	quest_box.visible = best != ""
	if best != "":
		var q: Dictionary = Game.content.quests[best]
		quest_title.text = "  " + q.title
		quest_desc.text = q.desc
		quest_box.set_meta("q", best)

func _refresh_stats() -> void:
	hp_bar.max_value = Game.max_hp()
	hp_bar.value = Game.hp
	mana_bar.max_value = Game.max_mana()
	xp_bar.max_value = Game.xp_needed()
	xp_bar.value = Game.xp
	level_lbl.text = str(Game.level)
	gold_lbl.text = str(Game.gold)
	flask_lbl.text = "%d flasks" % int(Game.inventory.get("potion", 0))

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
		hp_bar.value = lerpf(hp_bar.value, Game.hp, 1.0 - exp(-dt * 10.0))
		fps_lbl.visible = Game.show_fps
		fps_lbl.text = "%d fps" % Engine.get_frames_per_second()
		prompt_box.visible = prompt_lbl.text != ""
		if quest_box.visible and Game.player and quest_box.has_meta("q"):
			var t = Game.quest_target(quest_box.get_meta("q"))
			quest_dist.text = "%d m away" % int(Game.player.global_position.distance_to(t)) if t != null else ""
	if dialog.visible and dialog_text.visible_ratio < 1.0:
		type_t += dt
		var n := dialog_text.get_total_character_count()
		dialog_text.visible_ratio = clampf(type_t * 55.0 / max(n, 1), 0.0, 1.0)
	if region_t > 0.0:
		region_t -= dt
		region_box.modulate.a = clampf(min(region_t, 5.5 - region_t) * 1.2, 0.0, 1.0)
	if vision_t > 0.0:
		vision_t -= dt
		vision_card.modulate.a = clampf(vision_t, 0.0, 1.0)
		if vision_t <= 0.0:
			vision_card.visible = false

## The strip at the top of the screen: bearings, waystones and the quest target.
class Compass extends Control:
	func _ready() -> void:
		mouse_filter = Control.MOUSE_FILTER_IGNORE

	func _process(_d: float) -> void:
		queue_redraw()

	func _draw() -> void:
		var p = Game.player
		if p == null:
			return
		var w := size.x
		var mid := w * .5
		draw_texture_rect(UITheme.tex("bar_back"), Rect2(0, 8, w, 30), false, Color(1, 1, 1, .9))
		var heading: float = -p.cam_yaw
		var f := UITheme.font("head_bold")
		var span := PI * .55          # half the field shown on the strip
		var to_x := func(bearing: float) -> float:
			var rel := wrapf(bearing - heading, -PI, PI)
			return mid + rel / span * mid
		for k in 24:
			var b := float(k) / 24.0 * TAU
			var x: float = to_x.call(b)
			if x < 8 or x > w - 8:
				continue
			var major := k % 6 == 0
			var fade: float = 1.0 - absf(x - mid) / mid
			if major:
				var t: String = ["N", "E", "S", "W"][k / 6]
				draw_string(f, Vector2(x - 7, 31), t, HORIZONTAL_ALIGNMENT_LEFT, -1, 19, Color(UITheme.GOLD.r, UITheme.GOLD.g, UITheme.GOLD.b, fade))
			else:
				draw_line(Vector2(x, 16 if k % 3 == 0 else 20), Vector2(x, 30), Color(.85, .8, .7, fade * .7), 1.5)
		var pos: Vector3 = p.global_position
		var mark := func(target: Vector3, icon: String, s: float):
			var d := target - pos
			var x: float = to_x.call(atan2(d.x, -d.z))
			if x > 10 and x < w - 10:
				draw_texture_rect(UITheme.tex(icon), Rect2(x - s * .5, 23 - s * .5, s, s), false)
		for st in Game.main.populate.stones:
			if Game.waystones.has(st.id) and st.pos.distance_to(pos) < 900.0:
				mark.call(st.pos, "ic_waystone", 18.0)
		var qb: PanelContainer = Game.main.ui.quest_box
		if qb.visible and qb.has_meta("q"):
			var t = Game.quest_target(qb.get_meta("q"))
			if t != null:
				mark.call(t, "ic_quest", 24.0)
		draw_line(Vector2(mid, 4), Vector2(mid, 12), UITheme.GOLD, 2.0)
