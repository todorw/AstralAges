extends Node
## Music with crossfades, sound effects, ambient beds. All audio is synthesised by tools/bake/bake_audio.mjs.

const POOL := 10
var players: Array[AudioStreamPlayer] = []
var next := 0
var music_a: AudioStreamPlayer
var music_b: AudioStreamPlayer
var cur_track := ""
var streams := {}
var step_flip := false
var music_ready := false

func _ready() -> void:
	if "--script" in OS.get_cmdline_args():
		return
	process_mode = Node.PROCESS_MODE_ALWAYS
	for i in POOL:
		var p := AudioStreamPlayer.new()
		add_child(p)
		players.append(p)
	music_a = AudioStreamPlayer.new()
	music_b = AudioStreamPlayer.new()
	add_child(music_a)
	add_child(music_b)

func _stream(n: String) -> AudioStream:
	if not streams.has(n):
		var path := "res://assets/audio/%s.wav" % n
		streams[n] = load(path) if ResourceLoader.exists(path) else null
	return streams[n]

func sfx(n: String, pitch := 1.0) -> void:
	var s := _stream("sfx_" + n)
	if s == null:
		return
	var p := players[next]
	next = (next + 1) % POOL
	p.stream = s
	p.pitch_scale = pitch * randf_range(.97, 1.03)
	p.volume_db = linear_to_db(max(Game.vol_sfx, .0001))
	p.play()

func footstep(region: Dictionary) -> void:
	step_flip = not step_flip
	sfx("step", 1.0 if step_flip else 1.08)

func music(track: String) -> void:
	if track == cur_track:
		return
	cur_track = track
	var s := _stream("mus_" + track)
	if s == null:
		return
	var old := music_a
	music_a = music_b
	music_b = old
	music_a.stream = s
	music_a.volume_db = -60.0
	music_a.play()
	var vol := linear_to_db(max(Game.vol_music, .0001)) - 6.0
	var tw := create_tween()
	tw.tween_property(music_a, "volume_db", vol, 2.5)
	tw.parallel().tween_property(music_b, "volume_db", -60.0, 2.5)
	tw.tween_callback(music_b.stop)

func update_volume() -> void:
	if music_a and music_a.playing:
		music_a.volume_db = linear_to_db(max(Game.vol_music, .0001)) - 6.0
