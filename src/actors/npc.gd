class_name Npc
extends Node3D
## A figure placed in the world: tableaux from the screenshots, and everyone you can talk to.

const QUAD_MODELS := ["horse", "horse_black", "horse_chrome", "deer", "beast"]
const RIDERS := {
	"rider_black": ["horse_black", "hood_black"],
	"rider_red": ["horse", "knight_red_cape"],
	"rider_chrome": ["horse_chrome", "knight_sentinel"],
	"deer_rider": ["deer", "elf_lady"],
}

var npc_id := ""
var def: Dictionary = {}
var visual: ActorVisual
var mount: ActorVisual
var anim := "idle"
var skip := 0
var talk_prompt := ""

func setup(d: Dictionary) -> Npc:
	npc_id = d.get("npc", "")
	if npc_id != "":
		def = Game.content.npcs.get(npc_id, {})
	anim = d.a
	rotation_degrees.y = float(d.r)
	var model: String = d.m
	if RIDERS.has(model):
		var pair: Array = RIDERS[model]
		mount = ActorVisual.new().setup(pair[0])
		add_child(mount)
		visual = ActorVisual.new().setup(pair[1])
		visual.position = Vector3(0, .62, -.1)
		add_child(visual)
		if visual.rig:
			visual.rig.set_pose("rider_sword" if anim == "rider_sword" else "rider_idle")
		if anim == "rider_sword" and visual.skel:
			visual.attach_prop("handR", "greatsword")
		_quad_stand(mount)
	else:
		visual = ActorVisual.new().setup(model)
		add_child(visual)
		if visual.rig and visual.rig.idx.has("hips"):
			visual.rig.set_pose(anim)
		if anim in ["guard", "kneel_sword", "sit_sword", "stand_staff"]:
			visual.point_props_down()
		if anim == "float":
			visual.position.y = .3
		if model in QUAD_MODELS:
			_quad_stand(visual, anim == "lie_beast")
	return self

func _quad_stand(v: ActorVisual, lying := false) -> void:
	if v.rig == null:
		return
	if lying:
		v.position.y = -.75
		for b in ["flL", "flR", "blL", "blR"]:
			v.skel.set_bone_pose_rotation(v.rig.idx[b], Quaternion(Vector3.RIGHT, -1.2))
		for b in ["fkL", "fkR", "bkL", "bkR"]:
			v.skel.set_bone_pose_rotation(v.rig.idx[b], Quaternion(Vector3.RIGHT, 2.2))

func _process(dt: float) -> void:
	var p: Node3D = Game.player
	if p == null or visual == null or visual.rig == null or not visual.rig.idx.has("hips"):
		return
	var d := global_position.distance_squared_to(p.global_position)
	if d > 8100.0:
		return
	var step := 1 if d < 1600.0 else 3
	skip += 1
	if skip % step == 0:
		visual.rig.update(dt * step)

func prompt() -> String:
	return def.get("name", "")
