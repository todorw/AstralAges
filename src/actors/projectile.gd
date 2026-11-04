class_name Projectile
extends Node3D
## Moonbolts, enemy spells, meteors.

var vel := Vector3.ZERO
var dmg := 10.0
var friendly := true
var life := 3.2
var radius := 1.2
var gravity := 0.0
var splash := 0.0
var color := Color.WHITE

func setup(pos: Vector3, v: Vector3, damage: float, is_friendly: bool, c: Color, size := .24) -> void:
	position = pos
	vel = v
	dmg = damage
	friendly = is_friendly
	color = c
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_ON
	var m := MeshInstance3D.new()
	var s := SphereMesh.new()
	s.radius = size
	s.height = size * 2
	s.radial_segments = 10
	s.rings = 6
	m.mesh = s
	m.material_override = Mats.glow(c, 5.0)
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(m)
	var l := OmniLight3D.new()
	l.light_color = c
	l.light_energy = 1.6
	l.omni_range = 7.0
	add_child(l)

func _physics_process(dt: float) -> void:
	vel.y -= gravity * dt
	var from := global_position
	var to := from + vel * dt
	global_position = to
	life -= dt
	var hit := false
	if to.y < Game.height_at(to.x, to.z) or life <= 0.0:
		hit = true
	else:
		if friendly:
			for e in Game.enemies:
				if is_instance_valid(e):
					var d: float = (e.global_position + Vector3.UP - to).length()
					if d < radius + float(e.get("hit_radius")):
						e.take_damage(dmg, from)
						hit = true
						break
		else:
			var p: Node3D = Game.player
			if p and (p.global_position + Vector3.UP - to).length() < radius:
				p.hurt(dmg, from)
				hit = true
		if not hit:
			var space := get_world_3d().direct_space_state
			var q := PhysicsRayQueryParameters3D.create(from, to, 1)
			if not space.intersect_ray(q).is_empty():
				hit = true
	if hit:
		if splash > 0.0 and not friendly:
			var p: Node3D = Game.player
			if p and p.global_position.distance_to(to) < splash:
				p.hurt(dmg, to)
		get_parent().add_child(Effects.burst(to, color, 14))
		queue_free()
