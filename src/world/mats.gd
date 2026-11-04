class_name Mats
extends RefCounted
## Every material in the game, looked up by the name written into the baked models.

static var cache := {}
static var flora_shader: Shader
static var pattern_shader: Shader
static var fx_shader: Shader

static func pbr(tex: String) -> Dictionary:
	var dir := "res://assets/textures/pbr/%s/" % tex
	# designed textures (png) take precedence over the photographed ones (jpg)
	var ext := ".png" if ResourceLoader.exists(dir + "albedo.png") else ".jpg"
	return {"a": load(dir + "albedo" + ext), "n": load(dir + "normal" + ext), "r": load(dir + "rough" + ext)}

static func flora(tex: Texture2D, base: Color, opts := {}) -> ShaderMaterial:
	if flora_shader == null:
		flora_shader = load("res://shaders/flora.gdshader")
	var m := ShaderMaterial.new()
	m.shader = flora_shader
	if tex:
		m.set_shader_parameter("albedo_tex", tex)
	else:
		m.set_shader_parameter("use_tex", 0.0)
	m.set_shader_parameter("tint_tex", Game.tex_tint)
	m.set_shader_parameter("base_color", Vector3(base.r, base.g, base.b))
	for k in opts:
		m.set_shader_parameter(k, opts[k])
	return m

static func bark(tex: String, base := Color.WHITE, tint := 0.45, uv := 1.0) -> ShaderMaterial:
	var p := pbr(tex)
	return flora(p.a, base, {"normal_tex": p.n, "use_normal": 1.0, "tint_amount": tint, "uv_scale": uv})

static func leaf(name: String, base := Color.WHITE, tint := 1.0, wind := 1.0) -> ShaderMaterial:
	return flora(load("res://assets/textures/foliage/%s.png" % name), base, {"alpha_cut": 0.4, "wind": wind, "tint_amount": tint, "back_light": 0.5, "roughness": 0.65})

static func get_mat(name: String) -> Material:
	if cache.has(name):
		return cache[name]
	var m := _make(name)
	cache[name] = m
	return m

static func std(tex: String, uv := 1.0, tint := Color.WHITE, metal := 0.0, rough := -1.0) -> StandardMaterial3D:
	var p := pbr(tex)
	var m := StandardMaterial3D.new()
	m.albedo_texture = p.a
	m.normal_enabled = true
	m.normal_texture = p.n
	m.normal_scale = 1.3
	m.roughness_texture = p.r
	if rough >= 0.0:
		m.roughness = rough
		m.roughness_texture = null
	m.metallic = metal
	m.albedo_color = tint
	m.vertex_color_use_as_albedo = true
	m.vertex_color_is_srgb = false
	m.uv1_scale = Vector3(uv, uv, 1.0)
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	return m

