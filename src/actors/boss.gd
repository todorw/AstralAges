class_name Boss
extends Node3D
## Boss encounters. Attack patterns are shared and mixed per boss in content.json.

var id := ""
var def: Dictionary
var hp := 100.0
var max_hp := 100.0
var dmg := 10.0
var hit_radius := 2.0
var visual: ActorVisual
var home := Vector3.ZERO
var phase_t := 0.0
var action := "idle"
var action_t := 0.0
var cd := 2.0
var flying := false
var sky_boss := false
var dead := false
var dead_t := 0.0
var active := false
var attacks: Array = []
var attack_i := 0
var leap_from := Vector3.ZERO
var leap_to := Vector3.ZERO
var charge_dir := Vector3.ZERO
var orbit := 0.0
var hit_done := false

func setup(boss_id: String, pos: Vector3) -> Boss:
	id = boss_id
	def = Game.content.bosses[id]
	max_hp = float(def.hp)
	hp = max_hp
	dmg = float(def.dmg)
	attacks = def.attacks
	position = pos
	home = pos
	flying = def.get("flying", false)
	sky_boss = def.get("sky", false)
	hit_radius = 2.2 * float(def.scale)
	if flying:
		hit_radius = 5.0 * float(def.scale)
	if sky_boss:
		hit_radius = 30.0
	if id == "ragesun":
		_make_sun()
	else:
		visual = ActorVisual.new().setup(def.model, true)
		visual.scale = Vector3.ONE * float(def.scale)
		add_child(visual)
		if id == "gourd":
			var l := OmniLight3D.new()
			l.position = Vector3(0, 2.8, 2)
			l.light_color = Color(1, .6, .15)
			l.light_energy = 3.0
			l.omni_range = 14.0
			add_child(l)
	Game.enemies.append(self)
	return self

func _make_sun() -> void:
	# the sky object itself comes down to fight
	var q := MeshInstance3D.new()
	var m := QuadMesh.new()
	m.size = Vector2(90, 90)
	q.mesh = m
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/sky_object.gdshader")
	var t: Texture2D = load("res://assets/textures/sky/sun_rage.png")
	mat.set_shader_parameter("tex", t)
	mat.set_shader_parameter("tex_alt", t)
	mat.set_shader_parameter("brightness", 1.3)
	q.material_override = mat
	q.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(q)
	var l := OmniLight3D.new()
	l.light_color = Color(1, .7, .3)
	l.light_energy = 6.0
	l.omni_range = 120.0
	add_child(l)
	position = home + Vector3(0, 46, 0)

func _exit_tree() -> void:
	Game.enemies.erase(self)
	if active and not dead and Game.main:
		Game.main.boss_left(self)

func take_damage(d: float, from: Vector3) -> void:
	if dead:
		return
	if sky_boss:
		d *= 3.5
	hp -= d
	if not active:
		active = true
		Game.main.boss_started(self)
	Effects.number(self, d, 3.0 * float(def.scale))
	if visual and visual.mat:
		visual.mat.set_shader_parameter("hit_flash", 1.0)
		get_tree().create_timer(.1).timeout.connect(func(): if is_instance_valid(visual): visual.mat.set_shader_parameter("hit_flash", 0.0))
	get_parent().add_child(Effects.burst(global_position + Vector3.UP * 2.0, Color(1, .6, .2), 14))
	if hp <= 0.0:
		dead = true
		if visual and visual.rig:
			visual.rig.play("death")
		Audio.sfx("bossdead")
		Game.on_boss_dead(id)
		Game.main.boss_finished(self)

func _physics_process(dt: float) -> void:
	var p: Node3D = Game.player
	if p == null:
		return
	if dead:
		dead_t += dt
		if visual and visual.mat:
			visual.mat.set_shader_parameter("dissolve", clampf((dead_t - 1.5) / 2.0, 0.0, 1.0))
		if visual and visual.rig:
			visual.rig.update(dt)
		if dead_t > 4.0:
			queue_free()
		return
	var to := p.global_position - global_position
	var flat := Vector3(to.x, 0, to.z)
	if not active:
		if flat.length() < 42.0:
			active = true
			Game.main.boss_started(self)
		else:
			_idle(dt)
			return
	if flat.length() > 130.0:
		active = false
		hp = min(max_hp, hp + max_hp * .25)
		Game.main.boss_left(self)
		return
	cd -= dt
	if action == "idle" and cd <= 0.0:
		_next_attack(p, flat)
	_run_action(dt, p, flat)
	_idle(dt)

func _idle(dt: float) -> void:
	if sky_boss:
		rotation.y = 0.0
		var cam := get_viewport().get_camera_3d()
		if cam:
			look_at(cam.global_position, Vector3.UP)
			rotate_object_local(Vector3.UP, PI)
		return
	if visual and visual.rig:
		visual.rig.update(dt)
	if visual and id == "gourd":
		_pumpkin_walk(dt)
	if id == "wyvern" or id == "starwyrm":
		_flap(dt)
	if not flying and action != "leap":
		position.y = Game.height_at(position.x, position.z)

