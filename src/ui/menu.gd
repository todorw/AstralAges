class_name GameMenu
extends Control
## The pause menu: Hero, Gear, Quests, Atlas, Map and Settings, under one ornate frame.

const TABS := ["Hero", "Gear", "Quests", "Atlas", "Map", "Settings"]

var tab := 0
var in_game := true
var tabs_row: HBoxContainer
var page: Control
var preview: SubViewport
var preview_actor: ActorVisual

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	process_mode = Node.PROCESS_MODE_ALWAYS
	var dim := ColorRect.new()
	dim.color = Color(0, 0, .02, .62)
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(dim)
	var frame := UITheme.panel("frame", 34)
	frame.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	frame.offset_left = 56
	frame.offset_right = -56
	frame.offset_top = 36
	frame.offset_bottom = -36
	add_child(frame)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	frame.add_child(v)
	var head := HBoxContainer.new()
	head.add_child(UITheme.label("ASTRAL AGES", 30, "deco", Color(.9, .93, 1)))
	var sp := Control.new()
	sp.custom_minimum_size.x = 40
	head.add_child(sp)
	tabs_row = HBoxContainer.new()
	tabs_row.add_theme_constant_override("separation", 6)
	tabs_row.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	head.add_child(tabs_row)
	head.add_child(UITheme.keycap("Esc"))
	head.add_child(UITheme.label(" close", 17, "head", UITheme.MUTED))
	v.add_child(head)
	var d := UITheme.divider(1600)
	d.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	v.add_child(d)
	page = Control.new()
	page.size_flags_vertical = Control.SIZE_EXPAND_FILL
	page.clip_contents = true
	v.add_child(page)

func open(t: int, game_running: bool) -> void:
	in_game = game_running
	if t >= 0:
		tab = t
	if not in_game:
		tab = 5
	visible = true
	_build()

func close() -> void:
	visible = false
	_clear_preview()
	for c in page.get_children():
		c.queue_free()

func _build() -> void:
	for c in tabs_row.get_children():
		c.queue_free()
	for i in TABS.size():
		if not in_game and i != 5:
			continue
		var idx := i
		tabs_row.add_child(UITheme.tab(TABS[i], i == tab, func():
			tab = idx
			_build()))
	_clear_preview()
	for c in page.get_children():
		c.queue_free()
	match tab:
		0: _hero()
		1: _gear()
		2: _quests()
		3: _atlas()
		4: _map()
		5: _settings()

func _clear_preview() -> void:
	preview = null
	preview_actor = null

func _fill(c: Control) -> Control:
	c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	page.add_child(c)
	return c

func _scroll() -> VBoxContainer:
	var s := ScrollContainer.new()
	s.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_fill(s)
	var v := VBoxContainer.new()
	v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	v.add_theme_constant_override("separation", 8)
	s.add_child(v)
	return v

func _section(parent: Control, text: String) -> void:
	var g := Control.new()
	g.custom_minimum_size.y = 6
	parent.add_child(g)
	parent.add_child(UITheme.label(text.to_upper(), 20, "head_bold", UITheme.GOLD))

func _stat(grid: GridContainer, k: String, v: String) -> void:
	grid.add_child(UITheme.label(k, 19, "head", UITheme.MUTED))
	grid.add_child(UITheme.label(v, 21, "head_bold", UITheme.INK))

