class_name Player
extends CharacterBody3D
## The hero: third person controller with full platforming moves and sword and sorcery combat.

const WALK := 2.4
const RUN := 5.6
const SPRINT := 8.2
const HORSE_SPEED := 19.0
const ACCEL := 46.0
const AIR_ACCEL := 22.0
const GRAVITY := 25.0
const JUMP_V := 10.2
const DOUBLE_V := 9.6
const COYOTE := 0.13
const BUFFER := 0.13
const DASH_V := 22.0
const ROLL_V := 12.0
const WALL_JUMP_V := Vector2(8.5, 9.4)
const STEP_SPEED_SOUND := 2.4

var visual: ActorVisual
var cam_yaw := 0.0
var cam_pitch := -0.18
var cam_dist := 5.2
var camera: Camera3D
var cam_target_dist := 5.2
var body_yaw := 0.0
var coyote := 0.0
var buffer := 0.0
var jumps_used := 0
var dash_t := 0.0
var dash_used := false
var roll_t := 0.0
var attack_t := 0.0
var combo := 0
var combo_window := 0.0
var attack_hit := false
var blocking := false
var hurt_t := 0.0
var dead := false
var climb_t := 0.0
var climb_from := Vector3.ZERO
var climb_to := Vector3.ZERO
var gliding := false
var wall_t := 0.0
var wall_normal := Vector3.ZERO
var mounted := false
var horse: ActorVisual
var step_t := 0.0
var input_locked := false
var was_floor := true
var swim := false
var pad_v := 0.0
var trail_t := 0.0
var shake := 0.0
var fov_kick := 0.0
var sprinting := false
var launched := false
var attack_dur := 0.5
var attack_fire := 0.2
var attack_kind := 0
var pivot_s := Vector3.INF
var col_dist := 5.2

func _ready() -> void:
	collision_layer = 2
	collision_mask = 1
	floor_snap_length = 0.5
	floor_max_angle = deg_to_rad(52.0)
	safe_margin = 0.02
	var col := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.36
	cap.height = 1.8
	col.shape = cap
	col.position.y = 0.9
	add_child(col)
	visual = ActorVisual.new().setup("knight_hero", true)
	add_child(visual)
	visual.rig.carry_right = true
	camera = Camera3D.new()
	camera.far = 16000.0
	camera.near = 0.12
	camera.fov = 66.0
	camera.top_level = true
	camera.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	add_child(camera)
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_ON
	camera.current = true
	Game.player = self

func lock(v: bool) -> void:
	input_locked = v
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE if v else Input.MOUSE_MODE_CAPTURED

func _unhandled_input(e: InputEvent) -> void:
	if input_locked:
		return
	if e is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		cam_yaw -= e.relative.x * 0.0026 * Game.mouse_sens
		cam_pitch = clampf(cam_pitch - e.relative.y * 0.0022 * Game.mouse_sens * (-1.0 if Game.invert_y else 1.0), -1.3, 1.05)
	if e is InputEventMouseButton and e.pressed:
		if e.button_index == MOUSE_BUTTON_WHEEL_UP:
			cam_target_dist = max(2.4, cam_target_dist - 0.5)
		elif e.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			cam_target_dist = min(11.0, cam_target_dist + 0.5)

