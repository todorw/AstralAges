class_name ActorVisual
extends Node3D
## A character model with its rig, hand props and material. Used by NPCs, enemies and the hero.

const HAND_PROPS := {
	"reaper_red": {"handL": "lute"}, "wizard_blue": {"handR": "staff"}, "knight_silver": {"handR": "sword"}, "knight_black": {"handR": "sword"},
	"knight_dark": {"handR": "greatsword"}, "knight_gold": {"handR": "greatsword"}, "knight_pink": {"handR": "greatsword"}, "knight_white": {"handR": "greatsword"},
	"knight_bluecape": {"handR": "greatsword"}, "knight_thorn": {"handR": "greatsword"}, "knight_titan": {"handR": "greatsword"}, "knight_sentinel": {"handR": "greatsword"},
	"knight_angel": {"handR": "greatsword"}, "knight_cross": {"handR": "greatsword"}, "knight_hero": {"handR": "sword"}, "knight_reader": {"handL": "book"},
	"gnome_elder": {"handR": "pipe"}, "hood_teal": {"handR": "staff"}, "reaper_blue": {"handL": "book"}, "toad_priest": {"handL": "staff"}, "elf_sage": {"handR": "staff"},
	"skull_wizard": {"handR": "cup"}, "goblin_cook": {"handR": "mallet"}, "demon_chef": {"handR": "ladle"}, "gnome_eyes": {"handR": "ladle"},
	"reaper_black": {"handR": "staff"}, "knight_red_cape": {"handR": "sword"}, "black_regent": {"handR": "greatsword"},
}

## Characters that wear another model: the Reader of File_036 is the same hooded, horned knight as you.
const ALIAS := {"knight_reader": "knight_hero"}

static var scenes := {}
static var mat_cache: ShaderMaterial
static var prop_meshes := {}

var rig: Rig
var skel: Skeleton3D
var mesh: MeshInstance3D
var mat: ShaderMaterial
var overlay: ShaderMaterial
var model := ""

static func _base_mat() -> ShaderMaterial:
	if mat_cache == null:
		mat_cache = ShaderMaterial.new()
		mat_cache.shader = load("res://shaders/character.gdshader")
		mat_cache.set_shader_parameter("noise_tex", Game.tex_noise)
	return mat_cache

static func _prop(n: String) -> Mesh:
	if prop_meshes.is_empty():
		var s: Node = (load("res://assets/models/chars/props.glb") as PackedScene).instantiate()
		for c in s.get_children():
			if c is MeshInstance3D:
				var m: Mesh = c.mesh
				for i in m.get_surface_count():
					var src := m.surface_get_material(i)
					m.surface_set_material(i, _prop_mat(src.resource_name if src else ""))
				prop_meshes[String(c.name)] = m
		s.free()
	return prop_meshes.get(n)

static func _prop_mat(n: String) -> Material:
	match n:
		"prop_steel": return Mats.get_mat("hero_blade")
		"prop_gold": return Mats.get_mat("hero_gold")
		"prop_eye": return Mats.glow(Color(.4, .7, 1), 4.0)
		"prop_leather": return Mats.solid(Color(.2, .12, .08), .6)
		"prop_wood": return Mats.solid(Color(.28, .18, .1), .7)
		"prop_white": return Mats.solid(Color(.95, .95, .98), .4)
		"prop_book": return Mats.solid(Color(.25, .1, .06), .6)
		"prop_page": return Mats.glow(Color(1, .86, .5), 1.6)
		"prop_orb": return Mats.glow(Color(.4, .6, 1), 3.0)
	return Mats.solid(Color.WHITE)

