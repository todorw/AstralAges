class_name WaterSystem
extends Node3D
## The sea, lake discs and river ribbons.

var sea: MeshInstance3D
var shader: Shader

func _ready() -> void:
	shader = load("res://shaders/water.gdshader")
	var pm := PlaneMesh.new()
	pm.size = Vector2(16000, 16000)
	pm.subdivide_width = 60
	pm.subdivide_depth = 60
	sea = MeshInstance3D.new()
	sea.mesh = pm
	sea.material_override = _mat(0.0, 0.0, 0.0, Vector3.ONE)
	sea.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	sea.extra_cull_margin = 4000.0
	add_child(sea)
	for l in Game.world.lakes:
		_lake(l)
	for r in Game.world.rivers:
		_river(r)

func _style(style: String) -> Vector3:
	match style:
		"blood":
			return Vector3(1.6, 0.25, 0.25)
		"stars":
			return Vector3(1.0, 1.0, 1.2)
	return Vector3.ONE

func _mat(level: float, flow: float, star: float, style: Vector3) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = shader
	m.set_shader_parameter("height_tex", Game.tex_height)
	m.set_shader_parameter("water_tex", Game.tex_water)
	m.set_shader_parameter("noise_tex", Game.tex_noise)
	m.set_shader_parameter("level", level)
	m.set_shader_parameter("flow_mode", flow)
	m.set_shader_parameter("star_mode", star)
	m.set_shader_parameter("style_color", style)
	return m

func _lake(l: Dictionary) -> void:
	var c := CylinderMesh.new()
	c.top_radius = float(l.r) * 1.25
	c.bottom_radius = float(l.r) * 1.25
	c.height = 0.01
	c.radial_segments = 64
	c.rings = 1
	c.cap_bottom = false
	var mi := MeshInstance3D.new()
	mi.mesh = c
	mi.position = Vector3(l.x, l.level, l.z)
	mi.material_override = _mat(l.level, 0.0, 1.0 if l.style == "stars" else 0.0, _style(l.style))
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)

func _river(r: Dictionary) -> void:
	var pts: Array = r.pts
	var verts := PackedVector3Array()
	var uvs := PackedVector2Array()
	var nor := PackedVector3Array()
	var idx := PackedInt32Array()
	var v := 0.0
	var w := float(r.width) * 1.25
	for i in pts.size():
		var a: Array = pts[max(i - 1, 0)]
		var b: Array = pts[min(i + 1, pts.size() - 1)]
		var p: Array = pts[i]
		var d := Vector2(b[0] - a[0], b[2] - a[2]).normalized()
		var side := Vector3(-d.y, 0, d.x) * w * 0.5
		var c := Vector3(p[0], p[1], p[2])
		verts.append(c - side)
		verts.append(c + side)
		uvs.append(Vector2(0, v))
		uvs.append(Vector2(1, v))
		nor.append(Vector3.UP)
		nor.append(Vector3.UP)
		if i > 0:
			v += Vector3(p[0], p[1], p[2]).distance_to(Vector3(pts[i - 1][0], pts[i - 1][1], pts[i - 1][2])) / w
			var s := (i - 1) * 2
			idx.append_array([s, s + 1, s + 2, s + 1, s + 3, s + 2])
	var arr := []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = verts
	arr[Mesh.ARRAY_TEX_UV] = uvs
	arr[Mesh.ARRAY_NORMAL] = nor
	arr[Mesh.ARRAY_INDEX] = idx
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	var mi := MeshInstance3D.new()
	mi.mesh = m
	mi.material_override = _mat(0.0, 1.0, 1.0 if r.style == "stars" else 0.0, _style(r.style))
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)

func _process(_d: float) -> void:
	var cam := get_viewport().get_camera_3d()
	if cam:
		sea.global_position = Vector3(snappedf(cam.global_position.x, 100.0), 0.0, snappedf(cam.global_position.z, 100.0))
