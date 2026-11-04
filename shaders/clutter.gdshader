// Ground clutter around the player: stones, ferns and fallen leaves. Like the grass, one static
// mesh wraps around the camera and the baked world maps decide where each piece shows.
shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

#define WSIZE 6144.0
uniform sampler2D height_tex : filter_linear, repeat_disable;
uniform sampler2D tint_tex : source_color, filter_linear, repeat_disable;
uniform sampler2D nrm_tex : filter_linear, repeat_disable;
uniform sampler2D noise_tex : filter_linear_mipmap, repeat_enable;
uniform sampler2D albedo_tex : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform int kind = 0;          // 0 stones, 1 ferns, 2 leaf litter
uniform float tile = 48.0;
global uniform float g_time;

varying vec3 col;
varying vec3 lpos;

void vertex() {
	vec2 base = CUSTOM0.xy;
	float rnd = CUSTOM0.z;
	float sz = CUSTOM0.w;
	vec3 cam = (INV_VIEW_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	vec2 w = cam.xz + mod(base - cam.xz + tile * 0.5, tile) - tile * 0.5;
	vec2 uv = (w + WSIZE * 0.5) / WSIZE;
	vec4 tv = textureLod(tint_tex, uv, 0.0);
	vec2 nn = textureLod(nrm_tex, uv, 0.0).rg * 2.0 - 1.0;
	float slope = length(nn);
	float h = textureLod(height_tex, uv, 0.0).r;
	vec4 pn = textureLod(noise_tex, w * 0.017, 0.0);
	float dens;
	if (kind == 0) dens = 0.07 + (1.0 - tv.a) * 0.3 + smoothstep(0.12, 0.45, slope) * 0.8;
	else if (kind == 1) dens = tv.a * smoothstep(0.42, 0.7, pn.r) * step(slope, 0.5) * 1.3;
	else dens = tv.a * smoothstep(0.3, 0.6, pn.b) * 0.8;
	float d = length(w - cam.xz);
	float edge = smoothstep(tile * 0.5, tile * 0.3, d);
	float on = step(rnd, dens) * step(0.8, h);
	float s = on * edge * sz;
	float a = rnd * 61.0;
	mat2 r = mat2(vec2(cos(a), -sin(a)), vec2(sin(a), cos(a)));
	vec3 p = VERTEX * s;
	p.xz = r * p.xz;
	vec3 nrm = NORMAL;
	nrm.xz = r * nrm.xz;
	if (kind == 1) {
		float sway = p.y * (sin(g_time * 1.4 + w.x * 0.3 + rnd * 9.0) * 0.08);
		p.x += sway;
	}
	float sink = kind == 0 ? 0.35 * s : 0.02;
	VERTEX = p + vec3(w.x, h - sink, w.y);
	NORMAL = kind == 0 ? nrm : normalize(vec3(nn.x * 0.6, 1.0, nn.y * 0.6));
	lpos = VERTEX;
	vec3 t = tv.rgb;
	float lum = dot(t, vec3(0.3, 0.59, 0.11));
	if (kind == 0) col = mix(vec3(0.36, 0.35, 0.33), sqrt(t) * 0.55, 0.35) * (0.7 + pn.g * 0.5);
	else if (kind == 1) col = mix(vec3(lum), t, 0.5) * (0.45 + rnd * 0.35);
	else col = mix(vec3(0.55, 0.32, 0.16), t, 0.25) * (0.6 + pn.r * 0.6);
}

void fragment() {
	if (kind == 0) {
		// stone: lichen on top, darker grain on the sides
		vec4 n = texture(noise_tex, lpos.xz * 1.7 + lpos.y);
		float top = smoothstep(0.4, 0.9, dot(NORMAL, (VIEW_MATRIX * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
		ALBEDO = col * (0.7 + n.r * 0.5) * mix(vec3(1.0), vec3(0.75, 0.95, 0.6), top * n.g * 0.8);
		ROUGHNESS = 1.0;
		SPECULAR = 0.06;      // rough stone: no sky mirrored at grazing angles
	} else {
		vec4 t = texture(albedo_tex, UV);
		if (t.a < 0.45) discard;
		NORMAL = FRONT_FACING ? NORMAL : -NORMAL;
		ALBEDO = t.rgb * col * (kind == 1 ? 1.1 : 1.5);
		BACKLIGHT = col * 0.3;
		ROUGHNESS = 0.95;
		SPECULAR = 0.08;
	}
}
