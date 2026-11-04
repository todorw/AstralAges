// GPU clipmap terrain: rings of flat grid mesh, height comes from a texture in the vertex shader.
shader_type spatial;
render_mode cull_back, diffuse_burley, specular_schlick_ggx;

#define WSIZE 6144.0
uniform sampler2D height_tex : filter_linear, repeat_disable;
uniform sampler2D nrm_tex : filter_linear, repeat_disable;
uniform sampler2D nrm_near : filter_nearest, repeat_disable;
uniform sampler2D splat_tex : filter_nearest, repeat_disable;
uniform sampler2D tint_tex : source_color, filter_linear, repeat_disable;
uniform sampler2D noise_tex : filter_linear_mipmap, repeat_enable;
uniform sampler2DArray albedo_arr : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2DArray normal_arr : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform float ring_step = 1.5;
uniform float ring_n = 48.0;
uniform vec2 ring_center;
uniform float crunch = 1.0;
global uniform float g_time;

varying vec3 wpos;

void vertex() {
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vec2 d = abs(w.xz - ring_center);
	float ext = ring_step * ring_n;
	float m = clamp((max(d.x, d.y) - ext * 0.72) / (ext * 0.2), 0.0, 1.0);
	vec2 f = fract(w.xz / (2.0 * ring_step));
	w.xz -= f * 2.0 * ring_step * m;
	w.y = textureLod(height_tex, (w.xz + WSIZE * 0.5) / WSIZE, 0.0).r;
	wpos = w;
	VERTEX = vec3((w.x - MODEL_MATRIX[3].x) / ring_step, w.y, (w.z - MODEL_MATRIX[3].z) / ring_step);
	NORMAL = vec3(0.0, 1.0, 0.0);
}

vec3 unpack_n(vec2 rg) {
	vec2 n = rg * 2.0 - 1.0;
	return vec3(n.x, n.y, sqrt(max(0.0, 1.0 - dot(n, n))));
}

void fragment() {
	vec2 uv = (wpos.xz + WSIZE * 0.5) / WSIZE;
	vec4 n0 = texture(nrm_tex, uv);
	vec2 nxz = n0.rg * 2.0 - 1.0;
	float ny = sqrt(max(0.05, 1.0 - dot(nxz, nxz)));
	vec3 geo = normalize(vec3(nxz.x, ny, nxz.y));

	// break layer borders up with noise instead of bilinear blending the index map
	vec4 nz = texture(noise_tex, wpos.xz * 0.025);
	vec4 nzf = texture(noise_tex, wpos.xz * 0.21);
	vec2 jit = ((nz.rg - 0.5) * 7.0 + (nzf.rg - 0.5) * 3.0) / WSIZE;
	vec4 s = texture(splat_tex, uv + jit);
	float ia = floor(s.r * 255.0 + 0.5), ib = floor(s.g * 255.0 + 0.5);
	float dist = length(wpos - CAMERA_POSITION_WORLD);

	vec2 p = wpos.xz * 0.22;
	vec2 pf = wpos.xz * 0.043 + 0.37;
	float far_mix = smoothstep(30.0, 170.0, dist);
	vec4 ca = texture(albedo_arr, vec3(p, ia));
	vec3 na = unpack_n(texture(normal_arr, vec3(p, ia)).rg);
	if (far_mix > 0.0) {
		vec4 caf = texture(albedo_arr, vec3(pf, ia));
		ca = mix(ca, caf, far_mix * 0.8);
		na = mix(na, vec3(0.0, 0.0, 1.0), far_mix * 0.7);
	}
	float blend = s.b;
	if (ia != ib && blend > 0.003) {
		vec4 cb = texture(albedo_arr, vec3(p, ib));
		vec3 nb = unpack_n(texture(normal_arr, vec3(p, ib)).rg);
		// height style blend keeps stones poking through soil
		float hb = smoothstep(0.35, 0.65, blend + (nzf.b - 0.5) * 0.7 + (cb.g - ca.g) * 0.5);
		ca = mix(ca, cb, hb);
		na = mix(na, nb, hb);
	}

	vec3 tint = texture(tint_tex, uv).rgb;
	// roads and plazas keep their stone near neutral: the moonlight, the fog and the lanterns colour them
	// only where the ground really is laid stone (cobble 10, flagstone 11), not every flattened site
	float paved = smoothstep(0.3, 0.7, n0.a) * ((ia > 9.5 && ia < 11.5) ? 1.0 : 0.0);
	float tl = dot(tint, vec3(0.3, 0.59, 0.11));
	tint = mix(tint, mix(vec3(tl), tint, 0.25) * 1.05, paved);
	float luma = dot(ca.rgb, vec3(0.3, 0.59, 0.11));
	vec3 col = mix(ca.rgb, vec3(luma), 0.6) * tint * 2.05;

	// cliffs: side projected rock on steep ground
	float slope = 1.0 - ny;
	float rock_w = smoothstep(0.13, 0.27, slope + (nz.b - 0.5) * 0.12);
	float pad = n0.a;
	rock_w *= 1.0 - smoothstep(0.1, 0.5, pad);
	vec3 nd = vec3(na.x, na.y, na.z);
	if (rock_w > 0.002) {
		float ir = floor(texture(nrm_near, uv).b * 255.0 + 0.5);
		vec2 q = abs(geo.x) > abs(geo.z) ? vec2(wpos.z, wpos.y) : vec2(wpos.x, wpos.y);
		q = q * 0.052 + (nz.rg - 0.5) * 0.1;
		vec4 cr = texture(albedo_arr, vec3(q, ir));
		vec4 cr2 = texture(albedo_arr, vec3(q * 0.31 + 0.13, ir));
		cr.rgb *= 0.55 + cr2.rgb * 1.1;
		vec3 nr = unpack_n(texture(normal_arr, vec3(q, ir)).rg);
		vec3 rt = sqrt(tint) * 0.9 + 0.1;
		col = mix(col, cr.rgb * rt * 1.5, rock_w);
		ca.a = mix(ca.a, cr.a, rock_w);
		nd = mix(nd, nr, rock_w);
	}

	// large scale value variation, stops the eye finding the tile
	float macro = texture(noise_tex, wpos.xz * 0.0031).r;
	col *= 0.74 + macro * 0.62;
	col = mix(vec3(dot(col, vec3(0.3, 0.59, 0.11))), col, 1.0 + 0.25 * crunch);

	// whiteout normal blend into world space
	float k = mix(1.25, 0.55, far_mix);
	vec3 wn = normalize(vec3(geo.x + nd.x * k, geo.y * max(nd.z, 0.2), geo.z + nd.y * k));
	NORMAL = normalize((VIEW_MATRIX * vec4(wn, 0.0)).xyz);
	ALBEDO = col;
	ROUGHNESS = clamp(ca.a * 1.05, 0.25, 1.0);
	SPECULAR = 0.35;

	// sparkle: starfield set into the ground of cosmic biomes
	if (s.a > 0.01) {
		vec2 g = wpos.xz * 3.1;
		vec2 c = floor(g);
		vec2 fr = fract(g) - 0.5;
		float r = textureLod(noise_tex, c * 0.0137, 0.0).b;
		float tw = 0.5 + 0.5 * sin(g_time * (1.0 + r * 3.0) + r * 91.0);
		float star = smoothstep(0.2, 0.0, length(fr)) * step(1.0 - s.a * 0.5, r) * tw;
		EMISSION = mix(vec3(0.2, 0.35, 1.0), vec3(1.0, 0.8, 0.95), fract(r * 37.0)) * star * 2.2;
	}
}