func _physics_process(dt: float) -> void:
	if dead:
		velocity.y -= GRAVITY * dt
		velocity.x = 0
		velocity.z = 0
		move_and_slide()
		return
	var inp := Vector2.ZERO
	if not input_locked:
		inp = Input.get_vector("left", "right", "forward", "back")
	var cb := Basis(Vector3.UP, cam_yaw)
	var wish := cb * Vector3(inp.x, 0, inp.y)
	var on_floor := is_on_floor()
	hurt_t = max(0.0, hurt_t - dt)
	combo_window = max(0.0, combo_window - dt)

	if climb_t > 0.0:
		_climbing(dt)
		return

	# timers for forgiving jumps
	if on_floor:
		coyote = COYOTE
		jumps_used = 0
		dash_used = false
		gliding = false
		if not was_floor:
			_land()
	else:
		coyote = max(0.0, coyote - dt)
	was_floor = on_floor
	buffer = max(0.0, buffer - dt)
	if not input_locked and Input.is_action_just_pressed("jump"):
		buffer = BUFFER

	# swimming: rivers are shallow, lakes and the sea float you
	var water := Game.water_level_at(global_position.x, global_position.z)
	swim = global_position.y < water - 1.25
	var speed := RUN
	sprinting = false
	if not input_locked and Input.is_action_pressed("sprint") and inp.length() > 0.1 and Game.stamina > 1.0 and on_floor:
		speed = SPRINT
		sprinting = true
		Game.stamina -= 18.0 * dt
	if mounted:
		speed = HORSE_SPEED
	if swim:
		speed = 4.2
	if blocking:
		speed = WALK * .5
	if not sprinting:
		Game.stamina = min(Game.max_stamina(), Game.stamina + 24.0 * dt)

	# roll and dash override steering
	if roll_t > 0.0:
		roll_t -= dt
	elif dash_t > 0.0:
		dash_t -= dt
		velocity.y = 0.0
	else:
		var hv := Vector3(velocity.x, 0, velocity.z)
		if attack_t > 0.0 and on_floor:
			# carry the lunge into the blow, then plant the feet
			hv -= hv * (1.0 - exp(-dt * 9.0))
		else:
			# eased rather than linear: the knight leans into a start and settles into a stop
			hv = hv.lerp(wish * speed, 1.0 - exp(-dt * (13.0 if on_floor else 6.0)))
		velocity.x = hv.x
		velocity.z = hv.z

	# gravity, wall slide, glide
	var on_wall := is_on_wall_only() and not swim
	if on_wall:
		wall_normal = get_wall_normal()
		wall_t = 0.16
	else:
		wall_t = max(0.0, wall_t - dt)
	if swim:
		velocity.y = lerpf(velocity.y, (water - 1.1 - global_position.y) * 4.0, 1.0 - exp(-dt * 6.0))
		jumps_used = 0
	elif not on_floor and dash_t <= 0.0:
		var g := GRAVITY
		if launched and velocity.y <= 0.0:
			launched = false
		if velocity.y > 0.0 and not launched and not Input.is_action_pressed("jump"):
			g *= 1.9        # short hop when the button is released early
		if on_wall and velocity.y < 0.0:
			velocity.y = max(velocity.y - g * dt * .25, -3.6)
		else:
			velocity.y = max(velocity.y - g * dt, -46.0)
		gliding = Game.abilities.glide and velocity.y < 0.0 and Input.is_action_pressed("jump") and not on_wall
		if gliding:
			velocity.y = max(velocity.y, -3.2)
			velocity.x *= 1.0 + dt * .4
			velocity.z *= 1.0 + dt * .4
	if not on_floor and not swim and inp.length() > 0.2 and velocity.y < 3.0 and attack_t <= 0.0:
		_try_ledge()

	# jumping
	if buffer > 0.0 and attack_t <= 0.15 and not blocking:
		_try_jump(on_wall)

	# actions
	if not input_locked:
		if Input.is_action_just_pressed("attack"):
			_attack()
		if Input.is_action_just_pressed("bolt"):
			_bolt()
		if Input.is_action_just_pressed("roll"):
			_roll(wish, cb)
		if Input.is_action_just_pressed("sprint") and not on_floor and Game.abilities.air_dash and not dash_used:
			_dash(wish, cb)
		if Input.is_action_just_pressed("potion"):
			_potion()
		if Input.is_action_just_pressed("whistle"):
			_toggle_horse()
		blocking = Input.is_action_pressed("block") and on_floor and attack_t <= 0.0
	_attack_tick(dt)
	move_and_slide()

	# keep the heightfield floor honest on very steep ground and after teleports
	var gy := Game.height_at(global_position.x, global_position.z)
	if global_position.y < gy - 1.5:
		global_position.y = gy + .05
		velocity.y = max(velocity.y, 0.0)

	# facing
	var hv2 := Vector2(velocity.x, velocity.z)
	var moving := hv2.length() > 0.6
	if blocking:
		body_yaw = lerp_angle(body_yaw, cam_yaw + PI, 1.0 - exp(-dt * 16.0))
	elif moving:
		body_yaw = lerp_angle(body_yaw, atan2(hv2.x, hv2.y), 1.0 - exp(-dt * 12.0))
	visual.rig.turn = wrapf(body_yaw - visual.rotation.y, -PI, PI) / maxf(dt, .001)
	visual.rotation.y = body_yaw
	_animate(dt, hv2.length(), on_floor)
	if on_floor and hv2.length() > 1.0:
		step_t -= dt * hv2.length() / 3.1
		if step_t <= 0.0:
			step_t = 1.0
			Audio.footstep(Game.region_at(global_position.x, global_position.z))

