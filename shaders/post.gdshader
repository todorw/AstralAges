// Final screen pass, one look for the whole island in the spirit of an early-2000s RPG:
// the scene is sampled on a coarse pixel grid (when retro is on), sharpened, graded hard
// toward the region's palette, vignetted and lightly dithered so gradients band.
shader_type canvas_item;
render_mode unshaded;

uniform sampler2D screen : hint_screen_texture, filter_nearest, repeat_disable;
uniform float retro_lines = 540.0;      // 0 = full resolution
uniform float crunch = 0.4;
uniform float saturation = 1.3;
uniform float contrast = 1.15;
uniform float vignette = 0.5;
uniform vec3 tint = vec3(1.0);
uniform float flash = 0.0;
uniform vec3 flash_col = vec3(1.0);

float bayer(vec2 p) {
	ivec2 i = ivec2(mod(p, 4.0));
	int m = ((i.x ^ i.y) & 1) * 2 + (i.y & 1) + (((i.x ^ i.y) >> 1) & 1) * 8 + ((i.y >> 1) & 1) * 4;
	return (float(m) + 0.5) / 16.0 - 0.5;
}

void fragment() {
	vec2 uv = SCREEN_UV;
	vec2 px = SCREEN_PIXEL_SIZE;
	vec2 cell = px;
	vec2 grid = uv / px;
	if (retro_lines > 1.0) {
		// one big pixel covers this many screen pixels; sample its centre so edges stay crisp
		float k = max(1.0, (1.0 / px.y) / retro_lines);
		cell = px * k;
		grid = floor(uv / cell);
		uv = (grid + 0.5) * cell;
	}
	vec3 c = texture(screen, uv).rgb;

	if (crunch > 0.01) {
		// unsharp mask on the coarse grid: texture detail bites, edges get a faint halo
		vec3 b = (texture(screen, uv + vec2(cell.x, 0.0)).rgb + texture(screen, uv - vec2(cell.x, 0.0)).rgb
			+ texture(screen, uv + vec2(0.0, cell.y)).rgb + texture(screen, uv - vec2(0.0, cell.y)).rgb) * 0.25;
		c += (c - b) * crunch;
	}

	float l = dot(c, vec3(0.3, 0.55, 0.15));
	c = mix(vec3(l), c, saturation);
	c = (c - 0.42) * contrast + 0.42;
	c *= tint;
	vec2 d = SCREEN_UV - 0.5;
	c *= 1.0 - vignette * smoothstep(0.25, 0.95, dot(d, d) * 2.2);
	// mild quantisation with ordered dither: a banding flavour, not a palette filter
	c = floor(c * 40.0 + bayer(grid) + 0.5) / 40.0;
	c = mix(c, flash_col, flash);
	COLOR = vec4(clamp(c, 0.0, 1.0), 1.0);
}