func setup(model_name: String, unique_mat := false) -> ActorVisual:
	model = model_name
	if not scenes.has(model):
		scenes[model] = load("res://assets/models/chars/%s.glb" % ALIAS.get(model, model))
	var inst: Node = (scenes[model] as PackedScene).instantiate()
	add_child(inst)
	skel = inst.find_child("Skeleton3D", true, false)
	mesh = _find_mesh(inst)
	var modelled := false
	if mesh and mesh.mesh and mesh.mesh.get_surface_count() > 0:
		var first := mesh.mesh.surface_get_material(0)
		modelled = first != null and first.resource_name.begins_with("hero_")
	if modelled:
		# hard-surface models carry real materials per surface; flashes go on an overlay
		var mm: Mesh = mesh.mesh
		for i in mm.get_surface_count():
			mesh.set_surface_override_material(i, Mats.get_mat(mm.surface_get_material(i).resource_name))
		overlay = ShaderMaterial.new()
		overlay.shader = load("res://shaders/flash_overlay.gdshader")
		mesh.material_overlay = overlay
		mesh.extra_cull_margin = 1.5
	else:
		if unique_mat:
			mat = _base_mat().duplicate()
		else:
			mat = _base_mat()
		if mesh:
			mesh.material_override = mat
			mesh.extra_cull_margin = 1.5
	if skel:
		rig = Rig.new(skel)
	if HAND_PROPS.has(model) and skel:
		var hp: Dictionary = HAND_PROPS[model]
		for bone in hp:
			attach_prop(bone, hp[bone])
	return self

## Swords rest point down, planted in front, for guards and kneelers.
func point_props_down() -> void:
	if skel == null:
		return
	for a in skel.get_children():
		if a is BoneAttachment3D:
			for mi in a.get_children():
				if mi is MeshInstance3D:
					mi.rotation_degrees.x += 180.0

## Fades a dying character: sculpted ones dissolve, modelled ones sink into the ground.
func fade_out(t: float) -> void:
	if mat:
		mat.set_shader_parameter("dissolve", t)
	else:
		position.y = -t * 2.2

## Red hit flash, for sculpted and modelled characters alike.
func flash(v: float) -> void:
	if mat:
		mat.set_shader_parameter("hit_flash", v)
	elif overlay:
		overlay.set_shader_parameter("flash", v)

func attach_prop(bone: String, prop: String) -> MeshInstance3D:
	var a := BoneAttachment3D.new()
	a.bone_name = bone
	skel.add_child(a)
	var mi := MeshInstance3D.new()
	mi.mesh = _prop(prop)
	# hand rest pose points along the arm: blade comes out of the fist, perpendicular to the forearm
	var sd := -1.0 if bone == "handR" else 1.0
	mi.position = Vector3(sd * 0.06, -0.02, 0.02)
	# blade leaves the fist pointing forward and down, the way a sword hangs from a resting hand
	mi.rotation_degrees = Vector3(90, -40.0 * sd * -1.0, 0) if prop.contains("sword") else Vector3(90, 0, 0)
	if prop == "book":
		mi.rotation_degrees = Vector3(0, 0, 0)
	if prop == "lute":
		mi.position = Vector3(-0.3, -0.05, 0.1)
		mi.rotation_degrees = Vector3(0, 0, 70)
	a.add_child(mi)
	return mi

## Four-legged gait for mounts and deer.
func rig_quad_gallop(dt: float, spd: float) -> void:
	if rig == null:
		return
	rig.phase += dt * (2.0 + spd * .9)
	var a := sin(rig.phase) * clampf(spd * .12, 0.0, .9)
	var b := sin(rig.phase + 1.2) * clampf(spd * .12, 0.0, .9)
	skel.set_bone_pose_rotation(rig.idx.flL, Quaternion(Vector3.RIGHT, a))
	skel.set_bone_pose_rotation(rig.idx.flR, Quaternion(Vector3.RIGHT, b))
	skel.set_bone_pose_rotation(rig.idx.blL, Quaternion(Vector3.RIGHT, -a))
	skel.set_bone_pose_rotation(rig.idx.blR, Quaternion(Vector3.RIGHT, -b))
	skel.set_bone_pose_rotation(rig.idx.fkL, Quaternion(Vector3.RIGHT, max(0.0, a)))
	skel.set_bone_pose_rotation(rig.idx.fkR, Quaternion(Vector3.RIGHT, max(0.0, b)))

func _find_mesh(n: Node) -> MeshInstance3D:
	for c in n.get_children():
		if c is MeshInstance3D:
			return c
		var f := _find_mesh(c)
		if f:
			return f
	return null
