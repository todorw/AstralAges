# Packs the terrain PBR maps into compressed mipmapped layers, assembled into Texture2DArrays at startup.
# Run: godot --headless --path . --script tools/build_arrays.gd
extends SceneTree

const LAYERS := ["t_grass","t_forest","t_leaves","t_dirt","t_beach","t_desert","t_snow","t_rock","t_darkrock",
	"t_mossrock","t_cobble","t_paving","t_redstone","t_moon","t_burnt","t_mud","t_cracked","t_gravel"]
const SIZE := 1024

func _init() -> void:
	var albedo: Array[Image] = []
	var normal: Array[Image] = []
	for n in LAYERS:
		var dir := "res://assets/textures/pbr/%s/" % n
		# designed textures (png) take precedence over the photographed ones (jpg)
		var ext := ".png" if FileAccess.file_exists(dir + "albedo.png") else ".jpg"
		var a := Image.load_from_file(dir + "albedo" + ext)
		var r := Image.load_from_file(dir + "rough" + ext)
		var nm := Image.load_from_file(dir + "normal" + ext)
		for img in [a, r, nm]:
			img.convert(Image.FORMAT_RGBA8)
			if img.get_width() != SIZE or img.get_height() != SIZE:
				img.resize(SIZE, SIZE, Image.INTERPOLATE_LANCZOS)
		# albedo.a = roughness, keeps it a single BC3 fetch
		var pa := a.get_data()
		var pr := r.get_data()
		for i in range(0, pa.size(), 4):
			pa[i + 3] = pr[i + 1]
		var combo := Image.create_from_data(SIZE, SIZE, false, Image.FORMAT_RGBA8, pa)
		combo.generate_mipmaps()
		combo.compress(Image.COMPRESS_S3TC, Image.COMPRESS_SOURCE_SRGB)
		albedo.append(combo)
		nm.convert(Image.FORMAT_RG8)
		nm.generate_mipmaps(true)
		nm.compress(Image.COMPRESS_S3TC, Image.COMPRESS_SOURCE_NORMAL)
		normal.append(nm)
		print("packed ", n)
	for i in LAYERS.size():
		ResourceSaver.save(albedo[i], "res://assets/textures/terrain/a%02d.res" % i, ResourceSaver.FLAG_COMPRESS)
		ResourceSaver.save(normal[i], "res://assets/textures/terrain/n%02d.res" % i, ResourceSaver.FLAG_COMPRESS)
	print("done")
	quit()
