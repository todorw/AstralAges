class_name Enemy
extends Node3D
## Region monsters. They follow the terrain directly rather than using physics, which keeps
## a dozen of them cheap on integrated graphics.

var def: Dictionary
var hp := 10.0
var max_hp := 10.0
var dmg := 5.0
var speed := 3.0
var hit_radius := 0.5
var tier := 1
var visual: ActorVisual
var state := "idle"
var attack_cd := 0.0
var stagger := 0.0
var home := Vector3.ZERO
var wander := Vector3.ZERO
var wander_t := 0.0
var dead := false
var dead_t := 0.0
var flying := false
var ai := "melee"
var bob := 0.0
var label: Label3D
var label_t := 0.0
var moved := 0.0
var kv := Vector3.ZERO

func setup(kind: String, pos: Vector3, t: int) -> Enemy:
	def = Game.content.enemies[kind]
	tier = t
	var k := 1.0 + (t - 1) * .42
	max_hp = float(def.hp) * k
	hp = max_hp
	dmg = float(def.dmg) * (1.0 + (t - 1) * .3)
	speed = float(def.speed)
	ai = def.ai
	flying = def.get("flying", false)
	hit_radius = .6 * float(def.scale)
	position = pos
	home = pos
	visual = ActorVisual.new().setup(def.model, true)
	visual.scale = Vector3.ONE * float(def.scale)
	add_child(visual)
	wander_t = randf() * 3.0
	Game.enemies.append(self)
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_ON
	return self

func _exit_tree() -> void:
	Game.enemies.erase(self)

func take_damage(d: float, from: Vector3, knock := 2.8) -> void:
	if dead:
		return
	hp -= d
	stagger = .28
	state = "chase"
	Effects.number(self, d)
	visual.flash(1.0)
	var back := (global_position - from)
	back.y = 0
	kv += back.normalized() * knock / max(1.0, float(def.scale))
	if visual.rig and visual.rig.clip == "":
		visual.rig.play("hit")
	get_parent().add_child(Effects.burst(global_position + Vector3.UP, Color(1, .4, .2), 8))
	if hp <= 0.0:
		_die()

func _die() -> void:
	dead = true
	state = "dead"
	if visual.rig:
		visual.rig.play("death")
	Game.add_xp(int(float(def.xp) * (1.0 + (tier - 1) * .45)))
	Game.add_gold(randi_range(2, 6) * tier)
	if randf() < .16:
		Game.add_item("potion")
		Game.toast.emit("Found a Moonwater Flask", Color(.6, 1, .7))
	Audio.sfx("kill")
	Game.main.on_enemy_dead(self)

func _physics_process(dt: float) -> void:
	if dead:
		dead_t += dt
		visual.fade_out(clampf((dead_t - 1.2) / 1.2, 0.0, 1.0))
		if visual.rig:
			visual.rig.update(dt)
		if dead_t > 2.5:
			queue_free()
		return
	var p: Node3D = Game.player
	if p == null:
		return
	var to := p.global_position - global_position
	var flat := Vector3(to.x, 0, to.z)
	var dist := flat.length()
	attack_cd = max(0.0, attack_cd - dt)
	if stagger > 0.0:
		stagger -= dt
		if stagger <= 0.0:
			visual.flash(0.0)
		_finish(dt, Vector3.ZERO)
		return
	if state == "idle" and dist < 24.0:
		state = "chase"
		Audio.sfx("alert")
	if state == "chase" and dist > 60.0:
		state = "idle"
	var move := Vector3.ZERO
	if state == "idle":
		wander_t -= dt
		if wander_t <= 0.0:
			wander_t = randf_range(2.0, 5.0)
			var a := randf() * TAU
			wander = home + Vector3(cos(a), 0, sin(a)) * randf_range(2, 14)
		var w := wander - global_position
		w.y = 0
		if w.length() > .6:
			move = w.normalized() * speed * .4
	else:
		match ai:
			"melee":
				if dist > 2.0:
					move = flat.normalized() * speed
				elif attack_cd <= 0.0:
					_melee(p)
			"charge":
				if dist > 2.6:
					move = flat.normalized() * speed * (1.5 if dist < 12.0 else 1.0)
				elif attack_cd <= 0.0:
					_melee(p)
			"caster":
				if dist < 9.0:
					move = -flat.normalized() * speed
				elif dist > 18.0:
					move = flat.normalized() * speed
				if attack_cd <= 0.0 and dist < 24.0:
					_cast(p)
			"floater":
				move = (flat.normalized() * speed).rotated(Vector3.UP, sin(Time.get_ticks_msec() * .001) * .7)
				if dist < 2.4 and attack_cd <= 0.0:
					_melee(p)
	_finish(dt, move)
	if flat.length() > 0.1 and state == "chase":
		rotation.y = lerp_angle(rotation.y, atan2(flat.x, flat.z), 1.0 - exp(-dt * 8.0))
	elif move.length() > .1:
		rotation.y = lerp_angle(rotation.y, atan2(move.x, move.z), 1.0 - exp(-dt * 4.0))

func _finish(dt: float, move: Vector3) -> void:
	position += (move + kv) * dt
	kv *= exp(-dt * 7.0)
	var gy := Game.height_at(position.x, position.z)
	bob += dt
	if flying:
		position.y = lerpf(position.y, gy + 2.4 + sin(bob * 2.0) * .4, 1.0 - exp(-dt * 4.0))
	elif ai == "floater":
		position.y = gy + .3 + sin(bob * 1.6) * .15
	else:
		position.y = gy
	var d := global_position.distance_squared_to(Game.player.global_position)
	if visual.rig and d < 8100.0:
		visual.rig.speed = move.length()
		visual.rig.update(dt)

func _melee(p: Node3D) -> void:
	attack_cd = 1.5
	if visual.rig:
		visual.rig.play("attack1")
	Audio.sfx("swing")
	var me := self
	get_tree().create_timer(.22).timeout.connect(func():
		if is_instance_valid(me) and not me.dead and is_instance_valid(p):
			if p.global_position.distance_to(me.global_position) < 3.4 * max(1.0, float(me.def.scale)):
				p.hurt(me.dmg, me.global_position))

func _cast(p: Node3D) -> void:
	attack_cd = 2.6
	if visual.rig:
		visual.rig.play("cast_bolt")
	var from := global_position + Vector3.UP * 1.5
	var v := ((p.global_position + Vector3.UP) - from).normalized() * 16.0
	var pr := Projectile.new()
	pr.setup(from, v, dmg, false, Color(.8, .3, 1))
	get_parent().add_child(pr)
	Audio.sfx("bolt")
