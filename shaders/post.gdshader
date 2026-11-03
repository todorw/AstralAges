// Final screen pass. Each fantasy family has its own look and they crossfade at region borders:
//  crunch   deep-fried HDR of the dark fantasy shots: unsharp mask, crushed blacks, huge saturation
//  paint    Kuwahara oil paint for Light and Adventure fantasy
//  pixel    pixel painterly dither for the historical Ages
//  glitter  fine shimmering grain for Space fantasy
shader_type canvas_item;
render_mode unshaded;

uniform sampler2D screen : hint_screen_texture, filter_linear, repeat_disable;
uniform float crunch = 1.0;
uniform float paint = 0.0;
uniform float pixel = 0.0;
uniform float glitter = 0.0;
uniform float saturation = 1.2;
uniform float contrast = 1.1;
uniform float vignette = 0.35;
uniform float paint_radius = 3.0;
uniform float paint_quality = 2.0;
uniform float flash = 0.0;
uniform vec3 flash_col = vec3(1.0);
global uniform float g_time;

vec3 sat(vec3 c, float s) { return mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, s); }

float bayer(vec2 p) {
	ivec2 i = ivec2(mod(p, 4.0));
	int m = (i.x & 1) * 2 + (i.y & 1) + ((i.x >> 1) & 1) * 8 + ((i.y >> 1) & 1) * 4;
	m = ((i.x ^ i.y) & 1) * 2 + (i.y & 1) + (((i.x ^ i.y) >> 1) & 1) * 8 + ((i.y >> 1) & 1) * 4;
	return (float(m) + 0.5) / 16.0 - 0.5;
}

// four-sector Kuwahara: the classic look of brush strokes, cheap enough at this radius
vec3 kuwahara(vec2 uv, vec2 px, float r) {
	vec3 best = vec3(0.0);
	float bv = 1e9;
	vec2 dirs[4] = {vec2(-1.0, -1.0), vec2(1.0, -1.0), vec2(-1.0, 1.0), vec2(1.0, 1.0)};
	for (int s = 0; s < 4; s++) {
		vec3 m = vec3(0.0), m2 = vec3(0.0);
		for (int j = 0; j < 2; j++) {
			for (int i = 0; i < 2; i++) {
				vec2 o = dirs[s] * (vec2(float(i), float(j)) + 0.35) * r * 0.62;
				vec3 c = texture(screen, uv + o * px).rgb;
				m += c;
				m2 += c * c;
			}
		}
		m /= 4.0; m2 /= 4.0;
		vec3 d = abs(m2 - m * m);
		float v = d.r + d.g + d.b;
		if (v < bv) { bv = v; best = m; }
	}
	return best;
}

void fragment() {
	vec2 uv = SCREEN_UV;
	vec2 px = SCREEN_PIXEL_SIZE;

	if (pixel > 0.01) {
		// snap toward a coarse pixel grid so edges stair-step like a painted sprite
		float size = 2.0 * px.y * mix(1.0, 1.0, pixel) * 1.0;
		vec2 g = vec2(size * px.x / px.y, size);
		uv = mix(uv, (floor(uv / g) + 0.5) * g, pixel);
	}

	vec3 c = texture(screen, uv).rgb;

	if (paint > 0.01 && paint_quality > 0.5) {
		c = mix(c, kuwahara(uv, px, paint_radius), paint);
	}

	if (crunch > 0.01) {
		// unsharp mask at two radii: the high frequency one bites into textures,
		// the wide one gives that halo-y local contrast
		vec3 b1 = (texture(screen, uv + vec2(px.x, 0.0)).rgb + texture(screen, uv - vec2(px.x, 0.0)).rgb
			+ texture(screen, uv + vec2(0.0, px.y)).rgb + texture(screen, uv - vec2(0.0, px.y)).rgb) * 0.25;
		vec2 w = px * 5.0;
		vec3 b2 = (texture(screen, uv + vec2(w.x, w.y)).rgb + texture(screen, uv - vec2(w.x, w.y)).rgb
			+ texture(screen, uv + vec2(w.x, -w.y)).rgb + texture(screen, uv + vec2(-w.x, w.y)).rgb) * 0.25;
		c += (c - b1) * 1.6 * crunch + (c - b2) * 0.7 * crunch;
	}

	c = sat(c, saturation);
	// lift the shadows a touch before contrast so dark interiors keep their colour
	c = pow(max(c, vec3(0.0)), vec3(0.88));
	c = (c - 0.5) * contrast + 0.5;
	c = max(c, vec3(0.0));

	if (pixel > 0.01) {
		// a limited palette with ordered dither
		vec2 g = uv / (2.0 * px);
		float d = bayer(floor(g));
		float steps = 22.0;
		c = mix(c, floor(c * steps + 0.5 + d * 0.9) / steps, pixel);
	}

	if (glitter > 0.01) {
		vec2 p = uv / px * 0.5;
		float n = fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453);
		float tw = pow(fract(n * 31.0 + g_time * (0.15 + n * 0.3)), 18.0);
		float l = dot(c, vec3(0.333));
		c += (vec3(1.0, 0.92, 0.8) * tw * smoothstep(0.08, 0.6, l) * smoothstep(0.95, 0.5, l) * 0.8 + (n - 0.5) * 0.02) * glitter;
	}

	vec2 q = SCREEN_UV - 0.5;
	c *= 1.0 - dot(q, q) * vignette * 1.7;
	c = mix(c, flash_col, flash);
	COLOR = vec4(c, 1.0);
}
