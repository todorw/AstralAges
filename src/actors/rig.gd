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
	"attack1": {"len": .5, "keys": [[0.0, _p({"armR": Vector3(-120, 30, 60), "foreR": Vector3(0, 50, 0), "spine": Vector3(0, 22, 0), "chest": Vector3(0, 16, 0), "hips": Vector3(0, 10, 0)})],
		[.13, _p({"armR": Vector3(-145, 45, 60), "foreR": Vector3(0, 60, 0), "spine": Vector3(-4, 34, 0), "chest": Vector3(0, 24, 0), "hips": Vector3(0, 16, 0), "thighR": Vector3(14, 0, 0), "thighL": Vector3(-18, 0, 0), "shinL": Vector3(14, 0, 0), "hip": -.04})],
		[.22, _p({"armR": Vector3(-30, -85, 40), "foreR": Vector3(0, 18, 0), "spine": Vector3(10, -34, 0), "chest": Vector3(0, -28, 0), "hips": Vector3(0, -14, 0), "thighR": Vector3(-20, 0, 0), "thighL": Vector3(16, 0, 0), "shinR": Vector3(18, 0, 0), "hip": -.1})],
		[.5, _p({"armR": Vector3(-25, -45, 62), "foreR": Vector3(0, 40, 0), "spine": Vector3(4, -8, 0)})]]},
	"attack2": {"len": .5, "keys": [[0.0, _p({"armR": Vector3(-50, -80, 30), "foreR": Vector3(0, 35, 0), "spine": Vector3(0, -26, 0), "chest": Vector3(0, -16, 0), "hips": Vector3(0, -10, 0)})],
		[.12, _p({"armR": Vector3(-60, -100, 28), "foreR": Vector3(0, 45, 0), "spine": Vector3(-4, -36, 0), "chest": Vector3(0, -24, 0), "hips": Vector3(0, -16, 0), "hip": -.04})],
		[.21, _p({"armR": Vector3(-55, 75, 30), "foreR": Vector3(0, 10, 0), "spine": Vector3(10, 36, 0), "chest": Vector3(0, 26, 0), "hips": Vector3(0, 14, 0), "thighL": Vector3(-22, 0, 0), "shinL": Vector3(18, 0, 0), "thighR": Vector3(14, 0, 0), "hip": -.1})],
		[.5, _p({"armR": Vector3(-30, 30, 60), "foreR": Vector3(0, 40, 0), "spine": Vector3(4, 8, 0)})]]},
	"attack3": {"len": .68, "keys": [[0.0, _p({"armR": Vector3(-150, 0, 30), "armL": Vector3(-140, 0, -30), "foreR": Vector3(0, 40, 0), "foreL": Vector3(0, -40, 0), "spine": Vector3(-10, 0, 0)})],
		[.2, _p({"armR": Vector3(-178, 0, 18), "armL": Vector3(-172, 0, -18), "foreR": Vector3(0, 30, 0), "foreL": Vector3(0, -30, 0), "spine": Vector3(-24, 0, 0), "head": Vector3(-10, 0, 0), "hip": .07})],
		[.32, _p({"armR": Vector3(-40, 0, 20), "armL": Vector3(-40, 0, -20), "spine": Vector3(34, 0, 0), "hip": -.24, "foreR": Vector3(0, 8, 0), "foreL": Vector3(0, -8, 0), "thighL": Vector3(-55, 0, 0), "shinL": Vector3(65, 0, 0), "thighR": Vector3(26, 0, 0), "shinR": Vector3(26, 0, 0)})],
		[.46, _p({"armR": Vector3(-38, 0, 22), "armL": Vector3(-38, 0, -22), "spine": Vector3(30, 0, 0), "hip": -.22, "thighL": Vector3(-50, 0, 0), "shinL": Vector3(60, 0, 0), "thighR": Vector3(22, 0, 0), "shinR": Vector3(22, 0, 0)})],
		[.68, _p({"armR": Vector3(-30, 0, 50), "foreR": Vector3(0, 40, 0)})]]},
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
var cape_a := Vector3.ZERO      # swing of cape1..3 in degrees, positive is back
var cape_w := Vector3.ZERO      # and how fast each is swinging
var cape_s := 0.0               # sideways sway, degrees
var cape_sw := 0.0
var turn := 0.0                 # body yaw rate in rad/s, set by the owner: the cape swings out of turns
var lean := 0.0
var carry_right := false      # a weapon in the right hand: that arm swings less
var arm_swing := 1.0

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
	# blend between the keys either side of now, eased, so a swing accelerates into the blow
	var keys: Array = c["keys"]
	var a: Array = keys[0]
	var b: Array = keys[0]
	for k in keys:
		if k[0] <= clip_t:
			a = k
			b = k
		elif b == a:
			b = k
	if b == a:
		return a[1]
	var u := clampf((clip_t - float(a[0])) / max(float(b[0]) - float(a[0]), .001), 0.0, 1.0)
	u = u * u * (3.0 - 2.0 * u)
	var out := {}
	var pa: Dictionary = a[1]
	var pb: Dictionary = b[1]
	for key in pa.keys() + pb.keys():
		if out.has(key):
			continue
		if key == "hip":
			out[key] = lerpf(float(pa.get(key, 0.0)), float(pb.get(key, 0.0)), u)
		else:
			out[key] = (pa.get(key, Vector3.ZERO) as Vector3).lerp(pb.get(key, Vector3.ZERO), u)
	return out

