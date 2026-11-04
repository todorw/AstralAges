class_name MapView
extends Control
## The world map: a painted chart you can drag and zoom. Unexplored land stays under fog.
## Waystones you have touched can be clicked to travel.

signal travel(at: Vector3)

const WORLD := 6144.0

var img: TextureRect
var marks: Control
var zoom := 1.0
var center := Vector2(.5, .5)       # map uv at the middle of the view
var dragging := false
var drag_moved := 0.0
var hover := {}
var fog_mat: ShaderMaterial

func _ready() -> void:
	clip_contents = true
	mouse_filter = Control.MOUSE_FILTER_STOP
	var bg := ColorRect.new()
	bg.color = Color(.07, .1, .16)
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(bg)
	img = TextureRect.new()
	img.texture = UITheme.tex("map_art")
	img.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	img.mouse_filter = Control.MOUSE_FILTER_IGNORE
	fog_mat = ShaderMaterial.new()
	fog_mat.shader = load("res://shaders/map_fog.gdshader")
	fog_mat.set_shader_parameter("explored", Game.explored_tex)
	img.material = fog_mat
	add_child(img)
	marks = Control.new()
	marks.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	marks.mouse_filter = Control.MOUSE_FILTER_IGNORE
	marks.draw.connect(_draw_marks)
	add_child(marks)
	if Game.player:
		center = _uv(Game.player.global_position)
		zoom = 2.2
	resized.connect(_layout)
	_layout()

func _uv(p: Vector3) -> Vector2:
	return Vector2((p.x + WORLD * .5) / WORLD, (p.z + WORLD * .5) / WORLD)

func _side() -> float:
	return min(size.x, size.y) * zoom

func _to_screen(uv: Vector2) -> Vector2:
	return size * .5 + (uv - center) * _side()

func _layout() -> void:
	var s := _side()
	img.size = Vector2(s, s)
	img.position = size * .5 - center * s
	marks.queue_redraw()

func _gui_input(e: InputEvent) -> void:
	if e is InputEventMouseButton:
		if e.button_index == MOUSE_BUTTON_WHEEL_UP or e.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			var before: Vector2 = center + (e.position - size * .5) / _side()
			zoom = clampf(zoom * (1.18 if e.button_index == MOUSE_BUTTON_WHEEL_UP else 1.0 / 1.18), 1.0, 7.0)
			center = before - (e.position - size * .5) / _side()
			_clamp()
			_layout()
		elif e.button_index == MOUSE_BUTTON_LEFT:
			if e.pressed:
				dragging = true
				drag_moved = 0.0
			else:
				dragging = false
				if drag_moved < 5.0 and hover.get("kind", "") == "stone" and hover.known:
					travel.emit(hover.pos)
	elif e is InputEventMouseMotion:
		if dragging:
			center -= e.relative / _side()
			drag_moved += e.relative.length()
			_clamp()
			_layout()
		_update_hover(e.position)

func _clamp() -> void:
	var half := .5 / zoom
	center = center.clamp(Vector2(half, half) * .6, Vector2.ONE - Vector2(half, half) * .6)

func _update_hover(at: Vector2) -> void:
	var best := {}
	var bd := 18.0
	for m in _markers():
		var d: float = _to_screen(_uv(m.pos)).distance_to(at)
		if d < bd:
			bd = d
			best = m
	if best != hover:
		hover = best
		marks.queue_redraw()
	mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND if hover.get("kind", "") == "stone" and hover.get("known", false) else Control.CURSOR_DRAG

func _markers() -> Array:
	var out := []
	var main = Game.main
	for s in main.populate.stones:
		if Game.waystones.has(s.id) or Game.is_explored(s.pos):
			out.append({"kind": "stone", "pos": s.pos, "name": s.name, "known": Game.waystones.has(s.id)})
	for b in main.populate.bosses:
		if not Game.bosses_dead.has(b.id) and Game.is_explored(b.pos):
			out.append({"kind": "boss", "pos": b.pos, "name": String(Game.content.bosses[b.id].name).capitalize(), "known": false})
	for q in Game.quests:
		if Game.quests[q] == "active":
			var t = Game.quest_target(q)
			if t != null:
				out.append({"kind": "quest", "pos": t, "name": Game.content.quests[q].title, "known": false})
	return out

func _process(_d: float) -> void:
	if is_visible_in_tree():
		marks.queue_redraw()

func _draw_marks() -> void:
	var f := UITheme.font("head")
	var fb := UITheme.font("head_bold")
	# region names, only where you have been
	for r in Game.world.regions:
		var p := Vector3(r.x, 0, r.z)
		if not Game.is_explored(p):
			continue
		var at := _to_screen(_uv(p))
		var fs := int(clampf(10.0 + zoom * 4.0, 13.0, 30.0))
		var text: String = String(r.name).to_upper()
		var w := f.get_string_size(text, HORIZONTAL_ALIGNMENT_CENTER, -1, fs).x
		marks.draw_string_outline(f, at - Vector2(w * .5, 0), text, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, 5, Color(.95, .9, .78, .85))
		marks.draw_string(f, at - Vector2(w * .5, 0), text, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color(.22, .14, .08))
	for m in _markers():
		var at := _to_screen(_uv(m.pos))
		var s := 26.0 if m == hover else 21.0
		var n: String = {"stone": "ic_waystone", "boss": "ic_boss", "quest": "ic_quest"}[m.kind]
		var mod := Color.WHITE
		if m.kind == "stone" and not m.known:
			mod = Color(.45, .45, .5, .8)
		if m.kind == "quest":
			s += sin(Time.get_ticks_msec() * .006) * 3.0
		marks.draw_texture_rect(UITheme.tex(n), Rect2(at - Vector2(s, s) * .5, Vector2(s, s)), false, mod)
	# you
	if Game.player:
		var at := _to_screen(_uv(Game.player.global_position))
		var heading: float = -Game.player.cam_yaw
		marks.draw_set_transform(at, heading, Vector2.ONE)
		marks.draw_texture_rect(UITheme.tex("ic_player"), Rect2(-15, -15, 30, 30), false)
		marks.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	# hover tooltip
	if not hover.is_empty():
		var at := _to_screen(_uv(hover.pos)) + Vector2(18, -14)
		var t: String = hover.name
		if hover.kind == "stone":
			t += "   -   click to travel" if hover.known else "   -   not yet attuned"
		var w := fb.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, 17).x
		marks.draw_rect(Rect2(at - Vector2(8, 18), Vector2(w + 16, 26)), Color(.03, .03, .08, .9))
		marks.draw_rect(Rect2(at - Vector2(8, 18), Vector2(w + 16, 26)), UITheme.GOLD_DIM, false, 1.0)
		marks.draw_string(fb, at, t, HORIZONTAL_ALIGNMENT_LEFT, -1, 17, UITheme.INK)
	# compass rose in the corner
	marks.draw_texture_rect(UITheme.tex("compass"), Rect2(size.x - 150, size.y - 150, 130, 130), false, Color(1, 1, 1, .85))
	marks.draw_string(fb, Vector2(size.x - 91, size.y - 154), "N", HORIZONTAL_ALIGNMENT_LEFT, -1, 18, UITheme.GOLD)
