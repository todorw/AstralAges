class_name Effects
extends RefCounted
## GPU particle recipes: fire, smoke, regional ambience, combat bursts, floating numbers.

static var cache := {}

static func _sprite(tex: String, size: float, additive := true) -> QuadMesh:
	var key := "%s_%s_%s" % [tex, size, additive]
	if cache.has(key):
		return cache[key]
	var q := QuadMesh.new()
	q.size = Vector2(size, size)
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_texture = load("res://assets/textures/foliage/%s.png" % tex)
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	if additive:
		m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	m.vertex_color_use_as_albedo = true
	m.disable_receive_shadows = true
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	q.material = m
	cache[key] = q
	return q

static func _base(amount: int, life: float, mesh: Mesh) -> GPUParticles3D:
	var p := GPUParticles3D.new()
	p.amount = amount
	p.lifetime = life
	p.draw_pass_1 = mesh
	p.visibility_aabb = AABB(Vector3(-30, -30, -30), Vector3(60, 60, 60))
	p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return p

static func _ramp(colors: Array) -> GradientTexture1D:
	var g := Gradient.new()
	var offs := PackedFloat32Array()
	var cols := PackedColorArray()
	for i in colors.size():
		offs.append(float(i) / (colors.size() - 1))
		cols.append(colors[i])
	g.offsets = offs
	g.colors = cols
	var t := GradientTexture1D.new()
	t.gradient = g
	return t

static func _curve(points: Array) -> CurveTexture:
	var cv := Curve.new()
	for p in points:
		cv.add_point(p)
	var t := CurveTexture.new()
	t.curve = cv
	return t

static func fire(pos: Vector3, s: float, color: String) -> GPUParticles3D:
	var c0 := Color(1, .9, .5)
	var c1 := Color(1, .35, .05)
	match color:
		"blue":
			c0 = Color(.35, .6, 1.4)
			c1 = Color(.08, .14, .9)
		"red":
			c0 = Color(1, .4, .3)
			c1 = Color(.8, .02, .02)
	var p := _base(int(26 * clampf(s, .6, 2.5)), .85, _sprite("puff", 0.9 * s))
	var m := ParticleProcessMaterial.new()
	m.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	m.emission_sphere_radius = .35 * s
	m.direction = Vector3.UP
	m.spread = 12.0
	m.gravity = Vector3(0, 2.4 * s, 0)
	m.initial_velocity_min = .6 * s
	m.initial_velocity_max = 1.6 * s
	m.scale_min = .7
	m.scale_max = 1.3
	m.scale_curve = _curve([Vector2(0, .6), Vector2(.3, 1), Vector2(1, 0)])
	m.color_ramp = _ramp([Color(c0.r, c0.g, c0.b, 0), c0, c1, Color(c1.r, c1.g, c1.b, 0)])
	p.process_material = m
	p.position = pos
	return p

static func smoke(pos: Vector3, s: float) -> GPUParticles3D:
	var p := _base(int(14 * clampf(s, 1, 2.5)), 6.0, _sprite("puff", 3.0 * s, false))
	p.visibility_aabb = AABB(Vector3(-40, -10, -40), Vector3(80, 100, 80))
	var m := ParticleProcessMaterial.new()
	m.direction = Vector3(.2, 1, .1)
	m.spread = 14.0
	m.gravity = Vector3(.5, .4, .2)
	m.initial_velocity_min = 1.0 * s
	m.initial_velocity_max = 1.8 * s
	m.scale_curve = _curve([Vector2(0, .35), Vector2(1, 1)])
	m.color_ramp = _ramp([Color(.75, .78, 1, 0), Color(.75, .78, 1, .4), Color(.8, .8, .9, 0)])
	p.process_material = m
	p.position = pos
	return p

static func burst(pos: Vector3, c: Color, n: int) -> GPUParticles3D:
	var p := _base(max(n, 1), .6, _sprite("sparkle", .32))
	p.one_shot = true
	p.explosiveness = 1.0
	p.emitting = true
	var m := ParticleProcessMaterial.new()
	m.direction = Vector3.UP
	m.spread = 180.0
	m.gravity = Vector3(0, -6, 0)
	m.initial_velocity_min = 2.0
	m.initial_velocity_max = 7.0
	m.scale_curve = _curve([Vector2(0, 1), Vector2(1, 0)])
	m.color = c
	p.process_material = m
	p.position = pos
	p.finished.connect(p.queue_free)
	return p

