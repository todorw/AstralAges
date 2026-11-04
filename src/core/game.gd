extends Node
## Global state: world data, baked maps, the player's progress, saving.

signal vision_found(id: String)
signal toast(text: String, color: Color)
signal stats_changed
signal quest_changed

const HALF := 3072.0
const CELL := 3.0
const HMAP := 2048
const SAVE_PATH := "user://astral_ages.save"
const SETTINGS_PATH := "user://settings.cfg"

var world: Dictionary
var content: Dictionary
var heights: PackedFloat32Array
var region_map: PackedByteArray
var tex_height: ImageTexture
var tex_normal: ImageTexture
var tex_splat: ImageTexture
var tex_tint: ImageTexture
var tex_flower: ImageTexture
var tex_water: ImageTexture
var tex_noise: Texture2D

## Graphics preset: 0 low, 1 medium, 2 high, 3 ultra
var quality := 1
var mouse_sens := 1.0
var vol_music := 0.7
var vol_sfx := 0.9
var fov := 66.0
var vsync := true
var fullscreen := false
var show_fps := false
var invert_y := false
var render_scale := 0.0      # 0 = follow the quality preset
var retro := true             # crisp low resolution pixels, the early-2000s look

## Fog of war for the map: 128 x 128 cells over the island, lit as you walk
const EXPLORE_N := 128
var explored_img: Image
var explored_tex: ImageTexture
const QUALITY := {
	"grass": [0.3, 0.6, 1.0, 1.5],
	"flora": [0.6, 0.85, 1.0, 1.0],
}

# ---- progress ----
var player: Node3D
var main: Node
var enemies: Array = []
var level := 1
var xp := 0
var gold := 50
var skill_points := 0
var skills := {"str": 0, "vit": 0, "arc": 0}
var hp := 100.0
var mana := 60.0
var stamina := 100.0
var inventory := {"potion": 3, "ether": 1}
var equip := {"weapon": "sword_iron", "armor": "armor_leather", "ring": ""}
var owned := {"sword_iron": true, "armor_leather": true}
var abilities := {"double_jump": false, "air_dash": false, "glide": false, "moon_step": false, "horse": false}
var visions := {}             # id -> true
var waystones := {}           # landmark id -> true
var quests := {}              # id -> "active" / "done"
var relics := {}              # quest id -> true
var sigils := {}              # family -> true
var bosses_dead := {}
var chests := {}
var talked := {}
var play_time := 0.0
var spawn_point := Vector3.ZERO

func quality_scale(key: String) -> float:
	return QUALITY[key][quality]

func _enter_tree() -> void:
	if "--script" in OS.get_cmdline_args():
		return    # build tools run with autoloads but need none of this
	RenderingServer.global_shader_parameter_add("g_time", RenderingServer.GLOBAL_VAR_TYPE_FLOAT, 0.0)
	RenderingServer.global_shader_parameter_add("g_player", RenderingServer.GLOBAL_VAR_TYPE_VEC3, Vector3.ZERO)
	load_settings()
	explored_img = Image.create(EXPLORE_N, EXPLORE_N, false, Image.FORMAT_L8)
	explored_tex = ImageTexture.create_from_image(explored_img)
	world = JSON.parse_string(FileAccess.get_file_as_string("res://assets/world/world.json"))
	content = JSON.parse_string(FileAccess.get_file_as_string("res://assets/world/content.json"))
	var hb := FileAccess.get_file_as_bytes("res://assets/world/height.bin")
	heights = hb.to_float32_array()
	region_map = FileAccess.get_file_as_bytes("res://assets/world/region.bin")
	tex_height = ImageTexture.create_from_image(Image.create_from_data(HMAP, HMAP, false, Image.FORMAT_RF, hb))
	tex_normal = _rgba("normal.bin", HMAP)
	tex_splat = _rgba("splat.bin", HMAP)
	tex_tint = _rgba("tint.bin", 1024)
	tex_flower = _rgba("flower.bin", 1024)
	tex_water = _rgba("water.bin", 512)
	tex_noise = load("res://assets/textures/noise.png")

