class_name Populate
extends Node3D
## Streams everything alive around the player: NPCs, Vision shards, waystones, monster camps, bosses.

const NPC_RANGE := 110.0
const SHARD_RANGE := 160.0
const CAMP_RANGE := 115.0
const MAX_ENEMIES := 10

var groups: Array[Dictionary] = []     # landmark actors
var shards: Array[Dictionary] = []
var stones: Array[Dictionary] = []
var camps: Array[Dictionary] = []
var bosses: Array[Dictionary] = []
var tick := 0
var shard_mesh: Mesh
var shard_mat: Material
var stone_mesh: Mesh
var talkers: Array[Npc] = []
var rng := RandomNumberGenerator.new()

func _ready() -> void:
	rng.seed = 90210
	var pr := PrismMesh.new()
	pr.size = Vector3(.5, .9, .5)
	shard_mesh = pr
	shard_mat = Mats.glow(Color(.6, .85, 1), 4.0)
	for l in Game.world.landmarks:
		var base := Vector3(l.x, l.y, l.z)
		var rot := deg_to_rad(float(l.rot))
		var sc := float(l.scale)
		if not l.actors.is_empty():
			groups.append({"l": l, "pos": base, "rot": rot, "sc": sc, "nodes": []})
		var vis: Array = l.vis
		for i in vis.size():
			if _boss_vision(vis[i]):
				continue
			# each Vision floats around its landmark, spread so duplicates never overlap
			var a: float = float(i) / maxi(1, vis.size()) * TAU + 0.7
			var rr: float = float(l.pad) * .55 + 6.0
			if float(l.pad) == 0.0:
				rr = 26.0
			var p := base + Vector3(cos(a), 0, sin(a)) * rr
			p.y = maxf(Game.height_at(p.x, p.z), Game.water_level_at(p.x, p.z)) + 1.5
			shards.append({"id": vis[i], "pos": p, "node": null})
		if l.travel:
			var off := Vector3(float(l.pad) * .4 + 4.0, 0, float(l.pad) * .4 + 4.0)
			var sp := base + off
			sp.y = Game.height_at(sp.x, sp.z)
			stones.append({"id": l.id, "name": l.name, "pos": sp, "node": null})
		if l.boss != "":
			bosses.append({"id": l.boss, "pos": base, "node": null, "landmark": l})
	_make_camps()

func _boss_vision(id: String) -> bool:
	for k in Game.content.bosses:
		if Game.content.bosses[k].get("vision", "") == id:
			return true
	return false

func _make_camps() -> void:
	var pads: Array = Game.world.landmarks
	for r in Game.world.regions:
		if r.enemies.is_empty():
			continue
		var made := 0
		for attempt in 60:
			if made >= 9:
				break
			var a := rng.randf() * TAU
			var d := rng.randf_range(120.0, 460.0)
			var x: float = r.x + cos(a) * d
			var z: float = r.z + sin(a) * d
			var y := Game.height_at(x, z)
			if y < 4.0 or Game.region_at(x, z).id != r.id or y < Game.water_level_at(x, z) + .5:
				continue
			var ok := true
			for l in pads:
				if Vector2(l.x - x, l.z - z).length() < float(l.pad) + 34.0:
					ok = false
					break
			if not ok:
				continue
			camps.append({"pos": Vector3(x, y, z), "kinds": r.enemies, "tier": int(r.tier), "alive": [], "cool": 0.0})
			made += 1

func _process(dt: float) -> void:
	var p: Node3D = Game.player
	if p == null:
		return
	var at := p.global_position
	# budget the distance checks across frames
	for i in 6:
		tick += 1
		_check_groups(at)
		_check_shards(at)
		_check_stones(at)
		_check_camps(at, dt * 6.0)
	_check_bosses(at)
	for s in shards:
		if s.node:
			s.node.rotation.y += dt * 1.4
			s.node.position.y = s.pos.y + sin(Time.get_ticks_msec() * .002 + s.pos.x) * .18
			if s.node.global_position.distance_to(at + Vector3.UP) < 2.2:
				_collect(s)
				break

func _check_groups(at: Vector3) -> void:
	if groups.is_empty():
		return
	var g: Dictionary = groups[tick % groups.size()]
	var d: float = Vector2(g.pos.x - at.x, g.pos.z - at.z).length()
	if d < NPC_RANGE + 40.0 and g.nodes.is_empty():
		for a in g.l.actors:
			var n := Npc.new()
			var off: Vector3 = Vector3(float(a.x), 0, float(a.z)).rotated(Vector3.UP, g.rot) * g.sc
			var pos: Vector3 = g.pos + off
			if float(a.get("y", -999)) == -999:
				pos.y = _ground(pos, String(a.a))
			n.position = pos
			a["r"] = float(a.r) + float(g.l.rot)
			add_child(n)
			n.setup(a)
			a["r"] = float(a.r) - float(g.l.rot)
			g.nodes.append(n)
			if n.npc_id != "":
				talkers.append(n)
	elif d > NPC_RANGE + 80.0 and not g.nodes.is_empty():
		for n in g.nodes:
			talkers.erase(n)
			n.queue_free()
		g.nodes.clear()

## Sit figures on whatever is below them: pad, plaza or terrain.
func _ground(pos: Vector3, anim: String) -> float:
	var space := get_world_3d().direct_space_state
	# seated figures look under their chair, everyone else may stand on a stage or plinth
	var low := anim.begins_with("sit") or anim in ["read", "rock_chair", "lie"]
	var q := PhysicsRayQueryParameters3D.create(pos + Vector3.UP * (.35 if low else 3.0), pos + Vector3.DOWN * 10.0, 1)
	var hit := space.intersect_ray(q)
	var g := Game.height_at(pos.x, pos.z)
	if not hit.is_empty():
		return max(hit.position.y, g)
	return g

