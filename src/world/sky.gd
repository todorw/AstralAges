class_name SkySystem
extends Node3D
## Region sky: dome, sky objects, sun, fog and ambient, crossfaded as the player moves.

const FADE_TIME := 5.0
const COLS := ["zenith", "horizon", "cloudA", "cloudB", "nebula", "aurora", "sunColor", "ambient", "fogColor"]
const NUMS := ["cloud", "cloudScale", "cloudSpeed", "stars", "nebulaAmt", "streak", "auroraAmt", "sunEnergy", "ambientEnergy", "fogDensity", "fogHeight", "volFog", "exposure", "glow", "sunAz", "sunEl"]

var dome: MeshInstance3D
var dome_mat: ShaderMaterial
var env_sky_mat: ShaderMaterial
var sun: DirectionalLight3D
var env: Environment
var cur := {}
var target := {}
var target_name := ""
var objects: Array[Dictionary] = []     # {node, mat, dir, size, fade, want}
var obj_tex := {}
var env_timer := 0.0
var sky_root: Node3D
var blink_t := 0.0
## Raw colour clips where filmic used to compress: bright daylight is scaled to fit.
var light_scale := 1.0
## Fog is far denser than the presets were authored for, so each place is a small lit world.
## metres at which the fog has fully closed, eased toward the region's own distance (Evernight's fogFar)
var fog_far := 0.0

func _ready() -> void:
	sky_root = Node3D.new()
	add_child(sky_root)
	dome = MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 7800.0
	sm.height = 15600.0
	sm.radial_segments = 48
	sm.rings = 24
	dome.mesh = sm
	dome.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	dome_mat = ShaderMaterial.new()
	dome_mat.shader = load("res://shaders/sky.gdshader")
	dome_mat.set_shader_parameter("noise_tex", Game.tex_noise)
	dome.material_override = dome_mat
	dome.extra_cull_margin = 20000.0
	sky_root.add_child(dome)

	sun = DirectionalLight3D.new()
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
	sun.directional_shadow_max_distance = 320.0
	sun.directional_shadow_fade_start = 0.85
	sun.shadow_bias = 0.04
	sun.shadow_normal_bias = 1.2
	sun.shadow_blur = 1.1
	sun.sky_mode = DirectionalLight3D.SKY_MODE_LIGHT_ONLY
	add_child(sun)

	env = Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	env_sky_mat = ShaderMaterial.new()
	env_sky_mat.shader = load("res://shaders/env_sky.gdshader")
	sky.sky_material = env_sky_mat
	sky.process_mode = Sky.PROCESS_MODE_QUALITY
	sky.radiance_size = Sky.RADIANCE_SIZE_128
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	env.glow_enabled = true
	env.glow_normalized = true
	env.glow_bloom = 0.04
	env.glow_hdr_threshold = 0.95
	env.glow_hdr_scale = 2.0
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SOFTLIGHT
	env.set_glow_level(1, 0.6)
	env.set_glow_level(2, 0.8)
	env.set_glow_level(3, 1.0)
	env.set_glow_level(4, 1.0)
	env.set_glow_level(5, 0.8)
	env.fog_enabled = true
	# depth fog: clear near the player, fully closed at the region's distance, like Evernight's linear fog
	env.fog_mode = Environment.FOG_MODE_DEPTH
	env.fog_density = 1.0
	env.fog_depth_curve = 1.0
	env.fog_sky_affect = 0.0
	env.fog_height = 60.0
	env.adjustment_enabled = true
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)

func set_sky(sname: String, instant := false) -> void:
	if sname == target_name and not instant:
		return
	target_name = sname
	target = Game.world.skies[sname]
	if cur.is_empty() or instant:
		cur = {}
		for k in COLS:
			var c: Array = target[k]
			cur[k] = Vector3(c[0], c[1], c[2])
		for k in NUMS:
			cur[k] = float(target[k])
	for o in objects:
		o.want = 0.0
		if instant:
			o.fade = 0.0
	if target.has("moons"):
		for m in target.moons:
			_ensure_object(m, instant)

func _ensure_object(m: Dictionary, instant: bool) -> void:
	var dir := _dir(float(m.az), float(m.el))
	for o in objects:
		if o.tex == m.tex and o.dir.distance_to(dir) < 0.02:
			o.want = 1.0
			if instant:
				o.fade = 1.0
			return
	var mi := MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = Vector2.ONE
	mi.mesh = q
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.extra_cull_margin = 20000.0
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/sky_object.gdshader")
	var tex: Texture2D = _tex(m.tex)
	mat.set_shader_parameter("tex", tex)
	mat.set_shader_parameter("tex_alt", _tex(m.blink) if m.has("blink") else tex)
	mat.set_shader_parameter("fade", 1.0 if instant else 0.0)
	mi.material_override = mat
	sky_root.add_child(mi)
	var dist := 7000.0
	var s := float(m.size) * dist * 1.6
	# built in sky space: the root follows the camera, so world space look_at would skew the card
	var basis := Basis.looking_at(dir, Vector3.UP if absf(dir.y) < 0.98 else Vector3.FORWARD).scaled_local(Vector3(s, s, s))
	mi.transform = Transform3D(basis, dir * dist)
	objects.append({"node": mi, "mat": mat, "dir": dir, "tex": m.tex, "fade": 1.0 if instant else 0.0, "want": 1.0, "blink": m.has("blink")})

