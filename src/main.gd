extends Node3D
## Root of the running game: assembles world systems, runs the title screen and the game loop.

# every region carries its own grade (world.json regions[].grade): tint, saturation, contrast, crunch, vignette
const GRADE_KEYS := ["crunch", "saturation", "contrast", "vignette"]
const INPUTS := {
	"forward": [KEY_W], "back": [KEY_S], "left": [KEY_A], "right": [KEY_D], "jump": [KEY_SPACE], "sprint": [KEY_SHIFT],
	"interact": [KEY_E], "bolt": [KEY_Q], "roll": [KEY_C, KEY_CTRL], "potion": [KEY_R], "whistle": [KEY_H], "menu": [KEY_TAB, KEY_I], "map": [KEY_M], "journal": [KEY_J], "pause": [KEY_ESCAPE],
}

var terrain: Terrain
var sky: SkySystem
var water: WaterSystem
var grass: GrassSystem
var clutter: ClutterSystem
var lanterns: LanternSystem
var flora: FloraSystem
var landmarks: LandmarkSystem
var populate: Populate
var courses: CourseSystem
var ui: GameUI
var player: Player
var free_cam: Camera3D
var post_mat: ShaderMaterial
var style := {}
var style_tint := Vector3.ONE
var region_id := ""
var ambience: GPUParticles3D
var amb_kind := ""
var paused := false
var in_game := false
var title_t := 0.0
var active_boss: Boss
var save_t := 0.0
var explore_t := 0.0
var dev := false

func _ready() -> void:
	Game.main = self
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	_register_inputs()
	terrain = Terrain.new()
	add_child(terrain)
	sky = SkySystem.new()
	add_child(sky)
	water = WaterSystem.new()
	add_child(water)
	grass = GrassSystem.new()
	add_child(grass)
	clutter = ClutterSystem.new()
	add_child(clutter)
	lanterns = LanternSystem.new()
	add_child(lanterns)
	flora = FloraSystem.new()
	add_child(flora)
	landmarks = LandmarkSystem.new()
	add_child(landmarks)
	populate = Populate.new()
	add_child(populate)
	courses = CourseSystem.new()
	add_child(courses)
	free_cam = Camera3D.new()
	free_cam.far = 16000.0
	free_cam.near = 0.15
	free_cam.fov = 62.0
	add_child(free_cam)
	free_cam.current = true
	_make_post()
	ui = GameUI.new()
	add_child(ui)
	apply_quality()
	get_viewport().size_changed.connect(apply_quality)
	dev = Dev.active
	sky.set_sky("moonteal", true)
	if dev:
		return
	ui.show_title(_new_game, _continue)
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	Audio.music("title")
	Audio.music_ready = true

func _register_inputs() -> void:
	for name in INPUTS:
		if not InputMap.has_action(name):
			InputMap.add_action(name)
		for key in INPUTS[name]:
			var e := InputEventKey.new()
			e.physical_keycode = key
			InputMap.action_add_event(name, e)
	for pair in [["attack", MOUSE_BUTTON_LEFT], ["block", MOUSE_BUTTON_RIGHT]]:
		if not InputMap.has_action(pair[0]):
			InputMap.add_action(pair[0])
		var m := InputEventMouseButton.new()
		m.button_index = pair[1]
		InputMap.action_add_event(pair[0], m)

func _make_post() -> void:
	var layer := CanvasLayer.new()
	layer.layer = 1
	add_child(layer)
	var rect := ColorRect.new()
	rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	post_mat = ShaderMaterial.new()
	post_mat.shader = load("res://shaders/post.gdshader")
	rect.material = post_mat
	layer.add_child(rect)
	_grade(Game.world.regions[0], 1.0)

