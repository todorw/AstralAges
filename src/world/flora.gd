class_name FloraSystem
extends Node3D
## Instanced trees and rocks in chunks, near and far LOD, plus a small pool of tree colliders.

const NEAR_RANGES := [110.0, 165.0, 240.0, 320.0]
const FAR_RANGE := 2600.0
const SHADOW_RANGE := 200.0

## radius of the trunk collider per flora type (0 = walk through)
const COLLIDE := {"pine": .6, "oak": .8, "gnarl": 1.6, "dead": .5, "twist": .8, "cypress": .5, "palm": .5, "olive": .6,
	"willow": 1.0, "blossom": .5, "appletree": .5, "redtree": .7, "mushroom": .8, "crystal": 1.4, "shard": 2.0,
	"lightspire": 2.0, "star": 0.2, "boulder": 2.4, "redbush": 0.0, "desertbush": 0.0}

var types: Array = []
var meshes := {}              # type -> {near: Mesh, far: Mesh}
var by_chunk := {}            # chunk key -> Array of {t, xform}
var chunk_size := 256.0
var chunks_per_side := 24
var col_pool: Array[StaticBody3D] = []
var col_shapes: Array[CylinderShape3D] = []
var last_col := Vector2i(99999, 99999)

func _ready() -> void:
	var idx: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://assets/world/flora_index.json"))
	types = idx.types
	chunk_size = idx.chunk
	chunks_per_side = int(ceil(Game.world.size / chunk_size))
	var data := FileAccess.get_file_as_bytes("res://assets/world/flora.bin").to_float32_array()
	for t in types:
		meshes[t] = _load_type(t)
	var density: float = Game.quality_scale("flora")
	for e in idx.entries:
		var t: String = types[int(e.t)]
		var cnt := int(e.n)
		var buf := PackedFloat32Array()
		buf.resize(cnt * 12)
		var o := int(e.o) * 5
		var kept := 0
		var c_key := int(e.c)
		if not by_chunk.has(c_key):
			by_chunk[c_key] = []
		var center := Vector3(((c_key % chunks_per_side) + 0.5) * chunk_size - Game.HALF, 0, (floorf(c_key / float(chunks_per_side)) + 0.5) * chunk_size - Game.HALF)
		for i in cnt:
			var k := o + i * 5
			if density < 1.0 and fmod(data[k] * 7.3, 1.0) > density:
				continue
			var x := data[k]
			var y := data[k + 1]
			var z := data[k + 2]
			var r := data[k + 3]
			var s := data[k + 4]
			var c := cos(r) * s
			var sn := sin(r) * s
			var q := kept * 12
			buf[q] = c
			buf[q + 1] = 0.0
			buf[q + 2] = sn
			buf[q + 3] = x - center.x
			buf[q + 4] = 0.0
			buf[q + 5] = s
			buf[q + 6] = 0.0
			buf[q + 7] = y
			buf[q + 8] = -sn
			buf[q + 9] = 0.0
			buf[q + 10] = c
			buf[q + 11] = z - center.z
			kept += 1
			by_chunk[c_key].append(Vector4(x, y, z, COLLIDE.get(t, 0.0) * s))
		if kept == 0:
			continue
		buf.resize(kept * 12)
		var m: Dictionary = meshes[t]
		var near_range: float = NEAR_RANGES[Game.quality]
		_add_mm(m.near, buf, kept, center, 0.0, near_range, false)
		_add_mm(m.far, buf, kept, center, near_range - 12.0, FAR_RANGE, false)
		_add_mm(m.far, buf, kept, center, 0.0, SHADOW_RANGE, true)
	for i in 24:
		var b := StaticBody3D.new()
		var cs := CollisionShape3D.new()
		var sh := CylinderShape3D.new()
		sh.height = 8.0
		sh.radius = 0.5
		cs.shape = sh
		b.add_child(cs)
		b.position = Vector3(0, -500, 0)
		add_child(b)
		col_pool.append(b)
		col_shapes.append(sh)

func _load_type(t: String) -> Dictionary:
	var scene: PackedScene = load("res://assets/models/flora/%s.glb" % t)
	var inst := scene.instantiate()
	var near: Mesh = _find(inst, "near").mesh
	var far: Mesh = _find(inst, "far").mesh
	inst.free()
	var out := {"near": near.duplicate(), "far": far.duplicate()}
	for key in out:
		var m: Mesh = out[key]
		for s in m.get_surface_count():
			var src := m.surface_get_material(s)
			m.surface_set_material(s, Mats.get_mat(src.resource_name if src else "rock_a"))
	return out

func _find(n: Node, want: String) -> MeshInstance3D:
	for c in n.get_children():
		if c is MeshInstance3D and c.name == want:
			return c
	return null

func _add_mm(mesh: Mesh, buf: PackedFloat32Array, count: int, center: Vector3, from: float, to: float, shadows: bool) -> void:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = mesh
	mm.instance_count = count
	mm.buffer = buf
	var mi := MultiMeshInstance3D.new()
	mi.multimesh = mm
	mi.position = center
	mi.visibility_range_begin = from
	mi.visibility_range_end = to
	mi.visibility_range_begin_margin = 12.0 if from > 0.0 else 0.0
	mi.visibility_range_end_margin = 12.0
	mi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_DISABLED
	# near trees throw shadows from their tiny far mesh: soft shadow, a tenth of the triangles
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY if shadows else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.extra_cull_margin = 40.0
	add_child(mi)

## Move the collider pool onto the trees nearest the player.
func update_collision(p: Vector3) -> void:
	var c := Vector2i(int(p.x / 6.0), int(p.z / 6.0))
	if c == last_col:
		return
	last_col = c
	var cx := int((p.x + Game.HALF) / chunk_size)
	var cz := int((p.z + Game.HALF) / chunk_size)
	var near: Array = []
	for dz in range(-1, 2):
		for dx in range(-1, 2):
			var key := (cz + dz) * chunks_per_side + cx + dx
			if by_chunk.has(key):
				for t in by_chunk[key]:
					var d: float = (t.x - p.x) * (t.x - p.x) + (t.z - p.z) * (t.z - p.z)
					if d < 900.0 and t.w > 0.0:
						near.append([d, t])
	near.sort_custom(func(a, b): return a[0] < b[0])
	for i in col_pool.size():
		if i < near.size():
			var t: Vector4 = near[i][1]
			col_shapes[i].radius = t.w
			col_pool[i].position = Vector3(t.x, t.y + 3.0, t.z)
		else:
			col_pool[i].position = Vector3(0, -500, 0)