func _animate(dt: float, spd: float, on_floor: bool) -> void:
	var r := visual.rig
	r.speed = spd if on_floor or swim else 0.0
	r.air = 0 if on_floor or swim else (1 if velocity.y > 0.0 else 2)
	if gliding:
		r.air = 2
	if blocking and r.clip != "block":
		r.play("block")
	elif not blocking and r.clip == "block":
		r.clip = ""
	r.update(dt)
	if mounted and horse:
		horse.rig_quad_gallop(dt, spd)
		horse.rotation.y = body_yaw

func _land() -> void:
	if was_fall_fast():
		Audio.sfx("land")
		shake = max(shake, 0.06)

func was_fall_fast() -> bool:
	return velocity.y < -12.0

func _try_jump(on_wall: bool) -> void:
	var on := coyote > 0.0 or swim
	if on:
		velocity.y = JUMP_V
		coyote = 0.0
		buffer = 0.0
		jumps_used = 1
		Audio.sfx("jump")
		return
	if (on_wall or wall_t > 0.0) and wall_normal != Vector3.ZERO:
		velocity = wall_normal * WALL_JUMP_V.x + Vector3.UP * WALL_JUMP_V.y
		body_yaw = atan2(wall_normal.x, wall_normal.z)
		buffer = 0.0
		jumps_used = 1
		dash_used = false
		wall_t = 0.0
		Audio.sfx("jump")
		return
	var max_j := 1
	if Game.abilities.double_jump:
		max_j = 2
	if Game.abilities.moon_step:
		max_j = 3
	if jumps_used < max_j and jumps_used >= 1 or (jumps_used == 0 and max_j >= 2):
		velocity.y = DOUBLE_V
		jumps_used = max(jumps_used, 1) + 1
		buffer = 0.0
		var ring := Effects.burst(global_position + Vector3.UP * .1, Color(.5, .7, 1), 12)
		get_parent().add_child(ring)
		Audio.sfx("jump2")

func _dash(wish: Vector3, cb: Basis) -> void:
	var d := wish.normalized() if wish.length() > 0.1 else cb * Vector3.FORWARD
	velocity = d * DASH_V
	dash_t = 0.2
	dash_used = true
	fov_kick = 10.0
	Audio.sfx("dash")
	get_parent().add_child(Effects.burst(global_position + Vector3.UP, Color(.5, .75, 1), 14))

func _roll(wish: Vector3, cb: Basis) -> void:
	if roll_t > 0.0 or not is_on_floor() or Game.stamina < 16.0:
		return
	Game.stamina -= 16.0
	var d := wish.normalized() if wish.length() > 0.1 else Basis(Vector3.UP, body_yaw) * Vector3.BACK
	velocity = d * ROLL_V
	roll_t = 0.5
	attack_t = 0.0
	body_yaw = atan2(d.x, d.z)
	visual.rig.play("roll")
	Audio.sfx("roll")

func _attack() -> void:
	if attack_t > 0.12 or roll_t > 0.0 or swim:
		return
	var n := combo if combo_window > 0.0 else 0
	var clip: String = ["attack1", "attack2", "attack3"][n]
	visual.rig.play(clip)
	attack_dur = [0.5, 0.5, 0.68][n]
	attack_fire = [0.2, 0.19, 0.31][n]
	attack_t = attack_dur
	attack_hit = false
	attack_kind = n
	combo = (n + 1) % 3
	combo_window = 0.9
	# swing toward where the camera looks, or at the nearest foe in front, and step into it
	body_yaw = cam_yaw + PI
	var look := Basis(Vector3.UP, body_yaw) * Vector3.BACK
	var best := 5.5
	for e in Game.enemies:
		if not is_instance_valid(e) or e.get("dead") == true:
			continue
		var to: Vector3 = e.global_position - global_position
		to.y = 0.0
		var d: float = to.length() - float(e.get("hit_radius"))
		if d < best and d > -10.0 and look.dot(to.normalized()) > 0.25:
			best = d
			body_yaw = atan2(to.x, to.z)
	var fwd := Basis(Vector3.UP, body_yaw) * Vector3.BACK
	if is_on_floor():
		velocity.x = fwd.x * (4.4 if n == 2 else 3.2)
		velocity.z = fwd.z * (4.4 if n == 2 else 3.2)
	Audio.sfx("swing", 0.85 if n == 2 else 1.0)