func apply_quality() -> void:
	var q := Game.quality
	var vp := get_viewport()
	if Game.retro:
		# render straight at the retro height; the post pass samples exactly those pixels
		var lines: float = [450.0, 540.0, 600.0, 720.0][q]
		vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
		vp.scaling_3d_scale = clampf(lines / max(1.0, float(vp.get_visible_rect().size.y)), .25, 1.0)
		vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_DISABLED
		post_mat.set_shader_parameter("retro_lines", lines)
	else:
		vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_FSR if q < 3 else Viewport.SCALING_3D_MODE_BILINEAR
		vp.scaling_3d_scale = Game.render_scale if Game.render_scale > 0.0 else preset_scale()
		vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_FXAA
		post_mat.set_shader_parameter("retro_lines", 0.0)
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_ENABLED if Game.vsync else DisplayServer.VSYNC_DISABLED)
	if not Dev.active:
		var fs := DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN
		if Game.fullscreen != fs:
			DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN if Game.fullscreen else DisplayServer.WINDOW_MODE_MAXIMIZED)
	sky.sun.directional_shadow_max_distance = [140.0, 200.0, 280.0, 380.0][q]
	sky.sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS if q < 2 else DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
	RenderingServer.directional_shadow_atlas_set_size([1536, 2048, 3072, 4096][q], true)
	sky.env.volumetric_fog_enabled = q >= 2
	sky.env.ssao_enabled = q >= 2
	sky.env.glow_enabled = true
	Engine.max_fps = 0

func preset_scale() -> float:
	return [.6, .72, .85, 1.0][Game.quality]

func set_style(reg: Dictionary, instant := false) -> void:
	if instant:
		_grade(reg, 1.0)

## eases the post grade toward a region's palette; k = 1 snaps
func _grade(reg: Dictionary, k: float) -> void:
	var g: Dictionary = reg.grade
	for key in GRADE_KEYS:
		style[key] = lerpf(style.get(key, g[key]), g[key], k)
		post_mat.set_shader_parameter(key, style[key])
	var t: Array = g.tint
	style_tint = style_tint.lerp(Vector3(t[0], t[1], t[2]), k)
	post_mat.set_shader_parameter("tint", style_tint)

func dev_pose(x: float, up: float, z: float, yaw: float, pitch: float, skyname := "") -> Camera3D:
	var y := Game.height_at(x, z) + up
	free_cam.global_position = Vector3(x, max(y, 2.0), z)
	free_cam.rotation_degrees = Vector3(pitch, yaw, 0)
	sky.set_sky(skyname if skyname != "" else Game.sky_at(x, z), true)
	set_style(Game.region_at(x, z), true)
	return free_cam

# ---- flow ----
func _new_game() -> void:
	Game.reset_progress()
	var l := Game.landmark("sleeper_keep")
	var rot := deg_to_rad(float(l.rot))
	var off := Vector3(1.0, 0.3, -2.0).rotated(Vector3.UP, rot)
	_start(Vector3(l.x, l.y, l.z) + off, true)

func _continue() -> void:
	if Game.load_game():
		_start(Game.spawn_point, false)

func _start(at: Vector3, intro: bool) -> void:
	player = Player.new()
	add_child(player)
	player.global_position = at
	terrain.update_collision(at)
	flora.update_collision(at)
	# load any landmark collision under the spawn point before physics starts
	for i in landmarks.items.size():
		landmarks.update(at)
	ui.hide_title()
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	in_game = true
	player.camera.current = true
	if intro:
		ui.fade.color.a = 1.0
		ui.fade_to(0.0, 4.0)
		ui.caption("\"How it feels to hear someone getting ready at 6am\nwhile you're still cozy in bed.\"", 6.0)
		Game.find_vision("IMG_9449")
		get_tree().create_timer(7.0).timeout.connect(func():
			Game.toast.emit("Find the Reader at the ruin, just outside the keep", Color(.9, .9, .6)))

func set_paused(v: bool) -> void:
	paused = v
	get_tree().paused = v
	ui.process_mode = Node.PROCESS_MODE_ALWAYS
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE if v else Input.MOUSE_MODE_CAPTURED

func travel_to(at: Vector3) -> void:
	ui.fade_to(1.0, .3)
	await get_tree().create_timer(.35).timeout
	var p := at + Vector3(2, 1, 2)
	p.y = Game.height_at(p.x, p.z) + 1.0
	player.global_position = p
	player.velocity = Vector3.ZERO
	player.reset_physics_interpolation()
	player.pivot_s = Vector3.INF
	terrain.update_collision(p)
	flora.update_collision(p)
	ui.fade_to(0.0, .6)

func on_player_dead() -> void:
	ui.caption("You fall.\nThe Atlas keeps your place.", 3.0)
	ui.fade_to(1.0, 1.6)
	await get_tree().create_timer(2.6).timeout
	var best := Vector3.ZERO
	var bd := 1e12
	for s in populate.stones:
		if Game.waystones.has(s.id):
			var d: float = s.pos.distance_to(player.global_position)
			if d < bd:
				bd = d
				best = s.pos
	if best == Vector3.ZERO:
		var l := Game.landmark("reader_ruin")
		best = Vector3(l.x, l.y, l.z + 12.0)
	player.revive(best + Vector3(2, 1.5, 2))
	terrain.update_collision(player.global_position)
	if active_boss:
		boss_left(active_boss)
	ui.fade_to(0.0, 1.2)