# ------------------------------------------------------------------ Hero
func _hero() -> void:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 40)
	_fill(h)
	# a turning portrait of the knight, rendered in its own little world
	var box := UITheme.panel("frame_soft", 8)
	box.custom_minimum_size = Vector2(440, 0)
	var svc := SubViewportContainer.new()
	svc.stretch = true
	svc.custom_minimum_size = Vector2(420, 560)
	preview = SubViewport.new()
	preview.own_world_3d = true
	preview.transparent_bg = true
	preview.msaa_3d = Viewport.MSAA_4X
	svc.add_child(preview)
	box.add_child(svc)
	h.add_child(box)
	var world := Node3D.new()
	preview.add_child(world)
	var env := WorldEnvironment.new()
	env.environment = Environment.new()
	env.environment.background_mode = Environment.BG_CLEAR_COLOR
	env.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.environment.ambient_light_color = Color(.35, .4, .65)
	env.environment.ambient_light_energy = .9
	env.environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	world.add_child(env)
	var key := DirectionalLight3D.new()
	key.rotation_degrees = Vector3(-30, 35, 0)
	key.light_energy = 2.2
	key.light_color = Color(1, .92, .8)
	world.add_child(key)
	var rim := DirectionalLight3D.new()
	rim.rotation_degrees = Vector3(-15, 200, 0)
	rim.light_energy = 2.6
	rim.light_color = Color(.4, .55, 1)
	world.add_child(rim)
	var cam := Camera3D.new()
	cam.position = Vector3(0, 1.15, 3.3)
	cam.fov = 38.0
	world.add_child(cam)
	cam.look_at(Vector3(0, 1.05, 0))
	preview_actor = ActorVisual.new().setup("knight_hero")
	world.add_child(preview_actor)
	preview_actor.rotation.y = .5
	if preview_actor.rig:
		preview_actor.rig.set_pose("guard")

	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 8)
	v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.add_child(v)
	v.add_child(UITheme.label("The Moonbound Knight", 40, "deco", Color(.9, .93, 1)))
	v.add_child(UITheme.label("Level %d   -   %d / %d experience" % [Game.level, Game.xp, Game.xp_needed()], 21, "head", UITheme.GOLD))
	var xb := UITheme.bar(Color(1, .8, .35), 560, 10)
	xb.max_value = Game.xp_needed()
	xb.value = Game.xp
	v.add_child(xb)
	_section(v, "Attributes")
	var g := GridContainer.new()
	g.columns = 4
	g.add_theme_constant_override("h_separation", 26)
	g.add_theme_constant_override("v_separation", 6)
	_stat(g, "Health", "%d" % Game.max_hp())
	_stat(g, "Attack", "%d" % Game.attack_power())
	_stat(g, "Mana", "%d" % Game.max_mana())
	_stat(g, "Magic", "%d" % Game.magic_power())
	_stat(g, "Stamina", "%d" % Game.max_stamina())
	_stat(g, "Armour", "%d" % Game.defense())
	_stat(g, "Visions", "%d / 119" % Game.visions.size())
	_stat(g, "Sigils", "%d / 4" % Game.sigils.size())
	v.add_child(g)
	_section(v, "Skills   (%d points to spend)" % Game.skill_points)
	for s in [["str", "Strength", "Harder sword hits"], ["vit", "Vitality", "More health and stamina"], ["arc", "Arcana", "More mana, stronger moonbolts"]]:
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 14)
		var name := UITheme.label(s[1], 21, "head", UITheme.INK)
		name.custom_minimum_size.x = 150
		row.add_child(name)
		for i in 10:
			row.add_child(UITheme.icon("check_on" if i < Game.skills[s[0]] else "check_off", 20))
		var key2: String = s[0]
		if Game.skill_points > 0:
			row.add_child(UITheme.button("+", func():
				Game.skills[key2] += 1
				Game.skill_points -= 1
				Game.hp = min(Game.hp + 18, Game.max_hp())
				Game.stats_changed.emit()
				_build(), 18))
		row.add_child(UITheme.label(s[2], 17, "body", UITheme.MUTED))
		v.add_child(row)
	_section(v, "Abilities")
	var names := {"double_jump": ["Double Jump", "Defeat the Gourd Horror"], "air_dash": ["Air Dash", "Shift in the air. From DJ Grubnuk"], "glide": ["Cape Glide", "Hold Space while falling. Atop Cloudspire"], "moon_step": ["Moon Step", "A third jump. Atop Hatmount"], "horse": ["Horse Whistle", "Press H. From Castle Greywatch"]}
	var ag := GridContainer.new()
	ag.columns = 2
	ag.add_theme_constant_override("h_separation", 30)
	for k in names:
		var on: bool = Game.abilities[k]
		var row := HBoxContainer.new()
		row.add_child(UITheme.icon("check_on" if on else "check_off", 22))
		row.add_child(UITheme.label(names[k][0] if on else "Locked", 20, "head", UITheme.INK if on else UITheme.MUTED))
		row.add_child(UITheme.label("   " + names[k][1], 16, "body", UITheme.MUTED))
		ag.add_child(row)
	v.add_child(ag)

