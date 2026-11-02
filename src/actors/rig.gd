class_name Rig
extends RefCounted
## Code driven animation over the shared humanoid skeleton. A pose is a dictionary of bone name to
## euler degrees. Bones chase their target quaternion, which makes every transition blend for free.
## At rest all bones are axis aligned, character faces +Z, left arm points +X.

const A := {"armL": Vector3(0, 0, -80), "armR": Vector3(0, 0, 80)}

static func _p(extra: Dictionary) -> Dictionary:
	var d := A.duplicate()
	d.merge(extra, true)
	return d

## Static or looping poses. "hip" is a hips height offset in metres.
static var POSES := {
	"idle": _p({"foreL": Vector3(0, -12, 0), "foreR": Vector3(0, 12, 0)}),
	"guard": _p({"armL": Vector3(-30, 0, -55), "armR": Vector3(-30, 0, 55), "foreL": Vector3(0, -70, 0), "foreR": Vector3(0, 70, 0), "head": Vector3(14, 0, 0)}),
	"stand_staff": _p({"armR": Vector3(-30, 0, 70), "foreR": Vector3(0, 60, 0)}),
	"walk_hold": {},
	"sit": _p({"hip": -.45, "thighL": Vector3(-85, 0, 6), "thighR": Vector3(-85, 0, -6), "shinL": Vector3(80, 0, 0), "shinR": Vector3(80, 0, 0), "foreL": Vector3(0, -40, 0), "foreR": Vector3(0, 40, 0), "spine": Vector3(-6, 0, 0)}),
	"sit_low": _p({"hip": -.74, "thighL": Vector3(-105, 0, 12), "thighR": Vector3(-105, 0, -12), "shinL": Vector3(105, 0, 0), "shinR": Vector3(105, 0, 0), "foreL": Vector3(0, -50, 0), "foreR": Vector3(0, 50, 0), "spine": Vector3(14, 0, 0)}),
	"sit_table": _p({"hip": -.45, "thighL": Vector3(-85, 0, 4), "thighR": Vector3(-85, 0, -4), "shinL": Vector3(80, 0, 0), "shinR": Vector3(80, 0, 0), "armL": Vector3(-50, 0, -60), "armR": Vector3(-50, 0, 60), "foreL": Vector3(0, -40, 0), "foreR": Vector3(0, 40, 0)}),
	"sit_sword": _p({"hip": -.45, "thighL": Vector3(-85, 0, 16), "thighR": Vector3(-85, 0, -16), "shinL": Vector3(80, 0, 0), "shinR": Vector3(80, 0, 0), "chest": Vector3(22, 0, 0), "armL": Vector3(-55, 0, -38), "armR": Vector3(-55, 0, 38), "foreL": Vector3(0, -40, 0), "foreR": Vector3(0, 40, 0), "head": Vector3(26, 0, 0)}),
	"sit_wave": _p({"hip": -.4, "thighL": Vector3(-70, 0, 26), "thighR": Vector3(-70, 0, -26), "shinL": Vector3(40, 0, 0), "shinR": Vector3(40, 0, 0), "armR": Vector3(-20, 0, -30), "foreR": Vector3(0, 30, 0)}),
	"kneel": _p({"hip": -.5, "thighL": Vector3(-90, 0, 0), "thighR": Vector3(10, 0, 0), "shinL": Vector3(90, 0, 0), "shinR": Vector3(90, 0, 0), "head": Vector3(16, 0, 0)}),
	"kneel_sword": _p({"hip": -.48, "thighL": Vector3(-90, 0, 0), "thighR": Vector3(10, 0, 0), "shinL": Vector3(90, 0, 0), "shinR": Vector3(90, 0, 0), "armL": Vector3(-40, 0, -46), "armR": Vector3(-40, 0, 46), "foreL": Vector3(0, -60, 0), "foreR": Vector3(0, 60, 0), "head": Vector3(30, 0, 0), "chest": Vector3(12, 0, 0)}),
	"kneel_pray": _p({"hip": -.5, "thighL": Vector3(-90, 0, 0), "thighR": Vector3(-90, 0, 0), "shinL": Vector3(90, 0, 0), "shinR": Vector3(90, 0, 0), "armL": Vector3(-50, 0, -50), "armR": Vector3(-50, 0, 50), "foreL": Vector3(0, -90, 0), "foreR": Vector3(0, 90, 0), "head": Vector3(18, 0, 0)}),
	"lie": _p({"hip": -.76, "spine": Vector3(-78, 0, 0), "thighL": Vector3(-82, 0, 6), "thighR": Vector3(-82, 0, -6), "armL": Vector3(0, 0, -30), "armR": Vector3(0, 0, 30), "head": Vector3(10, 0, 0)}),
	"read": _p({"hip": -.45, "thighL": Vector3(-85, 0, 5), "thighR": Vector3(-85, 0, -5), "shinL": Vector3(80, 0, 0), "shinR": Vector3(80, 0, 0), "armL": Vector3(-40, 0, -52), "armR": Vector3(-40, 0, 52), "foreL": Vector3(0, -80, 0), "foreR": Vector3(0, 80, 0), "head": Vector3(22, 0, 0)}),
	"lute": _p({"armL": Vector3(-30, -30, -50), "foreL": Vector3(0, -70, 0), "armR": Vector3(-40, 20, 60), "foreR": Vector3(0, 60, 0)}),
	"cast": _p({"armR": Vector3(-20, 0, -5), "foreR": Vector3(0, 20, 0), "armL": Vector3(-60, 0, -40), "foreL": Vector3(0, -30, 0), "head": Vector3(-8, 0, 0)}),
	"cast_up": _p({"armL": Vector3(-20, 0, 40), "armR": Vector3(-20, 0, -40), "head": Vector3(-20, 0, 0), "spine": Vector3(-8, 0, 0)}),
	"preach": _p({"armR": Vector3(-10, 0, -10), "foreR": Vector3(0, 10, 0), "armL": Vector3(-30, 0, -70), "foreL": Vector3(0, -70, 0)}),
	"stir": _p({"armL": Vector3(-30, 0, -50), "foreL": Vector3(0, -80, 0), "armR": Vector3(-30, 0, 50), "foreR": Vector3(0, 80, 0), "spine": Vector3(14, 0, 0)}),
	"dj": _p({"armL": Vector3(-50, 0, -45), "armR": Vector3(-50, 0, 45), "foreL": Vector3(0, -55, 0), "foreR": Vector3(0, 55, 0), "chest": Vector3(14, 0, 0), "head": Vector3(10, 0, 0)}),
	"sip": _p({"armR": Vector3(-65, 0, 40), "foreR": Vector3(0, 115, 0)}),
	"float": _p({"armL": Vector3(-10, 0, -55), "armR": Vector3(-10, 0, 55)}),
	"duel": _p({"armR": Vector3(-70, 0, 20), "foreR": Vector3(0, 30, 0), "armL": Vector3(-20, 0, -60), "thighL": Vector3(-30, 0, 4), "thighR": Vector3(20, 0, -4), "shinL": Vector3(30, 0, 0), "shinR": Vector3(14, 0, 0), "hip": -.08, "spine": Vector3(12, 0, 0)}),
	"rider_idle": _p({"hip": .0, "thighL": Vector3(-60, 0, 28), "thighR": Vector3(-60, 0, -28), "shinL": Vector3(60, 0, 0), "shinR": Vector3(60, 0, 0), "armL": Vector3(-45, 0, -60), "armR": Vector3(-45, 0, 60), "foreL": Vector3(0, -40, 0), "foreR": Vector3(0, 40, 0)}),
	"rider_sword": _p({"hip": .0, "thighL": Vector3(-60, 0, 28), "thighR": Vector3(-60, 0, -28), "shinL": Vector3(60, 0, 0), "shinR": Vector3(60, 0, 0), "armL": Vector3(-45, 0, -60), "foreL": Vector3(0, -40, 0), "armR": Vector3(0, 0, -10), "foreR": Vector3(0, 10, 0)}),
	"rock_chair": _p({"hip": -.42, "thighL": Vector3(-82, 0, 6), "thighR": Vector3(-82, 0, -6), "shinL": Vector3(75, 0, 0), "shinR": Vector3(75, 0, 0), "armR": Vector3(-50, 0, 55), "foreR": Vector3(0, 95, 0), "foreL": Vector3(0, -30, 0), "spine": Vector3(-10, 0, 0)}),
	"lie_beast": {"hip": -.9},
	"strut": {},
	"dance": {},
}