## Walk and run. The cycle advances with distance covered, never with time, so feet stay planted
## at any speed. Hips twist with the stride, the chest counter-rotates, the body leans into a run.
func _locomotion(dt: float) -> Dictionary:
	var run: float = clampf((speed - 2.2) / 3.4, 0.0, 1.0)
	var stride: float = lerpf(1.45, 2.35, run)          # metres per full cycle, two steps
	phase += dt * speed / stride * TAU
	var s := sin(phase)
	var c := cos(phase)
	var A: float = lerpf(26.0, 46.0, run)               # thigh swing
	var K: float = lerpf(50.0, 92.0, run)               # knee fold on the leg swinging through
	var lift_l: float = max(0.0, c)
	var lift_r: float = max(0.0, -c)
	var lean: float = lerpf(3.0, 13.0, run)
	var arm: float = lerpf(14.0, 40.0, run) * arm_swing
	var p := {
		"thighL": Vector3(-A * s - 3.0, 0, 0), "thighR": Vector3(A * s - 3.0, 0, 0),
		"shinL": Vector3(6.0 + K * lift_l * lift_l, 0, 0), "shinR": Vector3(6.0 + K * lift_r * lift_r, 0, 0),
		"footL": Vector3(-14.0 * max(0.0, -s) + 8.0 * lift_l, 0, 0), "footR": Vector3(-14.0 * max(0.0, s) + 8.0 * lift_r, 0, 0),
		"hips": Vector3(0, A * .2 * s, 2.0 * c),
		"spine": Vector3(lean, -A * .14 * s, -1.6 * c), "chest": Vector3(lean * .25, -A * .2 * s, 0), "head": Vector3(-lean * .7, A * .1 * s, 0),
		"armL": Vector3(arm * s, 0, -78 + run * 8.0), "armR": Vector3(-arm * s * (.45 if carry_right else 1.0), 0, 78 - run * 8.0),
		"foreL": Vector3(0, -16 - run * 58.0 - 10.0 * max(0.0, s), 0), "foreR": Vector3(0, 16 + run * 58.0 + 10.0 * max(0.0, -s), 0),
		"hip": -lerpf(.025, .06, run) * s * s - run * .03,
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
	var k := 1.0 - exp(-dt * (32.0 if clip != "" else rate))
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
		_cape(dt)

## The cloak: three bones on springs. Positive X swings a hanging bone back, away from the body.
## It streams back with speed, flies up when falling, swings out of turns and settles when he stops,
## and never swings further forward than the legs allow.
func _cape(dt: float) -> void:
	var drag: float = clampf(speed * 4.6, 0.0, 44.0) + (34.0 if air == 2 else (-4.0 if air == 1 else 0.0))
	var want := Vector3(drag * .5, drag * .32, drag * .26)
	for i in 3:
		# slightly underdamped: the cloth trails, overshoots a touch and settles
		var stiff: float = [60.0, 85.0, 110.0][i]
		var acc: float = (want[i] - cape_a[i]) * stiff - cape_w[i] * 2.0 * sqrt(stiff) * .55
		cape_w[i] += acc * dt
		cape_a[i] += cape_w[i] * dt
	for i in [1, 2]:
		if cape_a[i] < -3.0:
			cape_a[i] = -3.0
			cape_w[i] = maxf(cape_w[i], 0.0)
	var side_want := clampf(turn * 8.0, -18.0, 18.0)
	cape_sw += ((side_want - cape_s) * 40.0 - cape_sw * 7.0) * dt
	cape_s += cape_sw * dt
	# a ripple travelling down the cloth, livelier at speed
	var amp := 2.0 + speed * .7
	var a1: float = cape_a.x + sin(t * 2.4) * amp * .3
	var floor1 := _cape_floor()
	if a1 < floor1:
		a1 = floor1
		cape_a.x = maxf(cape_a.x, floor1)
		cape_w.x = maxf(cape_w.x, 0.0)
	skel.set_bone_pose_rotation(idx.cape1, _q(Vector3(a1, 0, cape_s * .5)))
	skel.set_bone_pose_rotation(idx.cape2, _q(Vector3(cape_a.y + sin(t * 2.4 - 1.1) * amp, 0, cape_s * .3 + sin(t * 1.3) * 2.0)))
	skel.set_bone_pose_rotation(idx.cape3, _q(Vector3(cape_a.z + sin(t * 2.4 - 2.2) * amp * 1.3, 0, cape_s * .2 + sin(t * 1.7) * 3.0)))

## The least back-swing (degrees) cape1 needs for the cloth to pass behind both legs as they are
## posed right now: knees and ankles in the side plane of the hips, padded for the armour.
func _cape_floor() -> float:
	if not idx.has("thighL"):
		return -90.0
	# leaning the torso forward carries the cape's anchor forward but tips the cloth back
	var lean: float = (cur.spine as Quaternion).get_euler().x + (cur.chest as Quaternion).get_euler().x
	var pivot := Vector2(1.12 + .34 * cos(lean) + .14 * sin(lean), .34 * sin(lean) - .14 * cos(lean))
	var need := -PI
	for sd in ["L", "R"]:
		var a: float = (cur["thigh" + sd] as Quaternion).get_euler().x
		var kf: float = (cur["shin" + sd] as Quaternion).get_euler().x
		var knee := Vector2(.95 - .43 * cos(a), -.43 * sin(a))
		var ankle := knee + Vector2(-.43 * cos(a + kf), -.43 * sin(a + kf))
		for q: Vector2 in [knee, (knee + ankle) * .5, ankle]:
			var dy := pivot.x - q.x
			if dy < .1 or dy > 1.3:
				continue
			need = maxf(need, atan2(pivot.y - q.y + .13, dy))
	# the cloth already hangs about 8 degrees back from its anchor
	return rad_to_deg(need - lean) - 8.0