func _process(dt: float) -> void:
	if preview_actor and is_instance_valid(preview_actor):
		preview_actor.rotation.y += dt * .35
		if preview_actor.rig:
			preview_actor.rig.update(dt)

# ------------------------------------------------------------------ Gear
func _gear() -> void:
	var v := _scroll()
	var slots := HBoxContainer.new()
	slots.add_theme_constant_override("separation", 18)
	for slot in ["weapon", "armor", "ring"]:
		var it := Game.item(Game.equip[slot])
		var p := UITheme.panel("frame_soft", 20)
		p.custom_minimum_size = Vector2(380, 130)
		var c := VBoxContainer.new()
		c.add_child(UITheme.label({"weapon": "WEAPON", "armor": "ARMOUR", "ring": "RING"}[slot], 16, "head_bold", UITheme.GOLD_DIM))
		c.add_child(UITheme.label(it.get("name", "Nothing"), 25, "head", UITheme.INK))
		c.add_child(UITheme.wrap(UITheme.label(it.get("desc", "An empty slot."), 17, "body", UITheme.MUTED), 340))
		p.add_child(c)
		slots.add_child(p)
	v.add_child(slots)
	_section(v, "Your arms and armour")
	var g := GridContainer.new()
	g.columns = 3
	g.add_theme_constant_override("h_separation", 14)
	g.add_theme_constant_override("v_separation", 10)
	for id in Game.owned:
		var it := Game.item(id)
		var key: String = id
		var stat := "Attack +%d" % it.atk if it.has("atk") else ("Armour +%d" % it.def if it.has("def") else "")
		var equipped: bool = Game.equip.get(it.type, "") == key
		var b := UITheme.button("%s   %s" % [it.name, stat], func():
			Game.equip[it.type] = key
			Game.stats_changed.emit()
			_build(), 18, equipped)
		b.custom_minimum_size = Vector2(380, 48)
		g.add_child(b)
	v.add_child(g)
	_section(v, "Supplies")
	for id in Game.inventory:
		var it := Game.item(id)
		if int(Game.inventory[id]) > 0:
			v.add_child(UITheme.label("%s  x%d   -   %s" % [it.name, Game.inventory[id], it.desc], 20, "body", UITheme.INK))

# ------------------------------------------------------------------ Quests
func _quests() -> void:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 30)
	_fill(h)
	var list := VBoxContainer.new()
	list.custom_minimum_size.x = 440
	list.add_theme_constant_override("separation", 8)
	h.add_child(list)
	var detail := VBoxContainer.new()
	detail.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	detail.add_theme_constant_override("separation", 10)
	h.add_child(detail)
	var show := func(id: String):
		for c in detail.get_children():
			c.queue_free()
		var q: Dictionary = Game.content.quests[id]
		detail.add_child(UITheme.label(q.title, 40, "deco", Color(.92, .94, 1)))
		detail.add_child(UITheme.label("Completed" if Game.quests[id] == "done" else "In progress", 18, "head_bold", UITheme.GOLD))
		detail.add_child(UITheme.divider(700))
		detail.add_child(UITheme.wrap(UITheme.label(q.desc, 24, "body", UITheme.INK), 760))
		var reward := "Reward:  %d experience,  %d gold" % [q.get("xp", 0), q.get("gold", 0)]
		if q.has("reward_ability"):
			reward += ",  a new ability"
		detail.add_child(UITheme.label(reward, 19, "head", UITheme.MUTED))
		var t = Game.quest_target(id)
		if t != null and Game.player and Game.quests[id] == "active":
			detail.add_child(UITheme.label("%d m from here. Marked on your compass and map." % int(Game.player.global_position.distance_to(t)), 18, "body", UITheme.BLUE))
	var first := ""
	for st in ["active", "done"]:
		_section(list, "Current" if st == "active" else "Completed")
		for id in Game.quests:
			if Game.quests[id] != st:
				continue
			if first == "":
				first = id
			var key: String = id
			var b := UITheme.button(Game.content.quests[id].title, func(): show.call(key), 18)
			b.alignment = HORIZONTAL_ALIGNMENT_LEFT
			list.add_child(b)
	if first != "":
		show.call(first)
	else:
		detail.add_child(UITheme.label("No quests yet. Find the Reader outside the keep.", 24, "body", UITheme.MUTED))