## Timed clips: [time, pose] keys.
static var CLIPS := {
	"attack1": {"len": .42, "keys": [[0.0, _p({"armR": Vector3(-140, 40, 60), "foreR": Vector3(0, 50, 0), "spine": Vector3(0, 30, 0), "chest": Vector3(0, 20, 0)})],
		[.2, _p({"armR": Vector3(-30, -80, 40), "foreR": Vector3(0, 20, 0), "spine": Vector3(8, -30, 0), "chest": Vector3(0, -25, 0)})],
		[.42, _p({"armR": Vector3(-20, -50, 60), "foreR": Vector3(0, 40, 0)})]]},
	"attack2": {"len": .42, "keys": [[0.0, _p({"armR": Vector3(-60, -90, 30), "foreR": Vector3(0, 40, 0), "spine": Vector3(0, -32, 0), "chest": Vector3(0, -20, 0)})],
		[.2, _p({"armR": Vector3(-50, 70, 30), "foreR": Vector3(0, 12, 0), "spine": Vector3(0, 34, 0), "chest": Vector3(0, 22, 0)})],
		[.42, _p({"armR": Vector3(-30, 30, 60), "foreR": Vector3(0, 40, 0)})]]},
	"attack3": {"len": .6, "keys": [[0.0, _p({"armR": Vector3(-175, 0, 20), "armL": Vector3(-170, 0, -20), "foreR": Vector3(0, 30, 0), "foreL": Vector3(0, -30, 0), "spine": Vector3(-20, 0, 0), "hip": .06})],
		[.3, _p({"armR": Vector3(-40, 0, 20), "armL": Vector3(-40, 0, -20), "spine": Vector3(32, 0, 0), "hip": -.2, "foreR": Vector3(0, 8, 0), "foreL": Vector3(0, -8, 0), "thighL": Vector3(-50, 0, 0), "shinL": Vector3(60, 0, 0), "thighR": Vector3(24, 0, 0), "shinR": Vector3(24, 0, 0)})],
		[.6, _p({"armR": Vector3(-30, 0, 50), "foreR": Vector3(0, 40, 0)})]]},
	"block": {"len": .3, "hold": true, "keys": [[0.0, _p({"armL": Vector3(-70, 30, -30), "foreL": Vector3(0, -80, 0), "armR": Vector3(-40, -30, 50), "foreR": Vector3(0, 90, 0), "hip": -.08, "spine": Vector3(10, 0, 0)})]]},
	"cast_bolt": {"len": .5, "keys": [[0.0, _p({"armL": Vector3(-70, 0, -30), "foreL": Vector3(0, -40, 0)})], [.15, _p({"armL": Vector3(-95, 0, -5), "foreL": Vector3(0, -5, 0), "spine": Vector3(0, -24, 0)})], [.5, _p({"armL": Vector3(-30, 0, -60)})]]},
	"hit": {"len": .3, "keys": [[0.0, _p({"spine": Vector3(-16, 0, 0), "chest": Vector3(-10, 0, 0), "head": Vector3(-16, 0, 0)})], [.3, _p({})]]},
	"death": {"len": 1.1, "hold": true, "keys": [[0.0, _p({"spine": Vector3(-20, 0, 0)})], [.5, _p({"hip": -.5, "thighL": Vector3(-80, 0, 0), "thighR": Vector3(-60, 0, 0), "shinL": Vector3(90, 0, 0), "shinR": Vector3(80, 0, 0), "spine": Vector3(26, 0, 0)})], [1.1, POSES.lie]]},
	"roll": {"len": .55, "keys": [[0.0, _p({"hip": -.6, "spine": Vector3(50, 0, 0), "chest": Vector3(40, 0, 0), "head": Vector3(30, 0, 0), "thighL": Vector3(-120, 0, 0), "thighR": Vector3(-100, 0, 0), "shinL": Vector3(120, 0, 0), "shinR": Vector3(120, 0, 0), "armL": Vector3(-90, 0, -60), "armR": Vector3(-90, 0, 60)})], [.55, _p({"hip": -.2})]]},
	"interact": {"len": .5, "keys": [[0.0, _p({"armR": Vector3(-70, 0, 60), "foreR": Vector3(0, 20, 0)})], [.5, _p({})]]},
}

