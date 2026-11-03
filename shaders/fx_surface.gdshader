// Animated glowing and flowing surfaces: waterfalls, foam, stew, brew, portal floors, lava, the monolith.
shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never, shadows_disabled;
uniform int mode = 0;
uniform vec3 c1 = vec3(1.0);
uniform vec3 c2 = vec3(0.5);
uniform float alpha = 1.0;
uniform sampler2D noise_tex : filter_linear_mipmap, repeat_enable;
global uniform float g_time;
varying vec3 wpos;
void vertex() { wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float t = g_time;
	vec3 c = c1;
	float a = alpha;
	if (mode == 0) { // waterfall, streaks running down
		vec2 p = vec2(UV.x * 3.0, UV.y * 0.5 - t * 0.55);
		float n = texture(noise_tex, p * vec2(0.5, 0.18)).r;
		float n2 = texture(noise_tex, p * vec2(1.3, 0.4) + 0.3).g;
		float s = smoothstep(0.3, 0.8, n * 0.65 + n2 * 0.45);
		c = mix(c2, c1, s);
		a = alpha * (0.7 + s * 0.3) * smoothstep(0.0, 0.1, UV.x) * smoothstep(1.0, 0.9, UV.x);
	} else if (mode == 1) { // foam pool
		float n = texture(noise_tex, wpos.xz * 0.09 + t * 0.03).r + texture(noise_tex, wpos.xz * 0.21 - t * 0.04).g * 0.6;
		a = alpha * smoothstep(0.55, 1.0, n);
		c = c1;
	} else if (mode == 2) { // bubbling stew
		float n = texture(noise_tex, wpos.xz * 0.25 + vec2(t * 0.05, 0.0)).r;
		c = mix(c2, c1, smoothstep(0.3, 0.75, n));
	} else if (mode == 3) { // swirl: brew and portals
		vec2 q = wpos.xz - floor(wpos.xz / 512.0) * 512.0;
		vec2 p = UV - 0.5;
		float r = length(wpos.xz - fract(wpos.xz) * 0.0);
		float n = texture(noise_tex, wpos.xz * 0.11 + vec2(cos(t * 0.3), sin(t * 0.3)) * 0.2).r;
		float n2 = texture(noise_tex, wpos.xz * 0.3 - vec2(sin(t * 0.2), cos(t * 0.27)) * 0.2).a;
		float s = smoothstep(0.42, 0.8, n + n2 * 0.5);
		c = mix(c2, c1, s) * 1.8;
	} else if (mode == 4) { // rolling fire wall
		vec2 p = wpos.xy * 0.05 + vec2(0.0, -t * 0.08);
		float n = texture(noise_tex, p + texture(noise_tex, p * 0.5).rg * 0.3).r;
		c = mix(c2, c1, smoothstep(0.25, 0.8, n)) * 2.2;
	} else if (mode == 5) { // monolith of light, cracks of brightness
		float n = texture(noise_tex, wpos.xy * vec2(0.09, 0.03) + vec2(0.0, t * 0.015)).a;
		float n2 = texture(noise_tex, wpos.zy * vec2(0.13, 0.05) - vec2(0.0, t * 0.02)).r;
		c = mix(c2, c1, smoothstep(0.3, 0.72, n * 0.7 + n2 * 0.5)) * 2.6;
	} else if (mode == 6) { // glass roof panes
		a = alpha * (0.5 + texture(noise_tex, UV * 2.0).r * 0.2);
		float f = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.0);
		c = mix(c1, vec3(1.0), f);
	}
	ALBEDO = c;
	ALPHA = a;
}
