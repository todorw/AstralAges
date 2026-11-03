// Painted surfaces drawn from UVs: sails, heraldry, carpets, clocks, stained glass, star roads.
shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
uniform int mode = 0;
uniform vec3 c1 = vec3(1.0);
uniform vec3 c2 = vec3(0.0);
uniform vec3 c3 = vec3(1.0, 0.8, 0.3);
uniform float wind = 0.0;
uniform float rough = 0.8;
uniform float metal = 0.0;
uniform float emit = 0.0;
uniform sampler2D noise_tex : filter_linear_mipmap, repeat_enable;
global uniform float g_time;
varying vec3 wpos;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	if (wind > 0.0) {
		float w = COLOR.a * wind;
		VERTEX += NORMAL * sin(g_time * 2.2 + wpos.x * 0.8 + wpos.y * 1.3 + wpos.z * 0.7) * 0.18 * w;
	}
}
float box(vec2 p, vec2 b) { vec2 d = abs(p) - b; return max(d.x, d.y); }
void fragment() {
	NORMAL = FRONT_FACING ? NORMAL : -NORMAL;
	vec2 uv = UV;
	vec3 c = c1;
	vec3 e = vec3(0.0);
	if (mode == 1) { // striped sail
		float s = step(0.5, fract(uv.x * 7.0));
		c = mix(c1, c2, s);
	} else if (mode == 2) { // fleur-de-lis
		vec2 p = (uv - 0.5) * vec2(1.0, 1.25);
		float d = abs(p.x) * 1.4 + abs(p.y + 0.02);
		float pet = min(length((p - vec2(0.14, 0.04)) * vec2(1.4, 0.8)), length((p + vec2(0.14, -0.04)) * vec2(1.4, 0.8)));
		float m = max(step(d, 0.2), step(pet, 0.09));
		c = mix(c1, c2, m * 0.9);
	} else if (mode == 3) { // carpet
		vec2 p = abs(uv - 0.5);
		float r = max(p.x, p.y);
		float b = step(0.5, fract(r * 11.0));
		float dm = step(0.5, fract((p.x + p.y) * 13.0));
		c = mix(mix(c1, c2, b), c3, dm * step(r, 0.34));
		c *= 0.8 + texture(noise_tex, uv * 3.0).r * 0.4;
	} else if (mode == 4) { // small landscape painting
		float h = uv.y + (texture(noise_tex, uv * 0.6).r - 0.5) * 0.3;
		c = mix(vec3(0.3, 0.55, 0.85), vec3(0.95, 0.85, 0.65), smoothstep(0.1, 0.45, uv.y));
		c = mix(c, vec3(0.25, 0.45, 0.2), smoothstep(0.55, 0.62, h));
		c = mix(c, vec3(0.6, 0.45, 0.25), smoothstep(0.82, 0.86, h));
	} else if (mode == 5) { // clock
		vec2 p = (wpos.xy - fract(wpos.xy) * 0.0);
		vec2 q = uv - 0.5;
		c = vec3(0.92, 0.9, 0.82);
		float a = atan(q.y, q.x);
		float r = length(q);
		float tick = step(0.9, fract(a / 6.2831 * 12.0)) * step(0.34, r);
		c = mix(c, vec3(0.05), tick);
		e = vec3(0.8, 0.7, 0.45);
	} else if (mode == 6) { // stained glass
		vec2 p = uv * 7.0;
		vec2 n = floor(p);
		vec2 f = fract(p);
		float best = 8.0, sec = 8.0;
		vec2 cell = vec2(0.0);
		for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
			vec2 g = vec2(float(i), float(j));
			vec4 h = textureLod(noise_tex, (n + g + 0.5) * 0.0291, 0.0);
			vec2 o = g + h.rb;
			float d = length(o - f);
			if (d < best) { sec = best; best = d; cell = n + g; } else if (d < sec) { sec = d; }
		}
		vec4 h = textureLod(noise_tex, (cell + 0.5) * 0.0291, 0.0);
		vec3 col = 0.55 + 0.45 * cos(6.2831 * (h.b * 1.7 + vec3(0.0, 0.33, 0.67)));
		float lead = smoothstep(0.03, 0.09, sec - best);
		c = vec3(0.02) ;
		e = col * lead * 2.4;
		ROUGHNESS = 0.2;
	} else if (mode == 7) { // heraldic banner: border and central diamond
		vec2 p = uv - 0.5;
		float border = step(0.42, abs(p.x)) ;
		float dia = step(abs(p.x) * 1.0 + abs(p.y + 0.1) * 0.7, 0.18);
		c = mix(c1, c2, max(border, dia));
	} else if (mode == 8) { // factory glazing
		vec2 g = fract(uv * vec2(5.0, 7.0));
		float bars = step(0.09, g.x) * step(0.09, g.y);
		c = vec3(0.02);
		e = mix(vec3(0.01), c1, bars) * 1.4;
	} else if (mode == 9) { // road of stars
		vec2 p = wpos.xz * 0.55;
		vec2 cl = floor(p), f = fract(p) - 0.5;
		vec4 h = textureLod(noise_tex, (cl + 0.5) * 0.0173, 0.0);
		float tw = 0.5 + 0.5 * sin(g_time * (1.0 + h.g * 3.0) + h.r * 20.0);
		float st = step(0.55, h.b) * smoothstep(0.34, 0.0, length(f - (h.rg - 0.5) * 0.5));
		float n = texture(noise_tex, wpos.xz * 0.04).r;
		c = c1 * (0.45 + n * 0.7);
		e = c1 * 0.3 + mix(c2, c3, h.a) * st * tw * 3.2;
	}
	ALBEDO = c * COLOR.rgb;
	if (mode != 6) ROUGHNESS = rough;
	METALLIC = metal;
	EMISSION = e + c * emit;
}