# ------------------------------------------------------------------ Atlas
func _atlas() -> void:
	var v := _scroll()
	var head := HBoxContainer.new()
	head.add_child(UITheme.label("The Torn Atlas", 40, "deco", Color(.92, .94, 1)))
	var sp := Control.new()
	sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	head.add_child(sp)
	head.add_child(UITheme.label("%d / 119 pages" % Game.visions.size(), 26, "head_bold", UITheme.GOLD))
	v.add_child(head)
	var pb := UITheme.bar(Color(.6, .8, 1), 1500, 8)
	pb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	pb.max_value = 119
	pb.value = Game.visions.size()
	v.add_child(pb)
	# where each page lives
	var where := {}
	var fam := {}
	for l in Game.world.landmarks:
		for id in l.vis:
			where[id] = l.name
			for r in Game.world.regions:
				if r.id == l.region:
					fam[id] = r.family
	var g := GridContainer.new()
	g.columns = 4
	g.add_theme_constant_override("h_separation", 12)
	g.add_theme_constant_override("v_separation", 12)
	var keys: Array = Game.world.visions.keys()
	keys.sort()
	var n := 1
	for k in keys:
		var found: bool = Game.visions.has(k)
		var card := PanelContainer.new()
		var col: Color = UITheme.FAMILY_COLORS.get(fam.get(k, "dark"), Color.WHITE)
		var sb := UITheme.flat(Color(.04, .04, .09, .9) if found else Color(.03, .03, .05, .7), Color(col.r, col.g, col.b, .8 if found else .25), 1, 3, 12)
		sb.border_width_left = 4
		card.add_theme_stylebox_override("panel", sb)
		card.custom_minimum_size = Vector2(330, 108)
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var c := VBoxContainer.new()
		c.add_theme_constant_override("separation", 0)
		c.add_child(UITheme.label("%03d    %s" % [n, where.get(k, "") if found else "Unknown place"], 14, "head", Color(col.r, col.g, col.b, .9) if found else UITheme.MUTED))
		c.add_child(UITheme.wrap(UITheme.label(Game.world.visions[k].title if found else "? ? ?", 21, "head_bold", UITheme.INK if found else Color(1, 1, 1, .3)), 320))
		if found:
			c.add_child(UITheme.wrap(UITheme.label(Game.world.visions[k].caption, 16, "body", UITheme.MUTED), 320))
		card.add_child(c)
		g.add_child(card)
		n += 1
	v.add_child(g)

# ------------------------------------------------------------------ Map
func _map() -> void:
	var m := MapView.new()
	_fill(m)
	m.travel.connect(func(at: Vector3):
		Game.main.ui.toggle_menu()
		Game.main.travel_to(at))
	var legend := UITheme.panel("frame_soft", 16)
	legend.position = Vector2(16, 16)
	var lv := VBoxContainer.new()
	lv.add_theme_constant_override("separation", 4)
	for pair in [["ic_player", "You"], ["ic_quest", "Quest"], ["ic_waystone", "Waystone, click to travel"], ["ic_boss", "A great foe"]]:
		var r := HBoxContainer.new()
		r.add_child(UITheme.icon(pair[0], 22))
		r.add_child(UITheme.label("  " + pair[1], 17, "head", UITheme.INK))
		lv.add_child(r)
	lv.add_child(UITheme.label("Drag to pan, wheel to zoom", 15, "body", UITheme.MUTED))
	legend.add_child(lv)
	page.add_child(legend)

# ------------------------------------------------------------------ Settings
func _row(parent: Control, text: String, ctl: Control, hint := "") -> void:
	var r := HBoxContainer.new()
	r.add_theme_constant_override("separation", 16)
	var l := UITheme.label(text, 20, "head", UITheme.INK)
	l.custom_minimum_size.x = 230
	r.add_child(l)
	r.add_child(ctl)
	if hint != "":
		r.add_child(UITheme.label(hint, 16, "body", UITheme.MUTED))
	parent.add_child(r)