static func sparkle_column() -> GPUParticles3D:
	var p := _base(10, 2.0, _sprite("sparkle", .22))
	var m := ParticleProcessMaterial.new()
	m.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	m.emission_sphere_radius = .7
	m.direction = Vector3.DOWN
	m.spread = 20.0
	m.gravity = Vector3(0, 0, 0)
	m.initial_velocity_min = .3
	m.initial_velocity_max = .8
	m.color = Color(.6, .85, 1)
	m.scale_curve = _curve([Vector2(0, 0), Vector2(.5, 1), Vector2(1, 0)])
	p.process_material = m
	return p

## Ambient particles that follow the camera. kind comes from the sky preset.
static func ambience(kind: String) -> GPUParticles3D:
	var tex := "sparkle"
	var size := .09
	var amount := 90
	var life := 7.0
	var c := Color(1, 1, .7)
	var grav := Vector3(.2, .05, .1)
	var vel := .3
	match kind:
		"fireflies":
			c = Color(.7, 1, .5)
			size = .1
		"motes":
			c = Color(.7, .6, 1)
		"sparkle":
			c = Color(.8, .85, 1)
			amount = 130
		"embers":
			c = Color(1, .45, .12)
			grav = Vector3(.3, .9, .2)
			vel = .9
			amount = 120
		"ash":
			tex = "soft"
			c = Color(.7, .7, .68, .6)
			grav = Vector3(.3, -.5, .2)
			size = .06
			amount = 120
		"petals":
			tex = "petal"
			c = Color(1, .75, .85)
			grav = Vector3(.5, -.6, .3)
			size = .14
			amount = 80
		"pollen":
			tex = "soft"
			c = Color(1, .95, .7, .8)
			size = .05
			amount = 90
		"birds":
			tex = "soft"
			c = Color(1, 1, 1, .5)
			size = .04
			amount = 40
		"snow":
			tex = "soft"
			c = Color(1, 1, 1)
			grav = Vector3(.2, -1.2, .1)
			size = .08
			amount = 160
	var p := _base(amount, life, _sprite(tex, size, kind != "petals" and kind != "ash" and kind != "snow"))
	p.visibility_aabb = AABB(Vector3(-40, -40, -40), Vector3(80, 80, 80))
	p.local_coords = false
	p.preprocess = 3.0
	var m := ParticleProcessMaterial.new()
	m.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	m.emission_box_extents = Vector3(26, 11, 26)
	m.direction = Vector3(1, 0, 0)
	m.spread = 180.0
	m.gravity = grav
	m.initial_velocity_min = vel * .3
	m.initial_velocity_max = vel
	m.color = c
	m.scale_curve = _curve([Vector2(0, 0), Vector2(.2, 1), Vector2(.8, 1), Vector2(1, 0)])
	m.turbulence_enabled = kind == "fireflies" or kind == "petals"
	m.turbulence_noise_strength = .6
	m.turbulence_noise_scale = 3.0
	p.process_material = m
	return p

static func cloud(pos: Vector3, s: float) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = _sprite("puff", 1.0, false)
	(mi.mesh as QuadMesh).material.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	mi.scale = Vector3.ONE * s * 2.0
	mi.position = pos
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi

static func fountain(pos: Vector3) -> GPUParticles3D:
	var p := _base(46, 1.3, _sprite("soft", .16))
	var m := ParticleProcessMaterial.new()
	m.direction = Vector3.UP
	m.spread = 16.0
	m.gravity = Vector3(0, -7, 0)
	m.initial_velocity_min = 3.6
	m.initial_velocity_max = 5.0
	m.color = Color(.8, .92, 1)
	p.process_material = m
	p.position = pos
	return p

static func beam(pos: Vector3) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var c := CylinderMesh.new()
	c.top_radius = 5.0
	c.bottom_radius = 2.2
	c.height = 400.0
	c.cap_top = false
	c.cap_bottom = false
	mi.mesh = c
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	mat.albedo_color = Color(.4, .55, 1, .16)
	mi.material_override = mat
	mi.position = pos + Vector3.UP * 200.0
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi

static func meteors(pos: Vector3) -> GPUParticles3D:
	var p := _base(10, 3.2, _sprite("sparkle", 7.0))
	p.visibility_aabb = AABB(Vector3(-400, -300, -400), Vector3(800, 500, 800))
	var m := ParticleProcessMaterial.new()
	m.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	m.emission_box_extents = Vector3(220, 30, 220)
	m.direction = Vector3(.7, -.5, .2)
	m.spread = 4.0
	m.gravity = Vector3.ZERO
	m.initial_velocity_min = 90.0
	m.initial_velocity_max = 130.0
	m.color = Color(1, .8, .5)
	p.process_material = m
	p.position = pos
	return p

