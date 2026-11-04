class_name ClutterSystem
extends Node3D
## Stones, ferns and fallen leaves scattered around the player. All placement happens on the GPU.

const TILE := 48.0

func _ready() -> void:
	var k := Game.quality_scale("grass")
	_build(0, int(1500 * k), null)
	_build(1, int(700 * k), load("res://assets/textures/foliage/pine.png"))
	_build(2, int(1100 * k), load("res://assets/textures/foliage/redleaf.png"))

## The pieces each instance is made from, in a unit size.
func _piece(kind: int, rng: RandomNumberGenerator) -> Array:
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var uv := PackedVector2Array()
	match kind:
		0:
			# a squashed, lumpy icosahedron with flat facets
			var t := (1.0 + sqrt(5.0)) / 2.0
			var p := [Vector3(-1, t, 0), Vector3(1, t, 0), Vector3(-1, -t, 0), Vector3(1, -t, 0), Vector3(0, -1, t), Vector3(0, 1, t), Vector3(0, -1, -t), Vector3(0, 1, -t), Vector3(t, 0, -1), Vector3(t, 0, 1), Vector3(-t, 0, -1), Vector3(-t, 0, 1)]
			var f := [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]
			var sq := Vector3(rng.randf_range(.8, 1.3), rng.randf_range(.6, 1.0), rng.randf_range(.8, 1.2))
			for i in p.size():
				p[i] = (p[i] as Vector3).normalized() * sq * rng.randf_range(.8, 1.15)
			for tri in f:
				var a: Vector3 = p[tri[0]]
				var b: Vector3 = p[tri[2]]
				var c: Vector3 = p[tri[1]]
				var fn := (c - a).cross(b - a).normalized()      # outward: the vertex order is clockwise for Godot
				for q in [a, b, c]:
					v.append(q)
					n.append(fn)
					uv.append(Vector2.ZERO)
		1:
			# fern: three fronds arching out from the middle
			for i in 3:
				var ang := float(i) / 3.0 * TAU + rng.randf() * .6
				var dir := Vector3(cos(ang), 0, sin(ang))
				var side := Vector3(-dir.z, 0, dir.x) * .32
				var tip := dir * 1.0 + Vector3(0, .45, 0)
				var mid := dir * .45 + Vector3(0, .55, 0)
				var quad := [[-side * .4, side * .4, mid + side, mid - side], [mid - side, mid + side, tip + side * .4, tip - side * .4]]
				var uvs := [[Vector2(.3, .05), Vector2(.7, .05), Vector2(1, .55), Vector2(0, .55)], [Vector2(0, .55), Vector2(1, .55), Vector2(.7, 1), Vector2(.3, 1)]]
				for qi in 2:
					var qq: Array = quad[qi]
					var qu: Array = uvs[qi]
					for idx in [0, 1, 2, 0, 2, 3]:
						v.append(qq[idx])
						n.append(Vector3.UP)
						uv.append(qu[idx])
		2:
			# a scatter of leaves lying flat
			for i in 2:
				var o := Vector3(rng.randf_range(-.5, .5), .01 * i, rng.randf_range(-.5, .5))
				var a := rng.randf() * TAU
				var x := Vector3(cos(a), 0, sin(a)) * .5
				var z := Vector3(-x.z, 0, x.x)
				var q := [o - x - z, o + x - z, o + x + z, o - x + z]
				var qu := [Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 1)]
				for idx in [0, 1, 2, 0, 2, 3]:
					v.append(q[idx])
					n.append(Vector3.UP)
					uv.append(qu[idx])
	return [v, n, uv]

func _build(kind: int, count: int, tex: Texture2D) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 777 + kind
	var V := PackedVector3Array()
	var N := PackedVector3Array()
	var U := PackedVector2Array()
	var C := PackedFloat32Array()
	var protos := []
	for i in 6:
		protos.append(_piece(kind, rng))
	for i in count:
		var pr: Array = protos[i % protos.size()]
		var bx := rng.randf() * TILE
		var bz := rng.randf() * TILE
		var r := rng.randf()
		var sz: float = [rng.randf_range(.05, .26), rng.randf_range(.45, .85), rng.randf_range(.25, .45)][kind]
		if kind == 0 and rng.randf() < .06:
			sz *= 2.6       # the odd big stone
		V.append_array(pr[0])
		N.append_array(pr[1])
		U.append_array(pr[2])
		for j in (pr[0] as PackedVector3Array).size():
			C.append_array([bx, bz, r, sz])
	var arr := []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = V
	arr[Mesh.ARRAY_NORMAL] = N
	arr[Mesh.ARRAY_TEX_UV] = U
	arr[Mesh.ARRAY_CUSTOM0] = C
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr, [], {}, Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT)
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/clutter.gdshader")
	mat.set_shader_parameter("kind", kind)
	mat.set_shader_parameter("tile", TILE)
	mat.set_shader_parameter("height_tex", Game.tex_height)
	mat.set_shader_parameter("tint_tex", Game.tex_tint)
	mat.set_shader_parameter("nrm_tex", Game.tex_normal)
	mat.set_shader_parameter("noise_tex", Game.tex_noise)
	if tex:
		mat.set_shader_parameter("albedo_tex", tex)
	var mi := MeshInstance3D.new()
	mi.mesh = m
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if kind == 0 else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.custom_aabb = AABB(Vector3(-5000, -500, -5000), Vector3(10000, 2000, 10000))
	mi.extra_cull_margin = 16000.0
	add_child(mi)