func _rgba(f: String, size: int) -> ImageTexture:
	var b := FileAccess.get_file_as_bytes("res://assets/world/" + f)
	return ImageTexture.create_from_image(Image.create_from_data(size, size, false, Image.FORMAT_RGBA8, b))

var _t := 0.0
func _process(d: float) -> void:
	if _stop_until > 0 and Time.get_ticks_msec() >= _stop_until:
		_stop_until = 0
		Engine.time_scale = 1.0
	_t += d
	play_time += d
	RenderingServer.global_shader_parameter_set("g_time", _t)

## Terrain height at a world position, matches the rendered surface.
func height_at(x: float, z: float) -> float:
	var fx := clampf((x + HALF) / CELL - 0.5, 0.0, HMAP - 1.001)
	var fz := clampf((z + HALF) / CELL - 0.5, 0.0, HMAP - 1.001)
	var i := int(fx)
	var j := int(fz)
	var u := fx - i
	var v := fz - j
	var a := heights[j * HMAP + i]
	var b := heights[j * HMAP + i + 1]
	var c := heights[(j + 1) * HMAP + i]
	var d := heights[(j + 1) * HMAP + i + 1]
	return lerpf(lerpf(a, b, u), lerpf(c, d, u), v)

func region_index_at(x: float, z: float) -> int:
	var i := clampi(int((x + HALF) / CELL), 0, HMAP - 1)
	var j := clampi(int((z + HALF) / CELL), 0, HMAP - 1)
	return region_map[j * HMAP + i]

func region_at(x: float, z: float) -> Dictionary:
	return world.regions[region_index_at(x, z)]

func sky_at(x: float, z: float) -> String:
	for s in world.skyZones:
		var dx: float = x - s.x
		var dz: float = z - s.z
		if dx * dx + dz * dz < float(s.r) * float(s.r):
			return s.sky
	return region_at(x, z).sky

func water_level_at(x: float, z: float) -> float:
	var lv := 0.0
	for l in world.lakes:
		var dx: float = x - l.x
		var dz: float = z - l.z
		if dx * dx + dz * dz < float(l.r) * float(l.r) * 1.2:
			lv = max(lv, float(l.level))
	return lv

func landmark(id: String) -> Dictionary:
	for l in world.landmarks:
		if l.id == id:
			return l
	return {}

# ---- hit-stop ----
var _stop_until := 0
func hitstop(seconds: float) -> void:
	Engine.time_scale = 0.06
	_stop_until = Time.get_ticks_msec() + int(seconds * 1000.0)

# ---- exploration ----
func _cell(p: Vector3) -> Vector2i:
	return Vector2i(clampi(int((p.x + HALF) / 6144.0 * EXPLORE_N), 0, EXPLORE_N - 1), clampi(int((p.z + HALF) / 6144.0 * EXPLORE_N), 0, EXPLORE_N - 1))

func is_explored(p: Vector3) -> bool:
	var c := _cell(p)
	return explored_img.get_pixel(c.x, c.y).r > .3

## Light up the fog in a soft circle around a point. Returns true when anything changed.
func explore(p: Vector3, radius := 300.0) -> bool:
	var c := _cell(p)
	var r := radius / 6144.0 * EXPLORE_N
	var changed := false
	for j in range(c.y - int(r) - 1, c.y + int(r) + 2):
		for i in range(c.x - int(r) - 1, c.x + int(r) + 2):
			if i < 0 or j < 0 or i >= EXPLORE_N or j >= EXPLORE_N:
				continue
			var v := clampf(1.2 - Vector2(i - c.x, j - c.y).length() / r, 0.0, 1.0)
			var old := explored_img.get_pixel(i, j).r
			if v > old + .02:
				explored_img.set_pixel(i, j, Color(v, v, v))
				changed = true
	if changed:
		explored_tex.update(explored_img)
	return changed

## Where an active quest wants you to go, for the compass and the map.
func quest_target(q: String):
	var lm := ""
	match q:
		"main_atlas": lm = "hollow_arena"
		"main_sun": lm = "rage_castle"
		"side_dj": lm = "chef_kitchen"
		"side_rotunda": lm = "flame_knight"
		"main_sigils":
			for pair in [["regent", "regent_throne"], ["thorn", "thorn_court"], ["starwyrm", "wyrm_peak"], ["wyvern", "wyvern_nest"]]:
				if not bosses_dead.has(pair[0]):
					lm = pair[1]
					break
	if lm != "":
		var l := landmark(lm)
		return Vector3(l.x, l.y, l.z)
	for c in content.courses:
		if c.id == q:
			var l := landmark(c.landmark)
			return Vector3(float(l.x) + float(c.ox), float(l.y), float(l.z) + float(c.oz))
	return null