static func glow(c: Color, e := 3.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color = c
	m.emission_enabled = true
	m.emission = c
	m.emission_energy_multiplier = e
	m.disable_fog = false
	return m

static func solid(c: Color, rough := 0.7, metal := 0.0, emit := 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = rough
	m.metallic = metal
	m.vertex_color_use_as_albedo = true
	if emit > 0.0:
		m.emission_enabled = true
		m.emission = c
		m.emission_energy_multiplier = emit
	return m

static func pat(mode: int, c1: Color, c2 := Color.BLACK, c3 := Color(1, .8, .3), opts := {}) -> ShaderMaterial:
	if pattern_shader == null:
		pattern_shader = load("res://shaders/pattern.gdshader")
	var m := ShaderMaterial.new()
	m.shader = pattern_shader
	m.set_shader_parameter("mode", mode)
	m.set_shader_parameter("c1", Vector3(c1.r, c1.g, c1.b))
	m.set_shader_parameter("c2", Vector3(c2.r, c2.g, c2.b))
	m.set_shader_parameter("c3", Vector3(c3.r, c3.g, c3.b))
	m.set_shader_parameter("noise_tex", Game.tex_noise)
	for k in opts:
		m.set_shader_parameter(k, opts[k])
	return m

static func banner(c1: Color, c2 := Color(.95, .75, .3), mode := 7) -> ShaderMaterial:
	return pat(mode, c1, c2, Color.WHITE, {"wind": 1.0})

static func fx(mode: int, c1: Color, c2 := Color.BLACK, alpha := 1.0) -> ShaderMaterial:
	if fx_shader == null:
		fx_shader = load("res://shaders/fx_surface.gdshader")
	var m := ShaderMaterial.new()
	m.shader = fx_shader
	m.set_shader_parameter("mode", mode)
	m.set_shader_parameter("c1", Vector3(c1.r, c1.g, c1.b))
	m.set_shader_parameter("c2", Vector3(c2.r, c2.g, c2.b))
	m.set_shader_parameter("alpha", alpha)
	m.set_shader_parameter("noise_tex", Game.tex_noise)
	return m

static func _make(n: String) -> Material:
	# PBR families share their texture folder name with the material name
	if n.begins_with("b_") or n.begins_with("r_") or n.begins_with("w_") or n.begins_with("c_"):
		return std(n, _uv(n))
	match n:
		"hero_steel": return _armour(Color(1, 1, 1), .78, .34)
		"hero_blade": return _armour(Color(.78, .8, .86), 1.0, .14)
		"hero_gold": return _armour(Color(1, .74, .32), 1.0, .26, false)
		"hero_dark": return solid(Color(.01, .01, .015), .9)
		"hero_eye": return glow(Color(.45, .75, 1), 5.0)
		"hero_horn":
			var hm := StandardMaterial3D.new()
			hm.vertex_color_use_as_albedo = true
			hm.albedo_texture = load("res://assets/textures/detail/horn_a.png")
			hm.normal_enabled = true
			hm.normal_texture = load("res://assets/textures/detail/horn_n.png")
			hm.uv1_scale = Vector3(1, 2, 1)
			hm.roughness = .45
			return hm
		"hero_mail":
			var cm := StandardMaterial3D.new()
			cm.vertex_color_use_as_albedo = true
			cm.albedo_texture = load("res://assets/textures/detail/mail_a.png")
			cm.normal_enabled = true
			cm.normal_texture = load("res://assets/textures/detail/mail_n.png")
			cm.normal_scale = 1.6
			cm.uv1_scale = Vector3(2, 2, 1)
			cm.metallic = .9
			cm.roughness = .4
			return cm
		"hero_leather": return std("c_leather", 3.0)
		"hero_cloth", "hero_cape":
			# the velvet photo is red: keep its weave in the normal map, take the colour from the model
			var vm := std("c_velvet", 2.0)
			vm.albedo_texture = null
			vm.normal_scale = 1.6
			vm.cull_mode = BaseMaterial3D.CULL_DISABLED
			vm.rim_enabled = true          # velvet catches light at grazing angles
			vm.rim = .22
			vm.rim_tint = .7
			vm.roughness_texture = null
			vm.roughness = .85
			return vm
		"m_plate": return std("m_plate", 1.0, Color(.7, .72, .8), .8, .36)
		"t_mossrock_m": return std("t_mossrock", .35)
		"t_snow_m": return std("t_snow", 1.0, Color(1, 1, 1.05))
		"bark_oak": return bark("n_bark", Color(.55, .46, .38), 0.35)
		"bark_pine": return bark("n_pine", Color(.5, .42, .36), 0.35)
		"bark_dead": return bark("n_willow", Color(.34, .3, .3), 0.5)
		"bark_palm": return bark("n_pine", Color(.7, .6, .46), 0.2)
		"far_bark": return flora(null, Color(.1, .08, .07), {"tint_amount": .6})
		"leaf_pine": return leaf("pine", Color(.42, .46, .4))
		"leaf_oak": return leaf("leaf", Color(.46, .5, .4))
		"leaf_cypress": return leaf("leaf", Color(.2, .28, .2), .5)
		"leaf_palm": return leaf("olive", Color(.6, .75, .4), .3)
		"leaf_olive": return leaf("olive", Color(.5, .55, .42), .35)
		"leaf_willow": return leaf("willow", Color(.5, .55, .4))
		"leaf_blossom": return leaf("blossom", Color(1, .9, .95), 0.0)
		"leaf_red": return leaf("redleaf", Color(1, .8, .7), 0.55)
		"leaf_solid": return solid(Color(.05, .14, .06), .9)
		"far_leaf": return flora(null, Color(.11, .13, .1), {"tint_amount": 1.0})
		"far_pine": return flora(null, Color(.07, .09, .08), {"tint_amount": 1.0})
		"far_cypress": return flora(null, Color(.05, .08, .05), {"tint_amount": .4})
		"far_blossom": return flora(null, Color(.8, .5, .62), {"tint_amount": 0.0})
		"far_red": return flora(null, Color(.5, .15, .06), {"tint_amount": .4})
		"mush_stem": return flora(null, Color(.8, .78, .66), {"tint_amount": 0.0})
		"mush_cap": return flora(null, Color.WHITE, {"tint_amount": 0.0, "roughness": .35})
		"mush_red": return solid(Color(.9, .08, .06), .35)
		"mush_orange": return solid(Color(.95, .5, .06), .35)
		"mush_blue": return solid(Color(.1, .2, .9), .35)
		"mush_pink": return solid(Color(.9, .25, .6), .35)
		"mush_glow": return flora(null, Color(.5, .3, .6), {"tint_amount": 0.0, "glow": 1.5, "glow_col": Vector3(.5, .3, 1.0)})
		"apple": return flora(null, Color(.8, .05, .04), {"tint_amount": 0.0, "roughness": .3})
		"apple_red": return solid(Color(.7, .05, .03), .3)
		"fruit_orange": return solid(Color(.95, .5, .05), .4)
		"fruit_green": return solid(Color(.4, .7, .1), .4)
		"rock_a": return flora(pbr("t_mossrock").a, Color(.85, .85, .85), {"normal_tex": pbr("t_mossrock").n, "use_normal": 1.0, "tint_amount": .55, "uv_scale": .6})
		"rock_dark": return flora(pbr("t_darkrock").a, Color(.5, .5, .55), {"normal_tex": pbr("t_darkrock").n, "use_normal": 1.0, "tint_amount": .3, "uv_scale": .6})
		"crystal": return _crystal(1.0)
		"opal_pillar": return _crystal(2.2)
		# metals
		"gold": return solid(Color(1, .72, .22), .28, 1.0)
		"brass": return solid(Color(.85, .62, .22), .32, 1.0)
		"iron": return solid(Color(.22, .22, .24), .55, .8)
		"iron_black": return solid(Color(.05, .05, .06), .5, .7)
		"iron_glossy": return solid(Color.WHITE, .22, .6)
		"steel": return solid(Color(.75, .78, .85), .2, 1.0)
		"bone": return solid(Color(.85, .8, .68), .7)
		"egg": return solid(Color(.75, .68, .55), .5)
		"gourd": return solid(Color(.75, .3, .04), .6)
		"paper": return solid(Color(.82, .78, .66), .9)
		"plate": return solid(Color(.92, .92, .9), .2)
		"bottle": return solid(Color(.05, .12, .05), .15)
		"car_red": return solid(Color(.4, .03, .03), .2, .3)
		"car_black": return solid(Color(.02, .02, .025), .2, .3)
		"car_blue": return solid(Color(.05, .1, .3), .2, .3)
		"jar_green": return solid(Color(.2, .6, .2), .15, 0.0, .3)
		"jar_blue": return solid(Color(.15, .3, .8), .15, 0.0, .3)
		"jar_amber": return solid(Color(.8, .45, .08), .15, 0.0, .3)
		"shield_red": return solid(Color(.55, .08, .06), .6)
		"shield_cream": return solid(Color(.85, .78, .6), .6)
		"awning_red": return pat(1, Color(.75, .1, .08), Color(.9, .75, .55))
		"awning_cream": return pat(0, Color(.92, .84, .66))
		"awning_teal": return pat(1, Color(.08, .5, .5), Color(.9, .8, .6))
		# flowers as solid puffs
		"flower_red": return solid(Color(.85, .05, .05), .6)
		"flower_pink": return solid(Color(.95, .5, .68), .6)
		"flower_white": return solid(Color(.95, .95, .9), .6)
		"flower_yellow": return solid(Color(.95, .78, .15), .6)
		"flower_violet": return solid(Color(.55, .3, .85), .6)
		"flower_blue": return solid(Color(.2, .35, .9), .6)
		"rose_pink": return solid(Color(.85, .22, .42), .55)
		"rose_red": return solid(Color(.7, .05, .12), .55)
		"veg_red": return solid(Color(.85, .1, .1), .4)
		"veg_orange": return solid(Color(.95, .5, .05), .4)
		"veg_green": return solid(Color(.2, .8, .3), .4)
		"veg_purple": return solid(Color(.6, .2, .9), .4)
		# glowing things
		"window_warm": return glow(Color(1, .66, .22), 2.4)
		"window_red": return glow(Color(1, .12, .08), 2.6)
		"window_blue": return glow(Color(.25, .4, 1), 2.2)
		"window_teal": return glow(Color(.2, 1, .8), 2.0)
		"window_violet": return glow(Color(.65, .2, 1), 2.6)
		"window_dark": return solid(Color(.03, .04, .06), .3)
		"window_grid": return pat(8, Color(.5, .75, 1))
		"glow_gold": return glow(Color(1, .72, .28), 3.0)
		"glow_amber": return glow(Color(1, .55, .12), 4.0)
		"glow_blue": return glow(Color(.3, .5, 1), 3.0)
		"glow_teal": return glow(Color(.3, 1, .8), 3.0)
		"glow_violet": return glow(Color(.7, .3, 1), 3.0)
		"glow_green": return glow(Color(.2, 1, .3), 2.4)
		"glow_red": return glow(Color(1, .15, .1), 2.4)
		"glow_yellow": return glow(Color(1, .9, .2), 2.4)
		"glow_magenta": return glow(Color(1, .15, .8), 2.6)
		"potion_green": return glow(Color(.3, 1, .35), 2.2)
		"star_glow": return glow(Color(1, .48, .08), 3.0)
		"bulb": return glow(Color(1, .86, .5), 4.0)
		"deck_ring": return glow(Color(1, .9, .1), 3.0)
		"book_glow": return glow(Color(.2, 1, .7), 2.6)
		"glass_orange": return glow(Color(1, .4, .08), 3.0)
		"blood_glow": return glow(Color(.7, .02, .03), 1.4)
		"blood_pool": return solid(Color(.32, .01, .02), .08, .3)
		"clock_face": return pat(5, Color.WHITE)
		"stained_glass": return pat(6, Color.WHITE)
		"carpet": return pat(3, Color(.45, .05, .06), Color(.1, .12, .35), Color(.85, .65, .3))
		"painting": return pat(4, Color.WHITE)
		"star_road": return pat(9, Color(.1, .12, .75), Color(.4, .6, 1), Color(1, .75, .95))
		"star_water": return pat(9, Color(.12, .1, .7), Color(.5, .4, 1), Color(1, .6, .95))
		"sail_stripes": return pat(1, Color(.72, .1, .08), Color(.9, .84, .7), Color.WHITE, {"wind": .8})
		"sail_cream": return pat(0, Color(.9, .84, .7), Color.BLACK, Color.WHITE, {"wind": .8})
		"sail_grey": return pat(0, Color(.72, .74, .78), Color.BLACK, Color.WHITE, {"wind": .8})
		"sail_fleur": return pat(2, Color(.93, .87, .72), Color(.16, .24, .55), Color.WHITE, {"wind": .8})
		"banner_red": return banner(Color(.7, .06, .08))
		"banner_blue": return banner(Color(.1, .15, .5))
		"banner_gold": return banner(Color(.85, .62, .12), Color(.3, .05, .05))
		"banner_black": return banner(Color(.04, .04, .06), Color(.3, .3, .35))
		"banner_roman": return banner(Color(.72, .05, .06), Color(.95, .78, .3))
		"banner_viking": return banner(Color(.65, .12, .08), Color(.88, .8, .65))
		"banner_victorian": return banner(Color(.5, .06, .1), Color(.9, .7, .28), 2)
		"banner_deco": return banner(Color(.55, .08, .1), Color(.95, .78, .35))
		"banner_blue_fleur": return banner(Color(.1, .18, .5), Color(.95, .78, .35), 2)
		"waterfall": return fx(0, Color(.9, .97, 1), Color(.4, .6, .75), .85)
		"waterfall_blue": return fx(0, Color(.45, .55, 1), Color(.05, .1, .7), .9)
		"foam_pool": return fx(1, Color(.9, .95, 1), Color.BLACK, .7)
		"water_pool": return _pool(Color(.2, .55, .7))
		"water_pool_teal": return _pool(Color(.15, .6, .62))
		"wet_street": return _pool(Color(.02, .02, .03), .35)
		"stew": return fx(2, Color(.95, .5, .1), Color(.5, .18, .03))
		"brew_blue": return fx(3, Color(.75, .85, 1), Color(.1, .15, .9))
		"portal_floor": return fx(3, Color(.9, .9, 1), Color(.1, .15, .7))
		"lava_wall": return fx(4, Color(1, .3, .05), Color(.45, .02, .02))
		"monolith_glow": return fx(5, Color(.85, .95, 1), Color(.1, .3, 1))
		"glass_roof": return fx(6, Color(.6, .8, .9), Color.BLACK, .22)
	push_warning("unknown material " + n)
	var fallback := StandardMaterial3D.new()
	fallback.albedo_color = Color(1, 0, 1)
	return fallback

## Blued and polished plate: hammered dents and fine scratches from a detail normal map.
static func _armour(c: Color, metal: float, rough: float, dents := true) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.vertex_color_use_as_albedo = true
	m.metallic = metal
	m.roughness = rough
	m.metallic_specular = .6
	if dents:
		m.normal_enabled = true
		m.normal_texture = load("res://assets/textures/detail/plate_n.png")
		m.normal_scale = .7
		m.albedo_texture = load("res://assets/textures/detail/plate_a.png")
		m.uv1_scale = Vector3(1.5, 1.5, 1)
	return m

static func _uv(n: String) -> float:
	return 1.0

static func _pool(c: Color, a := 0.85) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(c.r, c.g, c.b, a)
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.roughness = 0.05
	m.metallic = 0.2
	return m

static func _crystal(strength: float) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/crystal.gdshader")
	m.set_shader_parameter("strength", strength)
	return m