func _tex(n: String) -> Texture2D:
	if not obj_tex.has(n):
		obj_tex[n] = load("res://assets/textures/sky/%s.png" % n)
	return obj_tex[n]

func _dir(az: float, el: float) -> Vector3:
	var a := deg_to_rad(az)
	var e := deg_to_rad(el)
	return Vector3(sin(a) * cos(e), sin(e), -cos(a) * cos(e))

func _process(delta: float) -> void:
	var cam := get_viewport().get_camera_3d()
	if cam:
		sky_root.global_position = cam.global_position
		var want: float = Game.region_at(cam.global_position.x, cam.global_position.z).fogFar
		fog_far = want if fog_far <= 0.0 else lerpf(fog_far, want, 1.0 - exp(-delta * .8))
		# daytime suns were authored for filmic; raw colour wants them gentler
		var day: float = clampf((float(cur.get("sunEnergy", 1.0)) - 1.6) / 1.4, 0.0, 1.0)
		light_scale = lerpf(1.0, .62, day)
	if cur.is_empty():
		return
	var k := 1.0 - exp(-delta * 4.5 / FADE_TIME * 1.2)
	for n in COLS:
		var c: Array = target[n]
		cur[n] = (cur[n] as Vector3).lerp(Vector3(c[0], c[1], c[2]), k)
	for n in NUMS:
		cur[n] = lerpf(cur[n], float(target[n]), k)
	_apply(delta)

func _lin(v: Vector3) -> Color:
	return Color(v.x, v.y, v.z)

func _apply(delta: float) -> void:
	var sd := _dir(cur.sunAz, cur.sunEl)
	dome_mat.set_shader_parameter("zenith", cur.zenith)
	dome_mat.set_shader_parameter("horizon", cur.horizon)
	dome_mat.set_shader_parameter("cloud_a", cur.cloudA)
	dome_mat.set_shader_parameter("cloud_b", cur.cloudB)
	dome_mat.set_shader_parameter("cloud", cur.cloud)
	dome_mat.set_shader_parameter("cloud_scale", cur.cloudScale)
	dome_mat.set_shader_parameter("cloud_speed", cur.cloudSpeed)
	dome_mat.set_shader_parameter("stars", cur.stars)
	dome_mat.set_shader_parameter("nebula", cur.nebula)
	dome_mat.set_shader_parameter("nebula_amt", cur.nebulaAmt)
	dome_mat.set_shader_parameter("streak", cur.streak)
	dome_mat.set_shader_parameter("aurora", cur.aurora)
	dome_mat.set_shader_parameter("aurora_amt", cur.auroraAmt)
	dome_mat.set_shader_parameter("sun_dir", sd)
	dome_mat.set_shader_parameter("sun_col", cur.sunColor)
	dome_mat.set_shader_parameter("day", clampf((cur.sunEnergy - 1.5) * 0.7, 0.0, 1.0))
	sun.light_color = _lin(cur.sunColor)
	sun.light_energy = cur.sunEnergy * light_scale
	sun.look_at_from_position(sd * 100.0, Vector3.ZERO, Vector3.UP if absf(sd.y) < 0.99 else Vector3.RIGHT)
	# keep some neutral in the ambient so tinted regions still show the colour of things
	env.ambient_light_color = _lin(cur.ambient).lerp(Color(.62, .62, .66), .24)
	env.ambient_light_energy = cur.ambientEnergy * 1.25 * light_scale
	env.fog_light_color = _lin(cur.fogColor)
	env.fog_depth_end = maxf(fog_far, 120.0)
	env.fog_depth_begin = env.fog_depth_end * .15
	dome_mat.set_shader_parameter("fog_col", cur.fogColor)
	env.fog_height_density = cur.fogHeight
	env.volumetric_fog_density = cur.volFog
	env.volumetric_fog_albedo = _lin(cur.fogColor)
	env.adjustment_brightness = cur.exposure
	env.glow_intensity = cur.glow
	# reflections: refresh the cheap env sky only a few times a second while fading
	env_timer -= delta
	if env_timer <= 0.0:
		env_timer = 0.6
		env_sky_mat.set_shader_parameter("zenith", cur.zenith)
		env_sky_mat.set_shader_parameter("horizon", cur.horizon)
		env_sky_mat.set_shader_parameter("sun_dir", sd)
		env_sky_mat.set_shader_parameter("sun_col", cur.sunColor)
	blink_t += delta
	for i in range(objects.size() - 1, -1, -1):
		var o: Dictionary = objects[i]
		o.fade = move_toward(o.fade, o.want, delta / 2.5)
		o.mat.set_shader_parameter("fade", o.fade)
		if o.blink:
			# eyelids of the hag moon open when she notices you (IMG_9470 / 9471)
			var open := smoothstep(0.6, 1.0, sin(blink_t * 0.25) * 0.5 + 0.5)
			o.mat.set_shader_parameter("alt_mix", open)
		if o.fade <= 0.0 and o.want <= 0.0:
			o.node.queue_free()
			objects.remove_at(i)