func on_enemy_dead(_e: Enemy) -> void:
	pass

func boss_started(b: Boss) -> void:
	active_boss = b
	ui.boss_show(String(b.def.name), b)
	Audio.music("boss")

func boss_left(_b: Boss) -> void:
	active_boss = null
	ui.boss_hide()
	region_id = ""

func boss_finished(b: Boss) -> void:
	active_boss = null
	ui.boss_hide()
	region_id = ""
	Game.toast.emit(String(b.def.name) + " HAS FALLEN", Color(1, .8, .4))

func show_ending() -> void:
	ui.show_ending()

func _input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and not e.echo and e.keycode == KEY_F11:
		var fs := DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN
		Game.fullscreen = not fs
		Game.save_settings()
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_MAXIMIZED if fs else DisplayServer.WINDOW_MODE_FULLSCREEN)

func _unhandled_input(e: InputEvent) -> void:
	if not in_game:
		return
	if ui.dialog.visible:
		if e.is_action_pressed("interact") or (e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT):
			ui.dialog_next()
			get_viewport().set_input_as_handled()
		return
	if ui.menu.visible:
		return
	if e.is_action_pressed("menu") or e.is_action_pressed("pause"):
		ui.toggle_menu()
	elif e.is_action_pressed("map"):
		ui.toggle_menu(4)
	elif e.is_action_pressed("journal"):
		ui.toggle_menu(3)
	elif e.is_action_pressed("interact") and not paused:
		var n := populate.nearest_talker(player.global_position)
		if n:
			ui.open_dialog(n)

func _process(delta: float) -> void:
	var cam := get_viewport().get_camera_3d()
	if cam == null:
		return
	var p := cam.global_position
	var focus := p
	if in_game and player:
		focus = player.global_position
	elif not dev:
		_title_camera(delta)
	terrain.update_view(p)
	landmarks.update(focus)
	if in_game and player:
		terrain.update_collision(focus)
		flora.update_collision(focus)
		RenderingServer.global_shader_parameter_set("g_player", focus)
		_prompt()
		_track_region(focus)
		if active_boss and is_instance_valid(active_boss):
			ui.boss_bar.value = active_boss.hp
		explore_t -= delta
		if explore_t <= 0.0:
			explore_t = .5
			Game.explore(focus)
		save_t += delta
		if save_t > 45.0:
			save_t = 0.0
			Game.save_game()
	var reg: Dictionary = Game.region_at(focus.x, focus.z)
	_grade(reg, 1.0 - exp(-delta * 0.9))
	if not dev or in_game:
		sky.set_sky(Game.sky_at(focus.x, focus.z), dev)
	_ambience(focus)

func _title_camera(delta: float) -> void:
	title_t += delta
	var l := Game.landmark("reader_ruin")
	var towers := Vector3(l.x - 7.0, l.y + 26.0, l.z - 17.0)
	var dir := Vector3(.866, 0, .5)
	var side := Vector3(-.5, 0, .866)
	var pos := towers - dir * 74.0 + side * sin(title_t * .05) * 14.0
	pos.y = l.y + 5.0 + sin(title_t * .07) * 1.5
	free_cam.global_position = pos
	free_cam.look_at(towers + Vector3(0, 22, 0), Vector3.UP)
	sky.set_sky("moonteal")

func _prompt() -> void:
	var t := ""
	var n := populate.nearest_talker(player.global_position)
	if n:
		t = "E   Talk to " + String(n.def.name)
	ui.prompt_lbl.text = t

func _track_region(at: Vector3) -> void:
	var r: Dictionary = Game.region_at(at.x, at.z)
	if r.id == region_id:
		return
	region_id = r.id
	ui.show_region(r.name)
	if active_boss == null:
		Audio.music(r.music)

func _ambience(at: Vector3) -> void:
	var kind: String = sky.target.get("particles", "") if sky.target.size() > 0 else ""
	if kind != amb_kind:
		amb_kind = kind
		if ambience:
			ambience.queue_free()
		ambience = Effects.ambience(kind) if kind != "" else null
		if ambience:
			add_child(ambience)
	if ambience:
		ambience.global_position = at + Vector3.UP * 4.0