func _check_shards(at: Vector3) -> void:
	if shards.is_empty():
		return
	var s: Dictionary = shards[tick % shards.size()]
	if Game.visions.has(s.id):
		if s.node:
			s.node.queue_free()
			s.node = null
		return
	var d: float = s.pos.distance_to(at)
	if d < SHARD_RANGE and s.node == null:
		var mi := MeshInstance3D.new()
		mi.mesh = shard_mesh
		mi.material_override = shard_mat
		mi.position = s.pos
		mi.rotation_degrees.x = 180.0
		var l := OmniLight3D.new()
		l.light_color = Color(.5, .75, 1)
		l.light_energy = 1.2
		l.omni_range = 9.0
		mi.add_child(l)
		mi.add_child(Effects.sparkle_column())
		add_child(mi)
		s.node = mi
	elif d > SHARD_RANGE + 30.0 and s.node:
		s.node.queue_free()
		s.node = null

func _collect(s: Dictionary) -> void:
	var at: Vector3 = s.pos
	s.node.queue_free()
	s.node = null
	add_child(Effects.burst(at, Color(.6, .85, 1), 40))
	Game.find_vision(s.id)

func _check_stones(at: Vector3) -> void:
	if stones.is_empty():
		return
	var s: Dictionary = stones[tick % stones.size()]
	var d: float = s.pos.distance_to(at)
	if d < 220.0 and s.node == null:
		s.node = _make_stone(s)
	elif d > 260.0 and s.node:
		s.node.queue_free()
		s.node = null
	if d < 4.5 and not Game.waystones.has(s.id):
		Game.waystones[s.id] = true
		Game.toast.emit("Waystone attuned: " + s.name, Color(.6, .9, 1))
		Audio.sfx("waystone")
		add_child(Effects.burst(s.pos + Vector3.UP * 2.0, Color(.6, .9, 1), 30))
		Game.save_game()

func _make_stone(s: Dictionary) -> Node3D:
	var n := Node3D.new()
	n.position = s.pos
	var m := MeshInstance3D.new()
	var c := CylinderMesh.new()
	c.top_radius = .35
	c.bottom_radius = .75
	c.height = 3.4
	c.radial_segments = 6
	c.rings = 1
	m.mesh = c
	m.position.y = 1.5
	m.material_override = Mats.get_mat("b_oldstone")
	n.add_child(m)
	var g := MeshInstance3D.new()
	var sp := SphereMesh.new()
	sp.radius = .32
	sp.height = .64
	g.mesh = sp
	g.position.y = 3.7
	g.material_override = Mats.glow(Color(.5, .8, 1), 4.0)
	n.add_child(g)
	var l := OmniLight3D.new()
	l.position.y = 3.7
	l.light_color = Color(.5, .8, 1)
	l.light_energy = 1.4
	l.omni_range = 11.0
	n.add_child(l)
	add_child(n)
	return n

func _check_camps(at: Vector3, dt: float) -> void:
	if camps.is_empty():
		return
	var c: Dictionary = camps[tick % camps.size()]
	c.cool = max(0.0, float(c.cool) - dt)
	var d: float = c.pos.distance_to(at)
	var live: Array = []
	for e in c.alive:
		if is_instance_valid(e) and not e.dead:
			live.append(e)
	c.alive = live
	if d < CAMP_RANGE and live.is_empty() and c.cool <= 0.0 and Game.enemies.size() < MAX_ENEMIES:
		var n := rng.randi_range(2, 3)
		for i in n:
			var kinds: Array = c.kinds
			var kind: String = kinds[rng.randi_range(0, kinds.size() - 1)]
			var o := Vector3(rng.randf_range(-6, 6), 0, rng.randf_range(-6, 6))
			var pos: Vector3 = c.pos + o
			pos.y = Game.height_at(pos.x, pos.z)
			var e := Enemy.new()
			add_child(e)
			e.setup(kind, pos, c.tier)
			c.alive.append(e)
		c.cool = 300.0
	elif d > CAMP_RANGE + 70.0 and not live.is_empty():
		for e in live:
			e.queue_free()
		c.alive = []
		c.cool = 30.0

func _check_bosses(at: Vector3) -> void:
	for b in bosses:
		if Game.bosses_dead.has(b.id):
			continue
		var d: float = b.pos.distance_to(at)
		var ready: bool = b.id != "ragesun" or Game.sigils.size() >= 4
		if d < 150.0 and b.node == null and ready:
			var bs := Boss.new()
			add_child(bs)
			bs.setup(b.id, b.pos + Vector3(0, 0, 8))
			b.node = bs
		elif d > 200.0 and b.node != null and is_instance_valid(b.node):
			b.node.queue_free()
			b.node = null

## The closest thing to talk to, used by the HUD prompt and the E key.
func nearest_talker(at: Vector3) -> Npc:
	var best: Npc = null
	var bd := 3.6
	for n in talkers:
		if is_instance_valid(n) and n.def.size() > 0:
			var d: float = n.global_position.distance_to(at)
			if d < bd:
				bd = d
				best = n
	return best

func nearest_stone(at: Vector3) -> Dictionary:
	for s in stones:
		if s.pos.distance_to(at) < 4.5:
			return s
	return {}