func _attack_tick(dt: float) -> void:
	if attack_t <= 0.0:
		return
	attack_t -= dt
	var is_big := attack_kind == 2
	if not attack_hit and attack_dur - attack_t >= attack_fire:
		attack_hit = true
		var fwd := Basis(Vector3.UP, body_yaw) * Vector3.BACK
		get_parent().add_child(Effects.slash(global_position + Vector3.UP * (0.9 if is_big else 1.15) + fwd * .55, body_yaw, attack_kind))
		var dmg: float = Game.attack_power() * (1.8 if is_big else 1.0)
		var hit := false
		for e in Game.enemies:
			if not is_instance_valid(e):
				continue
			var to: Vector3 = e.global_position - global_position
			var reach: float = 3.2 + float(e.get("hit_radius"))
			if abs(to.y) > 4.0 + float(e.get("hit_radius")):
				continue
			to.y = 0
			if to.length() < reach and fwd.dot(to.normalized()) > 0.15:
				e.take_damage(dmg * randf_range(.92, 1.1), global_position, 5.5 if is_big else 2.8)
				hit = true
		if hit:
			Audio.sfx("hit")
			shake = max(shake, 0.16 if is_big else 0.08)
			Game.hitstop(0.07 if is_big else 0.045)

func _bolt() -> void:
	if Game.mana < 12.0 or roll_t > 0.0:
		return
	Game.mana -= 12.0
	Game.stats_changed.emit()
	visual.rig.play("cast_bolt")
	body_yaw = cam_yaw + PI
	var fwd := -camera.global_transform.basis.z
	var aim := global_position + Vector3.UP * 1.3
	var target := aim + fwd * 60.0
	var nearest := 9999.0
	for e in Game.enemies:
		if is_instance_valid(e):
			var to: Vector3 = e.global_position + Vector3.UP - aim
			if (to.length() < 42.0 or e.get("sky_boss") == true) and fwd.dot(to.normalized()) > .86 and to.length() < nearest:
				nearest = to.length()
				target = e.global_position + Vector3.UP
	var p := Projectile.new()
	p.setup(aim + fwd * .8, (target - aim).normalized() * 34.0, Game.magic_power(), true, Color(.5, .75, 1))
	get_parent().add_child(p)
	Audio.sfx("bolt")

func _potion() -> void:
	if int(Game.inventory.get("potion", 0)) <= 0 or Game.hp >= Game.max_hp():
		return
	Game.inventory.potion -= 1
	Game.hp = min(Game.max_hp(), Game.hp + 60.0)
	Game.stats_changed.emit()
	Audio.sfx("potion")
	get_parent().add_child(Effects.burst(global_position + Vector3.UP, Color(.4, 1, .5), 16))

func _toggle_horse() -> void:
	if not Game.abilities.horse:
		Game.toast.emit("You have no horse to whistle for. Yet.", Color(.8, .8, .8))
		return
	mounted = not mounted
	Audio.sfx("whistle")
	if mounted:
		horse = ActorVisual.new().setup("horse")
		add_child(horse)
		visual.position.y = .62
		visual.rig.set_pose("rider_idle")
	else:
		if horse:
			horse.queue_free()
		horse = null
		visual.position.y = 0.0
		visual.rig.set_pose("idle")

## Grab a ledge when falling into a wall below its top edge.
func _try_ledge() -> void:
	var space := get_world_3d().direct_space_state
	var fwd := Basis(Vector3.UP, body_yaw) * Vector3.BACK
	var chest := global_position + Vector3.UP * 1.3
	var q := PhysicsRayQueryParameters3D.create(chest, chest + fwd * 0.9, 1)
	var hit := space.intersect_ray(q)
	if hit.is_empty():
		return
	var above: Vector3 = hit.position + fwd * .35 + Vector3.UP * 1.5
	var q2 := PhysicsRayQueryParameters3D.create(above, above + Vector3.DOWN * 1.5, 1)
	var top := space.intersect_ray(q2)
	if top.is_empty() or top.normal.y < .7:
		return
	var head := global_position + Vector3.UP * 2.0
	var q3 := PhysicsRayQueryParameters3D.create(head, head + fwd * 1.0, 1)
	if not space.intersect_ray(q3).is_empty():
		return
	climb_from = global_position
	climb_to = top.position + Vector3.UP * .05
	climb_t = 0.32
	velocity = Vector3.ZERO
	visual.rig.air = 1
	Audio.sfx("mantle")

func _climbing(dt: float) -> void:
	climb_t -= dt
	var k := 1.0 - clampf(climb_t / 0.32, 0.0, 1.0)
	var p := climb_from.lerp(climb_to, k)
	p.y = lerpf(climb_from.y, climb_to.y, sqrt(k))
	global_position = p
	visual.rig.update(dt)
	if climb_t <= 0.0:
		velocity = Vector3.ZERO
		jumps_used = 0
		dash_used = false