# ---- derived stats ----
func item(id: String) -> Dictionary:
	return content.items.get(id, {})

func max_hp() -> float:
	var v: float = 100.0 + (level - 1) * 14.0 + skills.vit * 18.0
	if equip.ring != "":
		v += float(item(equip.ring).get("hp", 0))
	return v

func max_mana() -> float:
	var v: float = 60.0 + (level - 1) * 5.0 + skills.arc * 12.0
	if equip.ring != "":
		v += float(item(equip.ring).get("mana", 0))
	return v

func max_stamina() -> float:
	return 100.0 + skills.vit * 6.0

func attack_power() -> float:
	var v: float = 6.0 + level * 1.4 + skills.str * 3.5 + float(item(equip.weapon).get("atk", 0))
	if equip.ring != "":
		v += float(item(equip.ring).get("atk", 0))
	return v

func magic_power() -> float:
	return 10.0 + level * 1.6 + skills.arc * 4.5

func defense() -> float:
	return float(item(equip.armor).get("def", 0)) + level * .4

func xp_needed() -> int:
	return int(90 * pow(float(level), 1.55))

func add_xp(n: int) -> void:
	xp += n
	while xp >= xp_needed():
		xp -= xp_needed()
		level += 1
		skill_points += 2
		hp = max_hp()
		mana = max_mana()
		toast.emit("LEVEL %d" % level, Color(1, .85, .3))
		Audio.sfx("levelup")
	stats_changed.emit()

func add_gold(n: int) -> void:
	gold += n
	stats_changed.emit()

func add_item(id: String, n := 1) -> void:
	inventory[id] = int(inventory.get(id, 0)) + n

func unlock(ability: String) -> void:
	if abilities.get(ability, false):
		return
	abilities[ability] = true
	var names := {"double_jump": "DOUBLE JUMP", "air_dash": "AIR DASH", "glide": "CAPE GLIDE", "moon_step": "MOON STEP (triple jump)", "horse": "HORSE WHISTLE"}
	toast.emit("ABILITY UNLOCKED: " + names.get(ability, ability), Color(.5, .8, 1))
	Audio.sfx("levelup")

# ---- visions ----
func find_vision(id: String) -> void:
	if visions.has(id):
		return
	visions[id] = true
	add_xp(25)
	Audio.sfx("vision")
	vision_found.emit(id)
	if id == "IMG_9532":
		mana = max_mana() * .2
		stats_changed.emit()
	save_game()

# ---- quests ----
func start_quest(id: String) -> void:
	if quests.has(id):
		return
	quests[id] = "active"
	var q: Dictionary = content.quests[id]
	toast.emit("New quest: " + q.title, Color(.9, .9, .6))
	Audio.sfx("quest")
	quest_changed.emit()

func finish_quest(id: String) -> void:
	if quests.get(id, "") == "done":
		return
	quests[id] = "done"
	var q: Dictionary = content.quests[id]
	toast.emit("Quest complete: " + q.title, Color(1, .85, .3))
	Audio.sfx("quest")
	add_xp(int(q.get("xp", 0)))
	add_gold(int(q.get("gold", 0)))
	if q.has("reward_ability"):
		unlock(q.reward_ability)
	if q.has("next"):
		start_quest(q.next)
	quest_changed.emit()
	save_game()

func on_boss_dead(id: String) -> void:
	bosses_dead[id] = true
	var b: Dictionary = content.bosses[id]
	add_xp(int(b.xp))
	add_gold(int(b.xp) / 2)
	if b.has("sigil"):
		sigils[b.sigil] = true
		toast.emit("SIGIL OF THE %s FANTASY" % String(b.sigil).to_upper(), Color(.8, .6, 1))
		if sigils.size() >= 4 and quests.get("main_sigils", "") == "active":
			finish_quest("main_sigils")
	for qid in quests.keys():
		var q: Dictionary = content.quests[qid]
		if quests[qid] == "active" and q.get("boss", "") == id:
			finish_quest(qid)
	if b.has("vision"):
		find_vision(b.vision)
	if id == "ragesun":
		main.call_deferred("show_ending")
	save_game()

