class_name UITheme
extends RefCounted
## The look of every screen: fonts, ornate frames, buttons, bars, sliders and toggles.

const GOLD := Color(.88, .74, .46)
const GOLD_DIM := Color(.62, .52, .34)
const INK := Color(.93, .91, .86)
const MUTED := Color(.72, .72, .78)
const BLUE := Color(.55, .74, 1)

static var _cache := {}

static func tex(n: String) -> Texture2D:
	if not _cache.has(n):
		_cache[n] = load("res://assets/textures/ui/%s.png" % n)
	return _cache[n]

static func font(kind: String) -> Font:
	var key := "font_" + kind
	if _cache.has(key):
		return _cache[key]
	var f: Font
	match kind:
		"deco":
			f = load("res://assets/fonts/CinzelDecorative.ttf")
		"head", "head_bold":
			var v := FontVariation.new()
			v.base_font = load("res://assets/fonts/Cinzel.ttf")
			v.variation_opentype = {TextServerManager.get_primary_interface().name_to_tag("wght"): 700 if kind == "head_bold" else 560}
			v.spacing_glyph = 1
			f = v
		_:
			var v := FontVariation.new()
			v.base_font = load("res://assets/fonts/EBGaramond.ttf")
			v.variation_opentype = {TextServerManager.get_primary_interface().name_to_tag("wght"): 520}
			f = v
	_cache[key] = f
	return f

static func frame(kind := "frame", pad := 22) -> StyleBoxTexture:
	var s := StyleBoxTexture.new()
	s.texture = tex(kind)
	s.set_texture_margin_all(40)
	s.set_content_margin_all(pad)
	return s

static func flat(c: Color, border := Color(0, 0, 0, 0), bw := 0, radius := 0, pad := 0) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = c
	s.border_color = border
	s.set_border_width_all(bw)
	s.set_corner_radius_all(radius)
	s.set_content_margin_all(pad)
	return s

static func label(text: String, size := 20, kind := "body", color := INK, shadow := true) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_override("font", font(kind))
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	if shadow:
		l.add_theme_color_override("font_shadow_color", Color(0, 0, 0, .8))
		l.add_theme_constant_override("shadow_offset_x", 0)
		l.add_theme_constant_override("shadow_offset_y", 2)
		l.add_theme_constant_override("shadow_outline_size", 4)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

static func wrap(l: Label, width: float) -> Label:
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.custom_minimum_size.x = width
	return l

static func divider(width := 360.0) -> TextureRect:
	var t := TextureRect.new()
	t.texture = tex("divider")
	t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	t.stretch_mode = TextureRect.STRETCH_SCALE
	t.custom_minimum_size = Vector2(width, 18)
	t.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return t

static func _tbox(n: String, pad_x := 18, pad_y := 8) -> StyleBoxTexture:
	var s := StyleBoxTexture.new()
	s.texture = tex(n)
	s.set_texture_margin_all(8)
	s.content_margin_left = pad_x
	s.content_margin_right = pad_x
	s.content_margin_top = pad_y
	s.content_margin_bottom = pad_y
	return s

static func style_button(b: Button, size := 19, on := false) -> Button:
	b.add_theme_font_override("font", font("head"))
	b.add_theme_font_size_override("font_size", size)
	b.add_theme_color_override("font_color", GOLD if on else INK)
	b.add_theme_color_override("font_hover_color", Color(1, .92, .7))
	b.add_theme_color_override("font_pressed_color", Color(1, .95, .8))
	b.add_theme_color_override("font_disabled_color", Color(.5, .5, .55))
	b.add_theme_stylebox_override("normal", _tbox("button_on" if on else "button"))
	b.add_theme_stylebox_override("hover", _tbox("button_hover"))
	b.add_theme_stylebox_override("pressed", _tbox("button_on"))
	b.add_theme_stylebox_override("focus", StyleBoxEmpty.new())
	b.add_theme_stylebox_override("disabled", _tbox("button"))
	b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	return b

static func button(text: String, cb: Callable, size := 19, on := false) -> Button:
	var b := Button.new()
	b.text = text
	style_button(b, size, on)
	b.pressed.connect(func():
		Audio.sfx("click")
		cb.call())
	b.mouse_entered.connect(func(): Audio.sfx("talk", 1.6))
	return b