func _pumpkin_walk(dt: float) -> void:
	var r := visual.rig
	var t := Time.get_ticks_msec() * .004
	r.skel.set_bone_pose_rotation(r.idx.legL, Quaternion(Vector3.RIGHT, sin(t) * .5))
	r.skel.set_bone_pose_rotation(r.idx.legR, Quaternion(Vector3.RIGHT, -sin(t) * .5))
	r.skel.set_bone_pose_rotation(r.idx.armL, Quaternion(Vector3.RIGHT, -sin(t) * .4))
	r.skel.set_bone_pose_rotation(r.idx.armR, Quaternion(Vector3.RIGHT, sin(t) * .4))
	r.skel.set_bone_pose_rotation(r.idx.root, Quaternion(Vector3.FORWARD, sin(t) * .05))

func _flap(dt: float) -> void:
	var r := visual.rig
	var t := Time.get_ticks_msec() * .004
	var f := sin(t * 1.4) * .5
	r.skel.set_bone_pose_rotation(r.idx.wingL, Quaternion(Vector3.FORWARD, -f))
	r.skel.set_bone_pose_rotation(r.idx.wingR, Quaternion(Vector3.FORWARD, f))
	r.skel.set_bone_pose_rotation(r.idx.wingL2, Quaternion(Vector3.FORWARD, -f * .7))
	r.skel.set_bone_pose_rotation(r.idx.wingR2, Quaternion(Vector3.FORWARD, f * .7))
	for i in 4:
		var b: int = r.idx["t%d" % (i + 1)]
		r.skel.set_bone_pose_rotation(b, Quaternion(Vector3.UP, sin(t + i) * .14))

func _next_attack(p: Node3D, flat: Vector3) -> void:
	var a: String = attacks[attack_i % attacks.size()]
	attack_i += 1
	if hp < max_hp * .4:
		cd = 1.2
	else:
		cd = 2.2
	action = a
	action_t = 0.0
	hit_done = false
	match a:
		"stomp", "slash", "ladle":
			if visual and visual.rig and visual.rig.idx.has("armR") and visual.rig.idx.has("spine"):
				visual.rig.play("attack3")
		"leap":
			leap_from = global_position
			leap_to = p.global_position
			if visual and visual.rig and visual.rig.idx.has("spine"):
				visual.rig.play("attack3")
			Effects.warn(get_parent(), leap_to, 5.0, .9)
		"roll":
			charge_dir = flat.normalized()
			Audio.sfx("alert")
		"dive":
			charge_dir = flat.normalized()
		"nova":
			Effects.warn(get_parent(), global_position, 12.0, 1.1)
		"meteor":
			for i in 6:
				var o := Vector3(randf_range(-14, 14), 0, randf_range(-14, 14))
				var at: Vector3 = p.global_position + o
				at.y = Game.height_at(at.x, at.z)
				Effects.warn(get_parent(), at, 3.2, 1.2)
				_meteor(at, float(i) * .12)
		"seeds", "breath", "stew", "thorns":
			pass

func _meteor(at: Vector3, delay: float) -> void:
	var me := self
	get_tree().create_timer(delay + .4).timeout.connect(func():
		if not is_instance_valid(me) or me.dead:
			return
		var pr := Projectile.new()
		var from := at + Vector3(10, 44, 6)
		pr.setup(from, (at - from).normalized() * 56.0, me.dmg, false, Color(1, .7, .25), .6)
		pr.radius = 2.0
		pr.splash = 3.5
		me.get_parent().add_child(pr)
		Audio.sfx("meteor"))

func _shoot(p: Node3D, c: Color, spread: float, n: int, v: float) -> void:
	var from := global_position + Vector3.UP * (2.6 * float(def.scale))
	if flying:
		from = global_position + (global_transform.basis.z * 6.0 * float(def.scale))
	if sky_boss:
		from = global_position
	var dir := ((p.global_position + Vector3.UP) - from).normalized()
	for i in n:
		var a := (float(i) - (n - 1) * .5) * spread
		var d := dir.rotated(Vector3.UP, a)
		var pr := Projectile.new()
		pr.setup(from, d * v, dmg * .7, false, c, .34)
		get_parent().add_child(pr)
	Audio.sfx("bolt")