func _slider_row(parent: Control, text: String, v: float, lo: float, hi: float, step: float, fmt: String, cb: Callable) -> void:
	var box := HBoxContainer.new()
	var val := UITheme.label(fmt % v, 18, "head_bold", UITheme.GOLD)
	val.custom_minimum_size.x = 70
	var s := UITheme.slider(v, lo, hi, step, func(x):
		val.text = fmt % x
		cb.call(x)
		Game.save_settings())
	box.add_child(s)
	box.add_child(val)
	_row(parent, text, box)

func _settings() -> void:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 70)
	_fill(h)
	var left := VBoxContainer.new()
	left.add_theme_constant_override("separation", 12)
	var right := VBoxContainer.new()
	right.add_theme_constant_override("separation", 12)
	h.add_child(left)
	h.add_child(right)
	var main = Game.main

	_section(left, "Graphics")
	var q := HBoxContainer.new()
	q.add_theme_constant_override("separation", 6)
	for i in 4:
		var idx := i
		q.add_child(UITheme.button(["Low", "Medium", "High", "Ultra"][i], func():
			Game.quality = idx
			Game.render_scale = 0.0
			Game.save_settings()
			main.apply_quality()
			_build(), 18, Game.quality == i))
	_row(left, "Quality", q)
	left.add_child(UITheme.wrap(UITheme.label("Medium suits this machine. High adds ambient occlusion and volumetric fog. Grass and tree density change after a restart.", 16, "body", UITheme.MUTED), 640))
	_row(left, "Retro pixels", UITheme.toggle(Game.retro, func(b):
		Game.retro = b
		Game.save_settings()
		main.apply_quality()
		_build()), "Crisp low resolution, the old RPG look")
	var rs: float = Game.render_scale if Game.render_scale > 0.0 else main.preset_scale()
	if not Game.retro:
		_slider_row(left, "Render scale", rs * 100.0, 50.0, 100.0, 1.0, "%d%%", func(x):
			Game.render_scale = x / 100.0
			main.apply_quality())
	_slider_row(left, "Field of view", Game.fov, 55.0, 90.0, 1.0, "%d", func(x): Game.fov = x)
	_row(left, "Vertical sync", UITheme.toggle(Game.vsync, func(b):
		Game.vsync = b
		Game.save_settings()
		main.apply_quality()), "Smooth frames, no tearing")
	_row(left, "Fullscreen", UITheme.toggle(Game.fullscreen, func(b):
		Game.fullscreen = b
		Game.save_settings()
		main.apply_quality()), "Also F11")
	_row(left, "Show frame rate", UITheme.toggle(Game.show_fps, func(b):
		Game.show_fps = b
		Game.save_settings()))

	_section(right, "Controls")
	_slider_row(right, "Mouse sensitivity", Game.mouse_sens, .2, 2.5, .05, "%.2f", func(x): Game.mouse_sens = x)
	_row(right, "Invert look", UITheme.toggle(Game.invert_y, func(b):
		Game.invert_y = b
		Game.save_settings()))
	_section(right, "Sound")
	_slider_row(right, "Music", Game.vol_music * 100.0, 0.0, 100.0, 1.0, "%d%%", func(x):
		Game.vol_music = x / 100.0
		Audio.update_volume())
	_slider_row(right, "Effects", Game.vol_sfx * 100.0, 0.0, 100.0, 1.0, "%d%%", func(x): Game.vol_sfx = x / 100.0)
	_section(right, "Game")
	var b := HBoxContainer.new()
	b.add_theme_constant_override("separation", 10)
	if in_game:
		b.add_child(UITheme.button("Save now", func():
			Game.save_game()
			Game.toast.emit("Game saved", Color(.7, 1, .8))))
	b.add_child(UITheme.button("Quit to desktop", func():
		if in_game:
			Game.save_game()
		Game.save_settings()
		get_tree().quit()))
	right.add_child(b)
	if not in_game:
		right.add_child(UITheme.button("Back", func(): Game.main.ui.toggle_menu()))