static func flying_book(pos: Vector3) -> Node3D:
	var mi := MeshInstance3D.new()
	var b := BoxMesh.new()
	b.size = Vector3(.5, .05, .36)
	mi.mesh = b
	mi.material_override = Mats.get_mat("paper")
	mi.position = pos
	mi.rotation = Vector3(randf(), randf() * TAU, randf())
	var tw := mi.create_tween().set_loops()
	tw.tween_property(mi, "position:y", pos.y + randf_range(.5, 1.2), randf_range(1.6, 3.0)).set_trans(Tween.TRANS_SINE)
	tw.tween_property(mi, "position:y", pos.y, randf_range(1.6, 3.0)).set_trans(Tween.TRANS_SINE)
	return mi

static var _arc: ArrayMesh

## A pale crescent left in the air by a sword stroke. kind 0 and 1 sweep across, 2 is the overhead slam.
static func slash(pos: Vector3, yaw: float, kind: int) -> MeshInstance3D:
	if _arc == null:
		var v := PackedVector3Array()
		var c := PackedColorArray()
		var idx := PackedInt32Array()
		var n := 24
		for i in n + 1:
			var t := float(i) / n
			var a := lerpf(-1.25, 1.25, t)
			var r0 := 0.85
			var r1 := 1.45 + 0.12 * sin(t * PI)
			v.append(Vector3(sin(a) * r0, 0, cos(a) * r0))
			v.append(Vector3(sin(a) * r1, 0, cos(a) * r1))
			var al := pow(t, 1.6)      # bright at the leading edge, gone at the tail
			c.append(Color(1, 1, 1, al * .25))
			c.append(Color(1, 1, 1, al))
			if i > 0:
				var b := (i - 1) * 2
				idx.append_array([b, b + 1, b + 2, b + 1, b + 3, b + 2])
		var arr := []
		arr.resize(Mesh.ARRAY_MAX)
		arr[Mesh.ARRAY_VERTEX] = v
		arr[Mesh.ARRAY_COLOR] = c
		arr[Mesh.ARRAY_INDEX] = idx
		_arc = ArrayMesh.new()
		_arc.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	var mi := MeshInstance3D.new()
	mi.mesh = _arc
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.vertex_color_use_as_albedo = true
	m.albedo_color = Color(.9, .95, 1.0, .9) if kind < 2 else Color(1, .92, .7, .9)
	mi.material_override = m
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.position = pos
	var b := Basis(Vector3.UP, yaw)
	if kind == 1:
		b = b * Basis(Vector3.FORWARD, PI) * Basis(Vector3.BACK, -.6)       # the backhand, mirrored
	elif kind == 2:
		b = b * Basis(Vector3.BACK, PI * .5) * Basis(Vector3.UP, 0)           # stood on end for the slam
	else:
		b = b * Basis(Vector3.BACK, .6)
	mi.basis = b.scaled(Vector3(.6, .6, .6))
	var tw := mi.create_tween()
	tw.set_parallel(true)
	tw.tween_property(mi, "scale", Vector3(1.15, 1.15, 1.15), .2).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	tw.tween_property(m, "albedo_color:a", 0.0, .22)
	tw.chain().tween_callback(mi.queue_free)
	return mi

## Damage number rising from a target.
static func number(at: Node3D, v: float, height := 2.4) -> void:
	var l := Label3D.new()
	l.text = str(int(round(v)))
	l.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	l.no_depth_test = true
	l.font_size = 64
	l.pixel_size = .006
	l.outline_size = 12
	l.modulate = Color(1, .85, .4)
	l.position = at.global_position + Vector3(randf_range(-.5, .5), height, randf_range(-.5, .5))
	at.get_tree().current_scene.add_child(l)
	var tw := l.create_tween()
	tw.tween_property(l, "position:y", l.position.y + 1.6, .7)
	tw.parallel().tween_property(l, "modulate:a", 0.0, .7)
	tw.tween_callback(l.queue_free)

## A glowing ring on the ground warning where a boss attack will land.
static func warn(parent: Node, at: Vector3, r: float, time: float) -> void:
	var mi := MeshInstance3D.new()
	var t := TorusMesh.new()
	t.inner_radius = r * .9
	t.outer_radius = r
	t.rings = 32
	t.ring_segments = 3
	mi.mesh = t
	mi.material_override = Mats.glow(Color(1, .2, .1), 3.0)
	mi.position = at + Vector3.UP * .2
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	parent.get_tree().create_timer(time).timeout.connect(mi.queue_free)