func _run_action(dt: float, p: Node3D, flat: Vector3) -> void:
	action_t += dt
	var d := flat.length()
	match action:
		"idle":
			var sp: float = float(def.speed)
			if flying:
				orbit += dt * .55
				var c := p.global_position + Vector3(cos(orbit) * 26.0, 0, sin(orbit) * 26.0)
				c.y = max(Game.height_at(c.x, c.z), p.global_position.y) + 9.0
				global_position = global_position.lerp(c, 1.0 - exp(-dt * 1.4))
				rotation.y = lerp_angle(rotation.y, atan2(flat.x, flat.z), 1.0 - exp(-dt * 4.0))
			elif not sky_boss and d > 3.6 * float(def.scale):
				position += flat.normalized() * sp * dt
				if visual.rig:
					visual.rig.speed = sp
				rotation.y = lerp_angle(rotation.y, atan2(flat.x, flat.z), 1.0 - exp(-dt * 6.0))
			elif visual and visual.rig:
				visual.rig.speed = 0.0
		"stomp", "slash", "ladle":
			if action_t > .45 and not hit_done:
				hit_done = true
				Audio.sfx("slam")
				get_parent().add_child(Effects.burst(global_position + flat.normalized() * 2.0, Color(1, .8, .4), 22))
				if d < 5.2 * float(def.scale):
					p.hurt(dmg, global_position)
				Game.player.shake = .3
			if action_t > 1.0:
				action = "idle"
		"leap":
			var t := clampf(action_t / .9, 0.0, 1.0)
			var pos := leap_from.lerp(leap_to, t)
			pos.y += sin(t * PI) * 14.0
			global_position = pos
			if t >= 1.0 and not hit_done:
				hit_done = true
				Audio.sfx("slam")
				get_parent().add_child(Effects.burst(global_position, Color(1, .4, .2), 30))
				if p.global_position.distance_to(global_position) < 6.5:
					p.hurt(dmg * 1.3, global_position)
				Game.player.shake = .45
			if action_t > 1.5:
				action = "idle"
		"roll":
			position += charge_dir * dt * 18.0
			rotation.y = atan2(charge_dir.x, charge_dir.z)
			if d < 4.0 and not hit_done:
				hit_done = true
				p.hurt(dmg, global_position)
			if action_t > 1.5:
				action = "idle"
		"dive":
			var t := clampf(action_t / 1.4, 0.0, 1.0)
			var target := p.global_position + Vector3.UP * 1.5
			if t < .6:
				global_position = global_position.lerp(target, 1.0 - exp(-dt * 3.2))
				rotation.y = atan2(flat.x, flat.z)
			if global_position.distance_to(p.global_position) < 8.0 and not hit_done:
				hit_done = true
				p.hurt(dmg, global_position)
			if action_t > 1.8:
				action = "rest"
				action_t = 0.0
		"rest":
			# grounded after a dive: this is the window for swords
			var gy: float = Game.height_at(global_position.x, global_position.z) + 1.0
			global_position.y = lerpf(global_position.y, gy, 1.0 - exp(-dt * 5.0))
			if action_t > 3.2:
				action = "idle"
		"seeds":
			if action_t > .3 and not hit_done:
				hit_done = true
				_shoot(p, Color(1, .6, .15), .24, 5, 15.0)
			if action_t > .9:
				action = "idle"
		"stew":
			if int(action_t * 3.0) != int((action_t - dt) * 3.0):
				_shoot(p, Color(1, .5, .1), .3, 3, 13.0)
			if action_t > 1.6:
				action = "idle"
		"thorns":
			if int(action_t * 4.0) != int((action_t - dt) * 4.0):
				var at: Vector3 = p.global_position
				at.y = Game.height_at(at.x, at.z)
				Effects.warn(get_parent(), at, 2.6, .55)
				var me := self
				get_tree().create_timer(.55).timeout.connect(func():
					if is_instance_valid(me) and is_instance_valid(p) and p.global_position.distance_to(at) < 2.6:
						p.hurt(me.dmg * .7, at))
			if action_t > 1.8:
				action = "idle"
		"breath":
			if int(action_t * 7.0) != int((action_t - dt) * 7.0):
				_shoot(p, Color(.5, .8, 1) if id == "starwyrm" else Color(1, .5, .15), .16, 3, 26.0)
			if action_t > 1.6:
				action = "idle"
		"nova":
			if action_t > 1.1 and not hit_done:
				hit_done = true
				Audio.sfx("slam")
				get_parent().add_child(Effects.burst(global_position + Vector3.UP, Color(.7, .5, 1), 40))
				if p.global_position.distance_to(global_position) < 12.0:
					p.hurt(dmg * 1.1, global_position)
				var n := 14
				for i in n:
					var a := float(i) / n * TAU
					var pr := Projectile.new()
					pr.setup(global_position + Vector3.UP * 2.0, Vector3(cos(a), 0, sin(a)) * 14.0, dmg * .6, false, Color(.7, .5, 1), .3)
					get_parent().add_child(pr)
			if action_t > 1.7:
				action = "idle"
		"meteor":
			if action_t > 1.8:
				action = "idle"