var skel: Skeleton3D
var idx := {}                 # bone name -> index
var rest_hip := Vector3.ZERO
var cur := {}                 # bone -> Quaternion
var pose_name := "idle"
var clip := ""
var clip_t := 0.0
var clip_done := true
var speed := 0.0              # m/s for locomotion
var phase := 0.0
var air := 0                  # 0 ground, 1 rising, 2 falling
var hip_y := 0.0
var rate := 13.0
var t := 0.0
var look_yaw := 0.0
var cape_v := 0.0
var lean := 0.0
var carry_right := false      # keep the sword arm posed while running

func _init(s: Skeleton3D) -> void:
	skel = s
	for i in s.get_bone_count():
		idx[s.get_bone_name(i)] = i
		cur[s.get_bone_name(i)] = Quaternion.IDENTITY
	if idx.has("hips"):
		rest_hip = s.get_bone_rest(idx.hips).origin
	t = randf() * 10.0

func set_pose(n: String) -> void:
	pose_name = n

func play(n: String) -> void:
	clip = n
	clip_t = 0.0
	clip_done = false

func _q(v: Vector3) -> Quaternion:
	return Quaternion.from_euler(v * (PI / 180.0))

func _sample_clip(dt: float) -> Dictionary:
	var c: Dictionary = CLIPS[clip]
	clip_t += dt
	if clip_t >= c.len:
		if c.get("hold", false):
			clip_t = c.len
		else:
			clip = ""
			clip_done = true
			return {}
	var keys: Array = c["keys"]
	var a: Array = keys[0]
	for k in keys:
		if k[0] <= clip_t:
			a = k
	return a[1]

