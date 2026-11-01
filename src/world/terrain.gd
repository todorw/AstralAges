class_name Terrain
extends Node3D
## Clipmap rings for rendering plus heightfield collision chunks around the player.

const LEVELS := 7
const RING_N := 48
const BASE_STEP := 1.5
const COL_CHUNK := 48        # cells per collision chunk
const COL_RADIUS := 2        # chunks each way

var rings: Array[MeshInstance3D] = []
var mats: Array[ShaderMaterial] = []
var col_chunks := {}
var last_col := Vector2i(999999, 999999)

func _ready() -> void:
	var shader: Shader = load("res://shaders/terrain.gdshader")
	var full := _make_grid(RING_N, 0)
	var ring := _make_grid(RING_N, RING_N / 2 - 1)
	var albedo := _array("a")
	var normal := _array("n")
	for l in LEVELS:
		var m := ShaderMaterial.new()
		m.shader = shader
		var st := BASE_STEP * pow(2.0, l)
		m.set_shader_parameter("ring_step", st)
		m.set_shader_parameter("ring_n", float(RING_N))
		m.set_shader_parameter("height_tex", Game.tex_height)
		m.set_shader_parameter("nrm_tex", Game.tex_normal)
		m.set_shader_parameter("nrm_near", Game.tex_normal)
		m.set_shader_parameter("splat_tex", Game.tex_splat)
		m.set_shader_parameter("tint_tex", Game.tex_tint)
		m.set_shader_parameter("noise_tex", Game.tex_noise)
		m.set_shader_parameter("albedo_arr", albedo)
		m.set_shader_parameter("normal_arr", normal)
		var mi := MeshInstance3D.new()
		mi.mesh = full if l == 0 else ring
		mi.scale = Vector3(st, 1.0, st)
		mi.material_override = m
		mi.custom_aabb = AABB(Vector3(-1000, -200, -1000), Vector3(2000, 1200, 2000))
		mi.extra_cull_margin = 16000.0
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if l < 3 else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(mi)
		rings.append(mi)
		mats.append(m)

func _array(prefix: String) -> Texture2DArray:
	var images: Array[Image] = []
	for i in Game.world.layers.size():
		images.append(load("res://assets/textures/terrain/%s%02d.res" % [prefix, i]))
	var t := Texture2DArray.new()
	t.create_from_images(images)
	return t

func _make_grid(n: int, hole: int) -> ArrayMesh:
	var verts := PackedVector3Array()
	var idx := PackedInt32Array()
	var side := n * 2 + 1
	verts.resize(side * side)
	for j in side:
		for i in side:
			verts[j * side + i] = Vector3(i - n, 0.0, j - n)
	for j in side - 1:
		for i in side - 1:
			var cx := i - n
			var cz := j - n
			if hole > 0 and cx >= -hole and cx < hole and cz >= -hole and cz < hole:
				continue
			var a := j * side + i
			var b := a + 1
			var c := a + side
			var d := c + 1
			idx.append_array([a, b, c, b, d, c])
	var arr := []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = verts
	arr[Mesh.ARRAY_INDEX] = idx
	var nr := PackedVector3Array()
	nr.resize(verts.size())
	nr.fill(Vector3.UP)
	arr[Mesh.ARRAY_NORMAL] = nr
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	return m

func update_view(cam: Vector3) -> void:
	for l in LEVELS:
		var st := BASE_STEP * pow(2.0, l)
		var snap := st * 2.0
		var c := Vector2(floor(cam.x / snap) * snap, floor(cam.z / snap) * snap)
		rings[l].position = Vector3(c.x, 0.0, c.y)
		mats[l].set_shader_parameter("ring_center", c)

## Keep heightfield collision alive around one point.
func update_collision(p: Vector3) -> void:
	var size := COL_CHUNK * Game.CELL
	var c := Vector2i(floori((p.x + Game.HALF) / size), floori((p.z + Game.HALF) / size))
	if c == last_col:
		return
	last_col = c
	var keep := {}
	for dz in range(-COL_RADIUS, COL_RADIUS + 1):
		for dx in range(-COL_RADIUS, COL_RADIUS + 1):
			var k := c + Vector2i(dx, dz)
			keep[k] = true
			if not col_chunks.has(k):
				col_chunks[k] = _make_col(k)
	for k in col_chunks.keys():
		if not keep.has(k):
			col_chunks[k].queue_free()
			col_chunks.erase(k)

func _make_col(k: Vector2i) -> StaticBody3D:
	var body := StaticBody3D.new()
	body.collision_layer = 1
	var shape := HeightMapShape3D.new()
	var w := COL_CHUNK + 1
	shape.map_width = w
	shape.map_depth = w
	var data := PackedFloat32Array()
	data.resize(w * w)
	var si := k.x * COL_CHUNK
	var sj := k.y * COL_CHUNK
	var n := Game.HMAP
	var hd := Game.heights
	for j in w:
		var row := clampi(sj + j, 0, n - 1) * n
		for i in w:
			data[j * w + i] = hd[row + clampi(si + i, 0, n - 1)]
	shape.map_data = data
	var cs := CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	var size := COL_CHUNK * Game.CELL
	# HeightMapShape3D is centred and one unit per cell, scale up to metres
	body.scale = Vector3(Game.CELL, 1.0, Game.CELL)
	body.position = Vector3((k.x + 0.5) * size - Game.HALF + Game.CELL * 0.5, 0.0, (k.y + 0.5) * size - Game.HALF + Game.CELL * 0.5)
	add_child(body)
	return body
