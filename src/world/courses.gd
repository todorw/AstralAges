class_name CourseSystem
extends Node3D
## Platforming ascents: floating stairways that spiral into the sky with a prize at the top.
## Plain hops, launch pads, moving platforms and phasing blocks are mixed along the climb.

const STYLE := {
	"marble": ["b_marble", Color(1, .96, .88)], "brick": ["b_brick", Color(1, .8, .7)], "stone": ["b_blocks", Color(.9, .85, .75)],
	"ice": ["t_snow_m", Color(.8, .9, 1)], "wood": ["w_planks", Color(.8, .6, .4)], "iron": ["iron_black", Color.WHITE],
	"gear": ["m_plate", Color(.6, .55, .5)], "gold": ["gold", Color.WHITE], "red": ["b_redstone", Color(1, .6, .4)],
	"cloud": ["b_marble", Color(1, 1, 1)], "star": ["b_cobble", Color(.4, .4, 1)], "crystal": ["crystal", Color.WHITE],
}
const STEP := 6.2
const RISE := 1.5

var courses: Array[Dictionary] = []
var pads: Array[Dictionary] = []
var movers: Array[Dictionary] = []
var phasers: Array[Dictionary] = []
var prizes: Array[Dictionary] = []
var t := 0.0
var box := BoxMesh.new()

func _ready() -> void:
	for c in Game.content.courses:
		var l := Game.landmark(c.landmark)
		if l.is_empty():
			continue
		var base := Vector3(float(l.x) + float(c.ox), 0, float(l.z) + float(c.oz))
		base.y = Game.height_at(base.x, base.z)
		courses.append({"c": c, "base": base, "root": null})

func _process(dt: float) -> void:
	t += dt
	var p: Node3D = Game.player
	if p == null:
		return
	for c in courses:
		var d := Vector2(c.base.x - p.global_position.x, c.base.z - p.global_position.z).length()
		if d < 150.0 and c.root == null:
			_build(c)
		elif d > 200.0 and c.root != null:
			_clear(c)
	for m in movers:
		if is_instance_valid(m.node):
			m.node.position = m.base + m.axis * sin(t * m.speed + m.phase) * m.amp
	for f in phasers:
		if is_instance_valid(f.node):
			var on: bool = fmod(t + f.phase, 5.0) < 3.4
			f.col.disabled = not on
			f.mesh.transparency = 0.0 if on else 0.8
	for pd in pads:
		if is_instance_valid(pd.area) and pd.area.global_position.distance_to(p.global_position) < 1.3:
			if p.velocity.y <= 1.0:
				p.launch(pd.v)
	for z in prizes:
		if not is_instance_valid(z.node):
			continue
		z.node.rotation.y += dt
		if z.node.global_position.distance_to(p.global_position + Vector3.UP) < 2.0:
			_take(z)
			break

func _clear(c: Dictionary) -> void:
	c.root.queue_free()
	c.root = null
	movers = movers.filter(func(m): return is_instance_valid(m.node) and not c.root == m.node)
	pads = pads.filter(func(m): return is_instance_valid(m.area))
	phasers = phasers.filter(func(m): return is_instance_valid(m.node))
	prizes = prizes.filter(func(m): return is_instance_valid(m.node))

func _platform(root: Node3D, pos: Vector3, size: Vector3, st: Array, moving: bool) -> PhysicsBody3D:
	var body: PhysicsBody3D
	if moving:
		var ab := AnimatableBody3D.new()
		ab.sync_to_physics = false
		body = ab
	else:
		body = StaticBody3D.new()
	body.position = pos
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = size
	cs.shape = sh
	body.add_child(cs)
	var mi := MeshInstance3D.new()
	mi.mesh = box
	mi.scale = size
	mi.material_override = Mats.get_mat(st[0])
	body.add_child(mi)
	root.add_child(body)
	return body

