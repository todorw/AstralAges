extends Node
## Development harness, inert unless launched with `-- --shots=file --out=dir`.
## Script lines:
##   name x up z yaw pitch [sky]    fly the free camera and save a screenshot
##   @new                           start a new game
##   @tp x z [up]                   teleport the player
##   @wait frames                   let the game run
##   @press action / @release action
##   @shot name                     screenshot
##   @look yaw pitch                aim the player camera (radians)
##   @do expression-name            run a named test step
##   @log                           print player state

var script_lines: Array = []
var active := false
var wait := 0
var out_dir := ""
var cam: Camera3D
var frames := 0
var ft := 0.0
var cur_name := ""
var pending_shot := ""
var title_shot := ""

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--shots="):
			var txt := FileAccess.get_file_as_string(a.substr(8))
			for l in txt.split("\n", false):
				var p := l.strip_edges().split(" ", false)
				if p.size() >= 1:
					script_lines.append(p)
			active = true
			DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
			RenderingServer.viewport_set_measure_render_time(get_viewport().get_viewport_rid(), true)
		if a.begins_with("--out="):
			out_dir = a.substr(6)
		if a.begins_with("--title="):
			title_shot = a.substr(8)

func _shoot(n: String) -> void:
	var img := get_viewport().get_texture().get_image()
	img.save_jpg(out_dir + "/" + n + ".jpg", 0.88)
	print("shot ", n, " fps~", snappedf(frames / max(ft, 0.001), 0.1), " draw=", Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME), " prims=", Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME), " vram=", int(Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED) / 1048576.0), " nodes=", Performance.get_monitor(Performance.OBJECT_NODE_COUNT))

