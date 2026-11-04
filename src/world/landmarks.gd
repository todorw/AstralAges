class_name LandmarkSystem
extends Node3D
## Instances every landmark in the world. Collision and effects stream in around the player.

const COL_RANGE := 150.0     # extra metres past a landmark's radius before its collision loads
const FX_RANGE := 170.0
const MAX_LIGHTS := 14

var items: Array[Dictionary] = []
var shape_cache := {}
var scene_cache := {}
var fx_manifest := {}
var tick := 0
var active_fx: Array[Dictionary] = []

func _ready() -> void:
	fx_manifest = JSON.parse_string(FileAccess.get_file_as_string("res://assets/world/kits.json"))
	for l in Game.world.landmarks:
		_place(l)

func _kit_scene(kit: String) -> Dictionary:
	if scene_cache.has(kit):
		return scene_cache[kit]
	var scene: PackedScene = load("res://assets/models/landmarks/%s.glb" % kit)
	var root := scene.instantiate()
	var out := {"body": null, "deco": null, "radius": 10.0}
	var aabb := AABB()
	for c in root.get_children():
		if c is MeshInstance3D:
			var mesh: Mesh = c.mesh
			for s in mesh.get_surface_count():
				var src := mesh.surface_get_material(s)
				mesh.surface_set_material(s, Mats.get_mat(src.resource_name if src else "b_castle"))
			out[String(c.name)] = mesh
			aabb = aabb.merge(mesh.get_aabb())
	root.free()
	out.radius = max(aabb.size.x, aabb.size.z) * 0.5
	out.height = aabb.end.y
	scene_cache[kit] = out
	return out

func _place(l: Dictionary) -> void:
	var kit := _kit_scene(l.kit)
	var n := Node3D.new()
	n.position = Vector3(l.x, l.y, l.z)
	n.rotation_degrees.y = l.rot
	var sc := float(l.scale)
	n.scale = Vector3(sc, sc, sc)
	add_child(n)
	var r: float = kit.radius * sc
	# big landmarks stay on the horizon, small ones fade with distance
	var range_end: float = clampf(r * 40.0 + kit.height * 25.0, 450.0, 1900.0)
	for key in ["body", "deco"]:
		if kit[key] == null:
			continue
		var mi := MeshInstance3D.new()
		mi.mesh = kit[key]
		mi.visibility_range_end = range_end * (1.0 if key == "body" else 0.7)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if key == "body" else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
		n.add_child(mi)
	items.append({"data": l, "node": n, "r": r, "kit": l.kit, "col": null, "fx": null})

func update(p: Vector3) -> void:
	# spread the distance checks over frames, there are over a hundred landmarks
	for i in 8:
		tick = (tick + 1) % items.size()
		var it: Dictionary = items[tick]
		var n: Node3D = it.node
		var d := Vector2(p.x - n.position.x, p.z - n.position.z).length()
		var want_col: bool = d < it.r + COL_RANGE
		if want_col and it.col == null:
			it.col = _make_col(it)
		elif not want_col and it.col != null:
			it.col.queue_free()
			it.col = null
		var want_fx: bool = d < it.r + FX_RANGE
		if want_fx and it.fx == null:
			it.fx = _make_fx(it)
		elif not want_fx and it.fx != null:
			it.fx.queue_free()
			it.fx = null

func _make_col(it: Dictionary) -> StaticBody3D:
	var kit: String = it.kit
	if not shape_cache.has(kit):
		var mesh: Mesh = scene_cache[kit].body
		shape_cache[kit] = mesh.create_trimesh_shape() if mesh else null
	if shape_cache[kit] == null:
		return null
	var b := StaticBody3D.new()
	var c := CollisionShape3D.new()
	c.shape = shape_cache[kit]
	b.add_child(c)
	it.node.add_child(b)
	return b

const CROWD := {"roman": "human_roman", "florentine": "human_florentine", "victorian": "human_victorian", "worker": "human_worker", "deco": "human_flapper", "indian": "human_indian"}

## Background townsfolk. Posed once and never updated, they cost a draw call and nothing else.
func _crowd(root: Node3D, f: Dictionary) -> void:
	var a := ActorVisual.new().setup(CROWD.get(f.k, "human_tunic"))
	a.position = Vector3(f.x, f.y, f.z)
	a.rotation.y = randf() * TAU
	root.add_child(a)
	if a.rig:
		a.rig.update(1.0)

func _make_fx(it: Dictionary) -> Node3D:
	var list: Array = fx_manifest.get(it.kit, [])
	var root := Node3D.new()
	it.node.add_child(root)
	var lights := 0
	var crowd := 0
	for f in list:
		match f.t:
			"light":
				if lights >= 8:
					continue
				lights += 1
				var o := OmniLight3D.new()
				o.position = Vector3(f.x, f.y, f.z)
				o.light_color = Color(f.c)
				o.omni_range = f.r
				o.light_energy = f.e
				o.shadow_enabled = false
				root.add_child(o)
			"probe":
				# interiors get their own ambient light instead of the sky outside
				var pr := ReflectionProbe.new()
				pr.position = Vector3(f.x, f.y, f.z)
				pr.size = Vector3(f.w, f.h, f.d)
				pr.interior = true
				pr.ambient_mode = ReflectionProbe.AMBIENT_COLOR
				pr.ambient_color = Color(f.c)
				pr.ambient_color_energy = f.e
				pr.update_mode = ReflectionProbe.UPDATE_ONCE
				pr.intensity = .6
				pr.blend_distance = 1.5
				root.add_child(pr)
			"fire":
				root.add_child(Effects.fire(Vector3(f.x, f.y, f.z), float(f.s), String(f.c)))
			"smoke":
				root.add_child(Effects.smoke(Vector3(f.x, f.y, f.z), float(f.s)))
			"crowd":
				if crowd < 7:
					crowd += 1
					_crowd(root, f)
			"cloud":
				root.add_child(Effects.cloud(Vector3(f.x, f.y, f.z), float(f.s)))
			"fountain":
				root.add_child(Effects.fountain(Vector3(f.x, f.y, f.z)))
			"snow":
				var sn := Effects.ambience("snow")
				sn.local_coords = true
				sn.position = Vector3(f.x, f.y, f.z)
				root.add_child(sn)
			"beam":
				root.add_child(Effects.beam(Vector3(f.x, f.y, f.z)))
			"meteors":
				root.add_child(Effects.meteors(Vector3(f.x, f.y, f.z)))
			"book":
				root.add_child(Effects.flying_book(Vector3(f.x, f.y, f.z)))
			"orb":
				var o2 := OmniLight3D.new()
				o2.position = Vector3(f.x, f.y, f.z)
				o2.light_color = Color(.7, .3, 1)
				o2.light_energy = 1.4
				o2.omni_range = 7.0
				root.add_child(o2)
				var s := MeshInstance3D.new()
				var sp := SphereMesh.new()
				sp.radius = .3
				sp.height = .6
				s.mesh = sp
				s.material_override = Mats.glow(Color(.7, .3, 1), 4.0)
				o2.add_child(s)
	return root