func hurt(dmg: float, from: Vector3) -> void:
	if dead or hurt_t > 0.0 or roll_t > 0.0 or dash_t > 0.0:
		return
	var d: float = maxf(1.0, dmg - Game.defense())
	if blocking:
		var to := (from - global_position).normalized()
		if (Basis(Vector3.UP, body_yaw) * Vector3.BACK).dot(to) > 0.0:
			d *= 0.2
			Game.stamina = max(0.0, Game.stamina - 12.0)
			Audio.sfx("block")
	hurt_t = 0.45
	Game.hp -= d
	Game.stats_changed.emit()
	shake = max(shake, 0.22)
	Audio.sfx("hurt")
	var back := (global_position - from)
	back.y = 0
	velocity += back.normalized() * 6.0 + Vector3.UP * 3.0
	if visual.rig.clip == "":
		visual.rig.play("hit")
	visual.flash(1.0)
	get_tree().create_timer(.12).timeout.connect(func(): if is_instance_valid(visual): visual.flash(0.0))
	if Game.hp <= 0.0:
		_die()

func _die() -> void:
	dead = true
	visual.rig.play("death")
	Audio.sfx("death")
	Game.main.on_player_dead()

func revive(at: Vector3) -> void:
	dead = false
	global_position = at
	reset_physics_interpolation()
	pivot_s = Vector3.INF
	velocity = Vector3.ZERO
	Game.hp = Game.max_hp()
	Game.mana = Game.max_mana()
	visual.rig.clip = ""
	Game.stats_changed.emit()

func launch(v: float) -> void:
	launched = true
	velocity.y = v
	jumps_used = 1
	dash_used = false
	Audio.sfx("pad")

func _process(dt: float) -> void:
	_update_camera(dt)
	var regen: float = 1.6 + Game.skills.arc * .3
	var boss = Game.main.active_boss
	if boss and is_instance_valid(boss) and boss.sky_boss:
		regen += 14.0     # the Sigils burn in you while the Rage Sun is in the sky
	Game.mana = min(Game.max_mana(), Game.mana + regen * dt)
	if gliding:
		trail_t -= dt
		if trail_t < 0.0:
			trail_t = .08
			get_parent().add_child(Effects.burst(global_position + Vector3.UP * .8, Color(.6, .8, 1), 3))

func _update_camera(dt: float) -> void:
	# follow the interpolated body so the view glides between physics steps
	var body := get_global_transform_interpolated().origin + Vector3.UP * 1.55
	if pivot_s == Vector3.INF or pivot_s.distance_to(body) > 12.0:
		pivot_s = body
	var kh := 1.0 - exp(-dt * 14.0)
	var kv := 1.0 - exp(-dt * (6.0 if is_on_floor() else 10.0))
	pivot_s = Vector3(lerpf(pivot_s.x, body.x, kh), lerpf(pivot_s.y, body.y, kv), lerpf(pivot_s.z, body.z, kh))
	var basis := Basis(Vector3.UP, cam_yaw) * Basis(Vector3.RIGHT, cam_pitch)
	var dir := basis * Vector3.BACK
	var right := basis * Vector3.RIGHT
	# a little over the right shoulder, so the knight never blocks what you are walking into
	var pivot := pivot_s + right * .38 * clampf(cam_dist / 5.0, .4, 1.0)
	cam_dist = lerpf(cam_dist, cam_target_dist, 1.0 - exp(-dt * 8.0))
	var space := get_world_3d().direct_space_state
	var q := PhysicsRayQueryParameters3D.create(pivot, pivot + dir * (cam_dist + .3), 1)
	q.exclude = [get_rid()]
	var hit := space.intersect_ray(q)
	var allowed := cam_dist
	if not hit.is_empty():
		allowed = max(.6, pivot.distance_to(hit.position) - .3)
	# pull in at once when something blocks, ease back out when it clears
	col_dist = allowed if allowed < col_dist else lerpf(col_dist, allowed, 1.0 - exp(-dt * 3.5))
	var pos := pivot + dir * col_dist
	var gy := Game.height_at(pos.x, pos.z) + .35
	pos.y = max(pos.y, gy)
	shake = max(0.0, shake - dt * .9)
	if shake > 0.0:
		pos += Vector3(randf_range(-1, 1), randf_range(-1, 1), randf_range(-1, 1)) * shake * .4
	camera.global_position = pos
	camera.look_at(pivot + Vector3.UP * .1 + dir * -.01, Vector3.UP)
	fov_kick = max(0.0, fov_kick - dt * 26.0)
	var spd := Vector2(velocity.x, velocity.z).length()
	camera.fov = lerpf(camera.fov, Game.fov + clampf(spd - 9.0, 0.0, 12.0) * .7 + fov_kick, 1.0 - exp(-dt * 6.0))
