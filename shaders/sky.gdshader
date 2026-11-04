// The visible sky: a dome around the camera. Crossfaded from script between region presets.
shader_type spatial;
render_mode unshaded, cull_front, fog_disabled, shadows_disabled, depth_draw_always;

uniform sampler2D noise_tex : filter_linear_mipmap, repeat_enable;
uniform vec3 zenith; uniform vec3 horizon; uniform vec3 cloud_a; uniform vec3 cloud_b;
uniform float cloud = 0.5; uniform float cloud_scale = 1.0; uniform float cloud_speed = 0.008;
uniform float stars = 0.0; uniform vec3 nebula; uniform float nebula_amt = 0.0;
uniform float streak = 0.0; uniform vec3 aurora; uniform float aurora_amt = 0.0;
uniform vec3 sun_dir = vec3(0.0, 1.0, 0.0); uniform vec3 sun_col = vec3(1.0);
uniform float day = 0.0;
uniform vec3 fog_col = vec3(0.1);
global uniform float g_time;

varying vec3 dir;

void vertex() {
	dir = VERTEX;
}

float star_layer(vec2 p, float density, float size, float t) {
	vec2 c = floor(p), f = fract(p) - 0.5;
	vec4 h = textureLod(noise_tex, (c + 0.5) * 0.00731, 0.0);
	float on = step(1.0 - density, fract(h.r * 17.0 + h.g * 31.0));
	vec2 o = (h.ba - 0.5) * 0.7;
	float d = length(f - o);
	float tw = 0.65 + 0.35 * sin(t * (1.0 + h.g * 3.0) + h.r * 40.0);
	return on * smoothstep(size, 0.0, d) * tw;
}

void fragment() {
	vec3 d = normalize(dir);
	float el = max(d.y, 0.0);
	vec3 col = mix(horizon, zenith, pow(el, 0.5));

	// flat cloud plane, stretched toward the horizon
	vec2 p = d.xz / (el + 0.16) * cloud_scale;
	float t = g_time * cloud_speed;
	vec2 warp = (texture(noise_tex, p * 0.031 + t * 0.4).rg - 0.5) * 0.3;
	float n1 = texture(noise_tex, p * 0.052 + warp + vec2(t, t * 0.3)).r;
	float n2 = texture(noise_tex, p * 0.17 + warp * 1.8 - vec2(t * 1.3, 0.0)).g;
	float n3 = texture(noise_tex, p * 0.52 + warp * 3.0).a;
	float n4 = texture(noise_tex, p * 1.4 - warp * 4.0).r;
	float c = n1 * 0.56 + n2 * 0.27 + n3 * 0.11 + n4 * 0.06;
	float cov = smoothstep(1.02 - cloud * 1.02, 1.3 - cloud * 1.02, c * 1.3);

	// night sky first, then clouds over it
	float vis = 1.0 - cov;
	if (stars > 0.001) {
		vec2 sp = d.xz / (abs(d.y) + 0.6);
		float s = 0.0;
		if (streak > 0.01) {
			float a = atan(d.x, d.z + 0.0001) * 22.0;
			float r = log(1.03 - el) * 4.0 + g_time * 0.5;
			vec2 q = vec2(a * 2.2, r * 0.35);
			s = star_layer(q, 0.42, 0.34, g_time * 0.1) * 0.9;
			s += star_layer(q * 1.7 + 3.1, 0.3, 0.3, g_time * 0.1) * 0.7;
			col += vec3(0.8, 0.9, 1.0) * s * streak * vis;
		}
		s = star_layer(sp * 150.0, 0.26, 0.28, g_time) * 0.8;
		s += star_layer(sp * 72.0, 0.14, 0.2, g_time * 1.3) * 1.3;
		s += star_layer(sp * 30.0, 0.05, 0.13, g_time * 0.7) * 2.6;
		float mw = texture(noise_tex, sp * 0.33 + 0.2).r;
		s *= 0.55 + smoothstep(0.4, 0.75, mw) * 1.6;
		vec3 sc = mix(vec3(0.75, 0.82, 1.0), vec3(1.0, 0.88, 0.7), fract(mw * 13.0));
		col += sc * s * stars * vis * smoothstep(0.0, 0.2, d.y + 0.03);
		col += sc * star_layer(sp * 12.0, 0.04, 0.09, g_time * 0.9) * 5.0 * stars * vis;
	}
	if (nebula_amt > 0.001) {
		vec2 np = d.xz / (el + 0.5);
		float nb = texture(noise_tex, np * 0.22 + warp * 0.3).r;
		float nb2 = texture(noise_tex, np * 0.55 - warp * 0.5).g;
		float m = smoothstep(0.42, 0.85, nb * 0.7 + nb2 * 0.45);
		col += nebula * m * nebula_amt * 1.4 * vis;
	}
	if (aurora_amt > 0.001) {
		// slanted comets that drift across the sky
		float ang = 0.42;
		vec2 q = mat2(vec2(cos(ang), -sin(ang)), vec2(sin(ang), cos(ang))) * (d.xz / (el + 0.3));
		float rows = q.y * 9.0;
		float row = floor(rows);
		float off = fract(row * 0.618) * 40.0;
		float lane = abs(fract(rows) - 0.5);
		float head = fract(q.x * 0.11 + off + g_time * (0.03 + 0.04 * fract(row * 0.37)));
		float tr = smoothstep(0.0, 0.03, head) * smoothstep(0.42, 0.03, head) * smoothstep(0.018, 0.0, lane - 0.01);
		float on = step(0.45, fract(row * 0.77));
		col += aurora * tr * on * aurora_amt * 2.4;
	}

	float lit = clamp((n2 - 0.25) * 1.5 + (n3 - 0.5) * 0.7 + (n4 - 0.5) * 0.4 + dot(d, sun_dir) * 0.25, 0.0, 1.0);
	vec3 cc = mix(cloud_b, cloud_a, lit * lit * (3.0 - 2.0 * lit));
	float fade = smoothstep(0.0, 0.11, d.y);
	col = mix(col, cc, cov * fade);

	// bright halo around the light source
	float sd2 = max(dot(d, sun_dir), 0.0);
	col += sun_col * (pow(sd2, 300.0) * 1.2 * day + pow(sd2, 18.0) * 0.16 + pow(sd2, 3.0) * 0.05) * (1.0 - cov * 0.5);

	// the bottom of the sky dissolves into the fog, so fogged hills meet it without a seam
	col = mix(fog_col, col, smoothstep(-0.02, 0.22, d.y));
	ALBEDO = col;
}
