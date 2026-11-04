class_name LanternSystem
extends Node3D
## Lantern posts along every road on the island. Under night and dusk skies they burn, and a pool of
## real lights follows the player and sits in the lit lanterns nearest to them, so warm light pools on
## the ground. Under the bright daytime skies the same posts stand unlit.

const SPACING := 21.0
const SIDE := 4.3
const POOL := 8
## skies brighter than this are full day: their lanterns stay dark
const LIT_BELOW := 2.7

var spots: Array[Vector3] = []
var unlit: Array[Vector3] = []
var lights: Array[OmniLight3D] = []
var tick := 0.0
var t := 0.0

func _ready() -> void:
	_place()
	_build()
	for i in POOL:
		var l := OmniLight3D.new()
		l.light_color = Color(1, .66, .32)
		l.omni_range = 17.0
		l.omni_attenuation = 1.1
		l.light_energy = 0.0
		l.shadow_enabled = false
		l.position = Vector3(0, -500, 0)
		add_child(l)
		lights.append(l)

func _place() -> void:
	var pads: Array = Game.world.landmarks
	for road in Game.world.roads:
		var pts: Array = road.pts
		var carry := SPACING * .5
		var side := 1.0
		for i in range(1, pts.size()):
			var a := Vector3(pts[i - 1][0], 0, pts[i - 1][2])
			var b := Vector3(pts[i][0], 0, pts[i][2])
			var seg := a.distance_to(b)
			var dir: Vector3 = (b - a) / maxf(seg, .001)
			var d := carry
			while d < seg:
				var p: Vector3 = a + dir * d + Vector3(-dir.z, 0, dir.x) * SIDE * side
				side = -side
				d += SPACING
				p.y = Game.height_at(p.x, p.z)
				if p.y < Game.water_level_at(p.x, p.z) + .3 or p.y < 1.0:
					continue
				var clear := true
				for l in pads:
					if Vector2(l.x - p.x, l.z - p.z).length() < float(l.pad) * .9:
						clear = false
						break
				if clear:
					var sky: Dictionary = Game.world.skies[Game.sky_at(p.x, p.z)]
					if float(sky.sunEnergy) < LIT_BELOW:
						spots.append(p)
					else:
						unlit.append(p)
			carry = d - seg

func _mesh_parts() -> Array:
	var post := CylinderMesh.new()
	post.top_radius = .055
	post.bottom_radius = .085
	post.height = 3.0
	post.radial_segments = 6
	var cage := CylinderMesh.new()
	cage.top_radius = .14
	cage.bottom_radius = .2
	cage.height = .42
	cage.radial_segments = 6
	var cap := CylinderMesh.new()
	cap.top_radius = .02
	cap.bottom_radius = .26
	cap.height = .22
	cap.radial_segments = 6
	var flame := SphereMesh.new()
	flame.radius = .12
	flame.height = .26
	flame.radial_segments = 8
	flame.rings = 4
	var halo := QuadMesh.new()
	halo.size = Vector2(2.2, 2.2)
	var hm := StandardMaterial3D.new()
	hm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	hm.albedo_texture = load("res://assets/textures/foliage/soft.png")
	hm.albedo_color = Color(1, .62, .28, .55)
	hm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	hm.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	hm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	hm.disable_receive_shadows = true
	halo.material = hm
	var iron := Mats.get_mat("iron_black")
	var glow := Mats.glow(Color(1, .7, .35), 5.0)
	var lit := [[post, Vector3(0, 1.5, 0), iron, true], [cap, Vector3(0, 3.42, 0), iron, true], [cage, Vector3(0, 3.1, 0), Mats.glow(Color(1, .55, .2), 1.6), false], [flame, Vector3(0, 3.1, 0), glow, false], [halo, Vector3(0, 3.1, 0), null, false]]
	var dark := [[post, Vector3(0, 1.5, 0), iron, true], [cap, Vector3(0, 3.42, 0), iron, true], [cage, Vector3(0, 3.1, 0), Mats.solid(Color(.05, .045, .04), .5, .6), true]]
	return [lit, dark]

func _build() -> void:
	var parts := _mesh_parts()
	_build_set(spots, parts[0])
	_build_set(unlit, parts[1])

func _build_set(list_all: Array[Vector3], parts: Array) -> void:
	# group the posts into chunks so whole stretches of road cull together
	var chunks := {}
	for p in list_all:
		var key := Vector2i(floori(p.x / 384.0), floori(p.z / 384.0))
		if not chunks.has(key):
			chunks[key] = []
		chunks[key].append(p)
	for key in chunks:
		var list: Array = chunks[key]
		var centre := Vector3((key.x + .5) * 384.0, 0, (key.y + .5) * 384.0)
		for part in parts:
			var mm := MultiMesh.new()
			mm.transform_format = MultiMesh.TRANSFORM_3D
			mm.mesh = part[0]
			mm.instance_count = list.size()
			for i in list.size():
				var p: Vector3 = list[i]
				mm.set_instance_transform(i, Transform3D(Basis(), p - centre + part[1]))
			var mi := MultiMeshInstance3D.new()
			mi.multimesh = mm
			mi.position = centre
			if part[2]:
				mi.material_override = part[2]
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if part[3] else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			mi.visibility_range_end = 520.0
			add_child(mi)

func _process(dt: float) -> void:
	t += dt
	var cam := get_viewport().get_camera_3d()
	if cam == null:
		return
	var at := cam.global_position
	tick -= dt
	if tick <= 0.0:
		tick = .25
		var near: Array = []
		for p in spots:
			var d := Vector2(p.x - at.x, p.z - at.z).length_squared()
			if d < 140.0 * 140.0:
				near.append([d, p])
		near.sort_custom(func(a, b): return a[0] < b[0])
		for i in POOL:
			if i < near.size():
				var p: Vector3 = near[i][1]
				lights[i].position = p + Vector3(0, 3.0, 0)
				lights[i].set_meta("on", true)
			else:
				lights[i].set_meta("on", false)
	for i in POOL:
		var l := lights[i]
		var want: float = 0.0
		if l.get_meta("on", false):
			# a slow guttering flicker, different on every post
			want = 5.0 + sin(t * 7.3 + i * 1.7) * .35 + sin(t * 13.1 + i) * .2
		l.light_energy = lerpf(l.light_energy, want, 1.0 - exp(-dt * 6.0))
		if l.light_energy < .02 and not l.get_meta("on", false):
			l.position.y = -500.0