## A flat text tab: gold when selected, with an underline.
static func tab(text: String, selected: bool, cb: Callable) -> Button:
	var b := Button.new()
	b.text = text
	b.flat = true
	b.add_theme_font_override("font", font("head_bold" if selected else "head"))
	b.add_theme_font_size_override("font_size", 21)
	b.add_theme_color_override("font_color", GOLD if selected else MUTED)
	b.add_theme_color_override("font_hover_color", Color(1, .92, .7))
	var u := StyleBoxFlat.new()
	u.bg_color = Color(0, 0, 0, 0)
	u.border_color = GOLD if selected else Color(0, 0, 0, 0)
	u.border_width_bottom = 2
	u.content_margin_left = 16
	u.content_margin_right = 16
	u.content_margin_bottom = 8
	for st in ["normal", "hover", "pressed", "focus"]:
		b.add_theme_stylebox_override(st, u)
	b.pressed.connect(func():
		Audio.sfx("click")
		cb.call())
	b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	return b

static func bar(c: Color, w: float, h: float) -> TextureProgressBar:
	var b := TextureProgressBar.new()
	b.texture_under = tex("bar_back")
	b.texture_progress = tex("bar_fill")
	b.nine_patch_stretch = true
	b.stretch_margin_left = 4
	b.stretch_margin_right = 4
	b.stretch_margin_top = 3
	b.stretch_margin_bottom = 3
	b.tint_progress = c
	b.custom_minimum_size = Vector2(w, h)
	b.step = 0.01
	b.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return b

static func slider(v: float, lo: float, hi: float, step: float, cb: Callable) -> HSlider:
	var s := HSlider.new()
	s.min_value = lo
	s.max_value = hi
	s.step = step
	s.value = v
	s.custom_minimum_size = Vector2(300, 28)
	s.add_theme_icon_override("grabber", tex("grabber"))
	s.add_theme_icon_override("grabber_highlight", tex("grabber"))
	var track := flat(Color(.05, .05, .1, .9), GOLD_DIM, 1, 2, 0)
	track.content_margin_top = 4
	track.content_margin_bottom = 4
	s.add_theme_stylebox_override("slider", track)
	var fill := flat(Color(.6, .48, .26, .9))
	fill.content_margin_top = 3
	fill.content_margin_bottom = 3
	s.add_theme_stylebox_override("grabber_area", fill)
	s.add_theme_stylebox_override("grabber_area_highlight", flat(Color(.85, .7, .4, .95)))
	s.value_changed.connect(cb)
	return s

static func toggle(on: bool, cb: Callable) -> CheckBox:
	var c := CheckBox.new()
	c.button_pressed = on
	c.add_theme_icon_override("checked", tex("check_on"))
	c.add_theme_icon_override("unchecked", tex("check_off"))
	for st in ["normal", "hover", "pressed", "focus", "hover_pressed"]:
		c.add_theme_stylebox_override(st, StyleBoxEmpty.new())
	c.toggled.connect(func(v):
		Audio.sfx("click")
		cb.call(v))
	c.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	return c

static func panel(kind := "frame", pad := 22) -> PanelContainer:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", frame(kind, pad))
	return p

static func icon(n: String, size := 28.0, mod := Color.WHITE) -> TextureRect:
	var t := TextureRect.new()
	t.texture = tex(n)
	t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	t.custom_minimum_size = Vector2(size, size)
	t.modulate = mod
	t.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return t

## A key cap like [E] drawn as a small framed label.
static func keycap(k: String) -> PanelContainer:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", flat(Color(.08, .08, .14, .9), GOLD, 1, 4, 6))
	var l := label(k, 18, "head_bold", GOLD, false)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.custom_minimum_size.x = 18
	p.add_child(l)
	return p

const FAMILY_COLORS := {"dark": Color(.4, .45, 1), "astral": Color(.75, .45, 1), "light": Color(1, .72, .8), "space": Color(.6, .62, .75), "adventure": Color(.55, .85, .45), "ages": Color(1, .8, .45)}