func _locomotion(dt: float) -> Dictionary:
	var run: float = clampf(speed / 8.0, 0.0, 1.3)
	phase += dt * (3.0 + speed * 1.45)
	var s := sin(phase)
	var c := cos(phase)
	var sw: float = 16.0 + run * 40.0
	var kn: float = 22.0 + run * 62.0
	var bob: float = abs(c) * (0.02 + run * 0.05)
	var p := {
		"armL": Vector3(s * (10.0 + run * 40.0), 0, -80 + run * 10.0), "armR": Vector3(-s * (10.0 + run * 40.0), 0, 80 - run * 10.0),
		"foreL": Vector3(0, -18 - run * 62.0, 0), "foreR": Vector3(0, 18 + run * 62.0, 0),
		"thighL": Vector3(-s * sw - run * 8.0, 0, 0), "thighR": Vector3(s * sw - run * 8.0, 0, 0),
		"shinL": Vector3(max(0.0, s) * kn + run * 12.0, 0, 0), "shinR": Vector3(max(0.0, -s) * kn + run * 12.0, 0, 0),
		"footL": Vector3(-max(0.0, s) * 20.0, 0, 0), "footR": Vector3(-max(0.0, -s) * 20.0, 0, 0),
		"spine": Vector3(run * 12.0, s * 6.0 * run, 0), "chest": Vector3(run * 4.0, -s * 9.0 * run, 0), "head": Vector3(-run * 8.0, 0, 0),
		"hip": -bob,
	}
	return p

func _air_pose() -> Dictionary:
	if air == 1:
		return {"armL": Vector3(-60, 0, -55), "armR": Vector3(20, 0, 55), "foreL": Vector3(0, -30, 0), "foreR": Vector3(0, 30, 0),
			"thighL": Vector3(-64, 0, 0), "thighR": Vector3(22, 0, 0), "shinL": Vector3(80, 0, 0), "shinR": Vector3(44, 0, 0), "spine": Vector3(4, 0, 0)}
	return {"armL": Vector3(-20, 0, -30), "armR": Vector3(10, 0, 30), "foreL": Vector3(0, -24, 0), "foreR": Vector3(0, 24, 0),
		"thighL": Vector3(-30, 0, 0), "thighR": Vector3(14, 0, 0), "shinL": Vector3(40, 0, 0), "shinR": Vector3(60, 0, 0), "spine": Vector3(-4, 0, 0)}