var title_frames := 0
var hitch_on := false
var hitch_times: Array[float] = []
func _process(delta: float) -> void:
	if hitch_on:
		hitch_times.append(delta * 1000.0)
	if title_shot != "":
		title_frames += 1
		if title_frames == 236 and title_shot.contains("splash"):
			Game.main.ui.hide_title_buttons()      # the splash shows no buttons
		if title_frames == 240:
			get_viewport().get_texture().get_image().save_png(title_shot)
			print("title shot saved")
			get_tree().quit()
	if not active:
		return
	if wait > 0:
		wait -= 1
		ft += delta
		frames += 1
		if wait == 0 and pending_shot != "":
			_shoot(pending_shot)
			pending_shot = ""
		return
	if script_lines.is_empty():
		print("shots done")
		get_tree().quit()
		return
	var main := get_tree().current_scene
	if main == null or not main.has_method("dev_pose"):
		return
	var p: Array = script_lines.pop_front()
	var cmd: String = p[0]
	if not cmd.begins_with("@"):
		cur_name = cmd
		cam = main.dev_pose(float(p[1]), float(p[2]), float(p[3]), float(p[4]), float(p[5]), p[6] if p.size() > 6 else "")
		wait = 70
		frames = 0
		ft = 0.0
		pending_shot = cur_name
		return
	match cmd:
		"@new":
			main._new_game()
			wait = 30
		"@tp":
			var x := float(p[1])
			var z := float(p[2])
			var up := float(p[3]) if p.size() > 3 else 1.0
			Game.player.global_position = Vector3(x, Game.height_at(x, z) + up, z)
			Game.player.velocity = Vector3.ZERO
			Game.player.reset_physics_interpolation()
			Game.player.pivot_s = Vector3.INF
			main.terrain.update_collision(Game.player.global_position)
			wait = 5
		"@wait":
			wait = int(p[1])
			frames = 0
			ft = 0.0
		"@press":
			await get_tree().physics_frame
			Input.action_press(p[1])
		"@release":
			await get_tree().physics_frame
			Input.action_release(p[1])
		"@tap":
			await get_tree().physics_frame
			Input.action_press(p[1])
			await get_tree().physics_frame
			await get_tree().physics_frame
			Input.action_release(p[1])
		"@shot":
			pending_shot = p[1]
			wait = 2
		"@look":
			Game.player.cam_yaw = float(p[1])
			Game.player.cam_pitch = float(p[2])
		"@unlock":
			for k in Game.abilities:
				Game.abilities[k] = true
		"@heal":
			Game.hp = Game.max_hp()
		"@log":
			var pl: Node3D = Game.player
			print("LOG pos=", pl.global_position, " vel=", pl.velocity, " floor=", pl.is_on_floor(), " hp=", Game.hp, " lvl=", Game.level, " enemies=", Game.enemies.size(), " visions=", Game.visions.size(), " quests=", Game.quests.size(), " talkers=", Game.main.populate.talkers.size())
		"@talk":
			var n: Npc = Game.main.populate.nearest_talker(Game.player.global_position)
			print("nearest talker: ", n.npc_id if n else "none")
			if n:
				Game.main.ui.open_dialog(n)
		"@nextdialog":
			Game.main.ui.dialog_next()
		"@menu":
			Game.main.ui.toggle_menu(int(p[1]))
		"@off":
			var m: Node = Game.main
			match p[1]:
				"grass": m.grass.visible = false
				"flora": m.flora.visible = false
				"sky": m.sky.dome.visible = false
				"shadow": m.sky.sun.shadow_enabled = false
				"post": m.post_mat.set_shader_parameter("crunch", 0.0); m.get_child(m.get_child_count() - 3).visible = false
				"glow": m.sky.env.glow_enabled = false
				"terrain": m.terrain.visible = false
				"landmarks": m.landmarks.visible = false
				"water": m.water.visible = false
				"c0": m.clutter.get_child(0).visible = false
				"c1": m.clutter.get_child(1).visible = false
				"c2": m.clutter.get_child(2).visible = false
		"@fps":
			wait = 90
			frames = 0
			ft = 0.0
			await get_tree().create_timer(.1).timeout
		"@report":
			var vp := get_viewport().get_viewport_rid()
			print("REPORT ", p[1], " fps=", snappedf(frames / max(ft, 0.001), 0.1), " ms=", snappedf(ft * 1000.0 / max(frames, 1), 0.1), " script=", snappedf(Performance.get_monitor(Performance.TIME_PROCESS) * 1000.0, .1), " phys=", snappedf(Performance.get_monitor(Performance.TIME_PHYSICS_PROCESS) * 1000.0, .1), " rcpu=", snappedf(RenderingServer.viewport_get_measured_render_time_cpu(vp) + RenderingServer.get_frame_setup_time_cpu(), .1), " rgpu=", snappedf(RenderingServer.viewport_get_measured_render_time_gpu(vp), .1), " draw=", Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME), " objs=", Performance.get_monitor(Performance.RENDER_TOTAL_OBJECTS_IN_FRAME), " prims=", Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME))
		"@quality":
			Game.quality = int(p[1])
			Game.main.apply_quality()
		"@state":
			print("STATE quests=", Game.quests, " abilities=", Game.abilities, " gold=", Game.gold, " lvl=", Game.level, " relics=", Game.relics, " sigils=", Game.sigils, " stones=", Game.waystones.size(), " hp=", Game.hp)
		"@bosskill":
			for e in Game.enemies.duplicate():
				if e is Boss:
					print("killing boss ", e.id)
					e.active = true
					e.take_damage(1e7, Game.player.global_position)
		"@course":
			var cs: CourseSystem = Game.main.courses
			print("prizes loaded: ", cs.prizes.size(), " pads ", cs.pads.size(), " movers ", cs.movers.size(), " phasers ", cs.phasers.size())
			for z in cs.prizes:
				if is_instance_valid(z.node) and z.def.id == p[1]:
					Game.player.global_position = z.node.global_position + Vector3(0, -.8, 0)
					Game.player.velocity = Vector3.ZERO
					print("moved onto prize ", z.def.id)
		"@attune":
			for s in Game.main.populate.stones:
				Game.waystones[s.id] = true
		"@travel":
			Game.main.travel_to(Game.main.populate.stones[int(p[1])].pos)
		"@die":
			Game.player.hurt_t = 0.0
			Game.hp = 1.0
			Game.player.hurt(9999.0, Game.player.global_position)
		"@savetest":
			Game.save_game()
			var before := [Game.level, Game.gold, Game.quests.size(), Game.visions.size()]
			Game.reset_progress()
			var ok := Game.load_game()
			print("SAVE ok=", ok, " before=", before, " after=", [Game.level, Game.gold, Game.quests.size(), Game.visions.size()])
		"@shop":
			Game.main.ui.open_shop(p[1])
		"@money":
			Game.add_gold(5000)
		"@levelup":
			Game.add_xp(100000)
		"@potion":
			Game.hp = 10.0
			await get_tree().physics_frame
			Input.action_press("potion")
			await get_tree().physics_frame
			await get_tree().physics_frame
			Input.action_release("potion")
		"@face":
			for e in Game.enemies:
				if e is Boss and is_instance_valid(e):
					var d: Vector3 = e.global_position - Game.player.global_position
					Game.player.body_yaw = atan2(d.x, d.z)
					Game.player.cam_yaw = atan2(d.x, d.z) - PI
					if d.length() > 7.0:
						Game.player.global_position += d.normalized() * (d.length() - 5.0)
		"@course_test":
			var cs: CourseSystem = Game.main.courses
			var c0: Dictionary = {}
			for c in cs.courses:
				if c.c.id == p[1]:
					c0 = c
			Game.player.global_position = c0.base + Vector3(0, 3, 0)
			wait = 40
			await get_tree().create_timer(1.0).timeout
			print("course built: ", c0.root != null, " pads=", cs.pads.size(), " movers=", cs.movers.size(), " phasers=", cs.phasers.size(), " prizes=", cs.prizes.size())
			if not cs.pads.is_empty():
				var a: Node3D = cs.pads[0].area
				Game.player.global_position = a.global_position + Vector3(0, .6, 0)
				Game.player.velocity = Vector3.ZERO
				var y0: float = Game.player.global_position.y
				var top := y0
				for i in 90:
					await get_tree().physics_frame
					top = max(top, Game.player.global_position.y)
				print("LAUNCH rise=", snappedf(top - y0, .01), " wanted>=", snappedf(cs.pads[0].v * cs.pads[0].v / 50.0 - 1.3, .01))
			for z in cs.prizes:
				if is_instance_valid(z.node) and z.def.id == p[1]:
					Game.player.global_position = z.node.global_position + Vector3(0, -.8, 0)
					Game.player.velocity = Vector3.ZERO
					print("on the summit of ", z.def.id)
		"@sunfight":
			Game.sigils = {"dark": true, "light": true, "space": true, "adventure": true}
			var sl := Game.landmark("rage_castle")
			Game.player.global_position = Vector3(sl.x, Game.height_at(sl.x, sl.z + 74.0) + 1.0, sl.z + 74.0)
			Game.player.cam_yaw = 0.0
			Game.player.cam_pitch = 0.62
		"@cam":
			Game.player.cam_target_dist = float(p[1])
			Game.player.cam_dist = float(p[1])
			Game.player.col_dist = float(p[1])
		"@hud":
			Game.main.ui.hud.visible = p[1] == "on"
		"@dbg":
			var mn: Control = Game.main.ui.menu
			print("DBG root=", Game.main.ui.root.size, " menu=", mn.size, " pos=", mn.position, " frame=", mn.get_child(1).size, " page=", mn.page.size, " anchors=", mn.anchor_right, ",", mn.anchor_bottom)
		"@hitch_start":
			hitch_times.clear()
			hitch_on = true
		"@hitch_report":
			hitch_on = false
			var s := hitch_times.duplicate()
			s.sort()
			var n := s.size()
			var over := 0
			for t in s:
				if t > 50.0:
					over += 1
			print("HITCH ", p[1], " frames=", n, " median=", snappedf(s[n / 2], .1), " p99=", snappedf(s[int(n * .99)], .1), " max=", snappedf(s[n - 1], .1), " over50ms=", over)
		"@frame":
			# stand the hidden player where an actor is and swing the camera round to its face
			var fx := float(p[1])
			var fz := float(p[2])
			Game.player.global_position = Vector3(fx, Game.height_at(fx, fz) + float(p[5]), fz)
			Game.player.velocity = Vector3.ZERO
			Game.player.reset_physics_interpolation()
			Game.player.pivot_s = Vector3.INF
			Game.player.cam_yaw = float(p[3])
			Game.player.cam_pitch = .06
			Game.player.cam_target_dist = float(p[4])
			Game.player.cam_dist = float(p[4])
			Game.player.col_dist = float(p[4])
			Game.main.terrain.update_collision(Game.player.global_position)
			wait = 5
		"@lights":
			var ls: LanternSystem = Game.main.lanterns
			print("LANTERNS spots=", ls.spots.size())
			for l in ls.lights:
				print("  light at ", l.global_position, " e=", snappedf(l.light_energy, .01), " on=", l.get_meta("on", false), " visible=", l.is_visible_in_tree())
		"@hide":
			Game.player.visual.visible = false
		"@quit":
			get_tree().quit()