func _build(c: Dictionary) -> void:
	var def: Dictionary = c.c
	var root := Node3D.new()
	add_child(root)
	c.root = root
	var st: Array = STYLE.get(def.style, STYLE.stone)
	var rng := RandomNumberGenerator.new()
	rng.seed = hash(def.id)
	var n := int(def.n)
	var height := float(def.height)
	# rise that plain hops and launch pads must make up between them
	var pad_every := 3
	var pad_rise: float = max(RISE, height / n * pad_every - RISE * (pad_every - 1))
	var pos: Vector3 = c.base + Vector3(0, 1.4, 0)
	var ang := rng.randf() * TAU
	var radius := float(def.radius)
	var centre: Vector3 = c.base
	_platform(root, pos - Vector3(0, .8, 0), Vector3(5, 1.2, 5), st, false)
	for i in n:
		var is_pad := (i + 1) % pad_every == 0
		var rise := pad_rise if is_pad else RISE
		ang += STEP / radius
		var next := centre + Vector3(cos(ang), 0, sin(ang)) * radius
		next.y = pos.y + rise
		var size := Vector3(3.6, .5, 3.6)
		var kind := i % 7
		if is_pad:
			# launch pad on the previous platform lifts you to the next one
			var a := Node3D.new()
			a.position = pos + Vector3(0, .32, 0)
			root.add_child(a)
			var v := sqrt(2.0 * 25.0 * (rise + 1.1))
			pads.append({"area": a, "v": v})
			var pm := MeshInstance3D.new()
			var cyl := CylinderMesh.new()
			cyl.top_radius = 1.0
			cyl.bottom_radius = 1.0
			cyl.height = .12
			pm.mesh = cyl
			pm.material_override = Mats.glow(Color(.4, 1, .6), 2.6)
			a.add_child(pm)
		if kind == 4 and not is_pad:
			var b := _platform(root, next, size, st, true)
			var axis := Vector3(-sin(ang), 0, cos(ang))
			movers.append({"node": b, "base": next, "axis": axis, "amp": 2.2, "speed": 1.1, "phase": float(i)})
		elif kind == 6 and not is_pad:
			var b := _platform(root, next, size, st, false)
			var mesh: MeshInstance3D = b.get_child(1)
			phasers.append({"node": b, "col": b.get_child(0), "mesh": mesh, "phase": float(i)})
		else:
			_platform(root, next, size, st, false)
		pos = next
	# summit
	_platform(root, pos + Vector3(0, 1.5, 0), Vector3(6, .6, 6), st, false)
	var top := pos + Vector3(0, 3.0, 0)
	_prize(root, def, top)

func _prize(root: Node3D, def: Dictionary, at: Vector3) -> void:
	var id: String = def.id
	var kind: String = def.prize
	var taken: bool = Game.relics.has(id) or Game.chests.has(id) or (kind == "moon_step" and Game.abilities.moon_step)
	if taken:
		return
	var mi := MeshInstance3D.new()
	mi.position = at
	if kind == "relic" or kind == "moon_step":
		var s := SphereMesh.new()
		s.radius = .5
		s.height = 1.0
		mi.mesh = s
		mi.material_override = Mats.glow(Color(1, .8, .3), 5.0)
	else:
		var b := BoxMesh.new()
		b.size = Vector3(1.3, .8, .9)
		mi.mesh = b
		mi.material_override = Mats.get_mat("gold")
	var l := OmniLight3D.new()
	l.light_color = Color(1, .8, .4)
	l.light_energy = 2.0
	l.omni_range = 12.0
	mi.add_child(l)
	root.add_child(mi)
	prizes.append({"node": mi, "def": def})

func _take(z: Dictionary) -> void:
	var def: Dictionary = z.def
	var at: Vector3 = z.node.global_position
	z.node.queue_free()
	add_child(Effects.burst(at, Color(1, .8, .3), 40))
	match def.prize:
		"relic":
			var q: Dictionary = Game.content.quests[def.id]
			Game.toast.emit("Recovered: " + String(q.relic), Color(1, .85, .3))
			Game.on_relic(def.id)
		"moon_step":
			Game.unlock("moon_step")
		_:
			Game.chests[def.id] = true
			var g := randi_range(120, 300)
			Game.add_gold(g)
			Game.add_xp(150)
			Game.add_item("potion", 2)
			Game.toast.emit("Treasure! +%d gold, 2 flasks" % g, Color(1, .85, .3))
	Audio.sfx("quest")
	Game.save_game()