func _ambient(p: Dictionary, name: String, tt: float) -> Dictionary:
	match name:
		"dance":
			var b := sin(tt * 7.5)
			return {"hip": -abs(b) * .08, "armL": Vector3(-60 + b * 50, 0, -90 + b * 30), "armR": Vector3(-60 - b * 50, 0, 90 + b * 30), "foreL": Vector3(0, -60, 0), "foreR": Vector3(0, 60, 0),
				"spine": Vector3(0, b * 14, b * 8), "head": Vector3(b * 16, 0, 0), "thighL": Vector3(-30 - b * 22, 0, 0), "shinL": Vector3(40 + b * 20, 0, 0), "thighR": Vector3(-30 + b * 22, 0, 0), "shinR": Vector3(40 - b * 20, 0, 0)}
		"strut":
			phase += 0.05
			return {"armL": Vector3(sin(tt * 3.2) * 34, 0, -78), "armR": Vector3(-sin(tt * 3.2) * 34, 0, 78), "thighL": Vector3(-sin(tt * 3.2) * 28, 0, 0), "thighR": Vector3(sin(tt * 3.2) * 28, 0, 0), "shinL": Vector3(max(0.0, sin(tt * 3.2)) * 40, 0, 0), "shinR": Vector3(max(0.0, -sin(tt * 3.2)) * 40, 0, 0), "chest": Vector3(0, sin(tt * 3.2) * 10, 0)}
		"walk_hold":
			var s := sin(tt * 2.6)
			return {"armL": Vector3(s * 12, 0, -80), "armR": Vector3(-s * 12, 0, 80), "thighL": Vector3(-s * 16, 0, 0), "thighR": Vector3(s * 16, 0, 0), "shinL": Vector3(max(0.0, s) * 24, 0, 0), "shinR": Vector3(max(0.0, -s) * 24, 0, 0)}
		"lute":
			var o := p.duplicate()
			o["foreR"] = Vector3(0, 60 + sin(tt * 10.0) * 14, 0)
			o["head"] = Vector3(sin(tt * 1.3) * 5, sin(tt * .7) * 8, 0)
			return o
		"stir":
			var o := p.duplicate()
			o["armR"] = Vector3(-30 + sin(tt * 2.2) * 18, cos(tt * 2.2) * 18, 50)
			return o
		"dj":
			var o := p.duplicate()
			o["head"] = Vector3(10 + sin(tt * 7.5) * 12, 0, 0)
			o["foreL"] = Vector3(0, -55 + sin(tt * 7.5) * 16, 0)
			o["foreR"] = Vector3(0, 55 + cos(tt * 5.0) * 16, 0)
			return o
		"sit_wave":
			var o := p.duplicate()
			o["foreR"] = Vector3(0, 30 + sin(tt * 6.0) * 30, 0)
			return o
		"rock_chair":
			var o := p.duplicate()
			o["spine"] = Vector3(-10 + sin(tt * 1.4) * 4, 0, 0)
			return o
		"preach":
			var o := p.duplicate()
			o["head"] = Vector3(sin(tt * .6) * 6, sin(tt * .4) * 10, 0)
			return o
		"sip":
			var o := p.duplicate()
			o["foreR"] = Vector3(0, 100 + sin(tt * .9) * 24, 0)
			o["head"] = Vector3(-6 + sin(tt * .9) * 8, 0, 0)
			return o
	var o2 := p.duplicate()
	var br := sin(tt * 1.6)
	o2["chest"] = (o2.get("chest", Vector3.ZERO) as Vector3) + Vector3(br * 1.6, 0, 0)
	o2["head"] = (o2.get("head", Vector3.ZERO) as Vector3) + Vector3(0, sin(tt * .5) * 5, 0)
	return o2

func update(dt: float) -> void:
	t += dt
	var pose: Dictionary
	var hand: Dictionary = {}
	if clip != "":
		pose = _sample_clip(dt)
		if clip == "":
			pose = {}
	if clip == "":
		if air != 0:
			pose = _air_pose()
		elif speed > 0.3:
			pose = _locomotion(dt)
		else:
			pose = _ambient(POSES.get(pose_name, POSES.idle), pose_name, t)
	var k := 1.0 - exp(-dt * rate)
	for b in idx:
		var target: Vector3 = pose.get(b, Vector3.ZERO)
		var q := _q(target)
		var c: Quaternion = cur[b]
		c = c.slerp(q, k)
		cur[b] = c
		skel.set_bone_pose_rotation(idx[b], c)
	if idx.has("hips"):
		hip_y = lerpf(hip_y, float(pose.get("hip", 0.0)), k)
		skel.set_bone_pose_position(idx.hips, rest_hip + Vector3(0, hip_y, 0))
	if idx.has("cape1"):
		# cape lags behind movement
		cape_v = lerpf(cape_v, clampf(speed * 7.0, 0.0, 70.0) + (30.0 if air == 2 else 0.0), k * 0.4)
		var w := sin(t * 2.2) * (4.0 + speed)
		skel.set_bone_pose_rotation(idx.cape1, _q(Vector3(-cape_v * .5 - w * .5, 0, 0)))
		skel.set_bone_pose_rotation(idx.cape2, _q(Vector3(-cape_v * .3 + w, 0, sin(t * 1.3) * 3)))
		skel.set_bone_pose_rotation(idx.cape3, _q(Vector3(-cape_v * .2 + w * 1.2, 0, sin(t * 1.7) * 4)))