func on_relic(qid: String) -> void:
	relics[qid] = true
	if not quests.has(qid):
		start_quest(qid)
	finish_quest(qid)

# ---- save / load ----
func save_game() -> void:
	if player == null:
		return
	var data := {
		"level": level, "xp": xp, "gold": gold, "skill_points": skill_points, "skills": skills, "hp": hp, "mana": mana,
		"inventory": inventory, "equip": equip, "owned": owned, "abilities": abilities, "visions": visions, "waystones": waystones,
		"quests": quests, "relics": relics, "sigils": sigils, "bosses_dead": bosses_dead, "chests": chests, "talked": talked, "play_time": play_time,
		"pos": [player.global_position.x, player.global_position.y, player.global_position.z],
		"explored": Marshalls.raw_to_base64(explored_img.get_data()),
	}
	var f := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(data))

func has_save() -> bool:
	return FileAccess.file_exists(SAVE_PATH)

func load_game() -> bool:
	if not has_save():
		return false
	var d = JSON.parse_string(FileAccess.get_file_as_string(SAVE_PATH))
	if typeof(d) != TYPE_DICTIONARY:
		return false
	level = int(d.level)
	xp = int(d.xp)
	gold = int(d.gold)
	skill_points = int(d.skill_points)
	skills = d.skills
	hp = float(d.hp)
	mana = float(d.mana)
	inventory = d.inventory
	equip = d.equip
	owned = d.owned
	abilities = d.abilities
	visions = d.visions
	waystones = d.waystones
	quests = d.quests
	relics = d.relics
	sigils = d.sigils
	bosses_dead = d.bosses_dead
	chests = d.chests
	talked = d.talked
	play_time = float(d.play_time)
	spawn_point = Vector3(d.pos[0], d.pos[1], d.pos[2])
	if d.has("explored"):
		explored_img.set_data(EXPLORE_N, EXPLORE_N, false, Image.FORMAT_L8, Marshalls.base64_to_raw(d.explored))
		explored_tex.update(explored_img)
	return true

func reset_progress() -> void:
	level = 1
	xp = 0
	gold = 50
	skill_points = 0
	skills = {"str": 0, "vit": 0, "arc": 0}
	equip = {"weapon": "sword_iron", "armor": "armor_leather", "ring": ""}
	hp = max_hp()
	mana = max_mana()
	stamina = 100.0
	inventory = {"potion": 3, "ether": 1}
	owned = {"sword_iron": true, "armor_leather": true}
	abilities = {"double_jump": false, "air_dash": false, "glide": false, "moon_step": false, "horse": false}
	visions = {}
	waystones = {}
	quests = {}
	relics = {}
	sigils = {}
	bosses_dead = {}
	chests = {}
	talked = {}
	play_time = 0.0
	explored_img.fill(Color.BLACK)
	explored_tex.update(explored_img)

func save_settings() -> void:
	var c := ConfigFile.new()
	c.set_value("gfx", "quality", quality)
	c.set_value("input", "sens", mouse_sens)
	c.set_value("audio", "music", vol_music)
	c.set_value("audio", "sfx", vol_sfx)
	for k in ["fov", "vsync", "fullscreen", "show_fps", "invert_y", "render_scale", "retro"]:
		c.set_value("display", k, get(k))
	c.save(SETTINGS_PATH)

func load_settings() -> void:
	var c := ConfigFile.new()
	if c.load(SETTINGS_PATH) == OK:
		quality = c.get_value("gfx", "quality", quality)
		mouse_sens = c.get_value("input", "sens", 1.0)
		vol_music = c.get_value("audio", "music", 0.7)
		vol_sfx = c.get_value("audio", "sfx", 0.9)
		for k in ["fov", "vsync", "fullscreen", "show_fps", "invert_y", "render_scale", "retro"]:
			set(k, c.get_value("display", k, get(k)))
