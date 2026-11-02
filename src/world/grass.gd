class_name GrassSystem
extends Node3D
## Camera-wrapping grass and flowers. All placement happens in the vertex shader.

const TILE := 76.0

func _ready() -> void:
	var grass_tufts := int(24000 * Game.quality_scale("grass"))
	var flower_tufts := int(2600 * Game.quality_scale("grass"))
	_build(grass_tufts, 0.85, 0.72, "res://assets/textures/foliage/grass.png", false, 4)
	_build(flower_tufts, 0.62, 0.62, "res://assets/textures/foliage/flower.png", true, 1)

func _build(count: int, width: float, height: float, tex: String, flower: bool, atlas: int) -> void:
	var v := PackedVector3Array()
	var uv := PackedVector2Array()
	var cust := PackedFloat32Array()
	var idx := PackedInt32Array()
	v.resize(count * 4)
	uv.resize(count * 4)
	cust.resize(count * 16)
	idx.resize(count * 6)
	var rng := RandomNumberGenerator.new()
	rng.seed = 12345 + int(flower)
	for i in count:
		var bx := rng.randf() * TILE
		var bz := rng.randf() * TILE
		var a := rng.randf() * TAU
		var dir := Vector3(cos(a), 0, sin(a)) * width * 0.5
		var r := rng.randf()
		var hf := rng.randf()
		var u0 := float(rng.randi_range(0, atlas - 1)) / atlas
		var u1 := u0 + 1.0 / atlas
		var k := i * 4
		v[k] = -dir
		v[k + 1] = dir
		v[k + 2] = dir + Vector3(0, height, 0)
		v[k + 3] = -dir + Vector3(0, height, 0)
		uv[k] = Vector2(u0, 1)
		uv[k + 1] = Vector2(u1, 1)
		uv[k + 2] = Vector2(u1, 0)
		uv[k + 3] = Vector2(u0, 0)
		for c in 4:
			cust[(k + c) * 4] = bx
			cust[(k + c) * 4 + 1] = bz
			cust[(k + c) * 4 + 2] = r
			cust[(k + c) * 4 + 3] = hf
		var q := i * 6
		idx[q] = k
		idx[q + 1] = k + 1
		idx[q + 2] = k + 2
		idx[q + 3] = k
		idx[q + 4] = k + 2
		idx[q + 5] = k + 3
	var arr := []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = v
	arr[Mesh.ARRAY_TEX_UV] = uv
	arr[Mesh.ARRAY_CUSTOM0] = cust
	arr[Mesh.ARRAY_INDEX] = idx
	var fmt := Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr, [], {}, fmt)
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/grass.gdshader")
	mat.set_shader_parameter("height_tex", Game.tex_height)
	mat.set_shader_parameter("tint_tex", Game.tex_tint)
	mat.set_shader_parameter("flower_tex", Game.tex_flower)
	mat.set_shader_parameter("nrm_tex", Game.tex_normal)
	mat.set_shader_parameter("albedo_tex", load(tex))
	mat.set_shader_parameter("noise_tex", Game.tex_noise)
	mat.set_shader_parameter("tile", TILE)
	mat.set_shader_parameter("flower_mode", 1.0 if flower else 0.0)
	var mi := MeshInstance3D.new()
	mi.mesh = m
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.custom_aabb = AABB(Vector3(-5000, -500, -5000), Vector3(10000, 2000, 10000))
	mi.extra_cull_margin = 16000.0
	add_child(mi)
