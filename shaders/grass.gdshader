// One static mesh of tufts that wraps around the camera. Heights, density and colour all come
// from the baked world maps, so grass needs no CPU work at all.
shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_disabled, shadows_disabled;

#define WSIZE 6144.0
uniform sampler2D height_tex : filter_linear, repeat_disable;
uniform sampler2D tint_tex : source_color, filter_linear, repeat_disable;
uniform sampler2D flower_tex : source_color, filter_linear, repeat_disable;
uniform sampler2D nrm_tex : filter_linear, repeat_disable;
uniform sampler2D albedo_tex : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D noise_tex : filter_linear_mipmap, repeat_enable;
uniform float tile = 76.0;          // patch size, wraps around the camera
uniform float flower_mode = 0.0;
uniform float size_scale = 1.0;
global uniform float g_time;
global uniform vec3 g_player;

varying vec3 col;
varying float fade;

void vertex() {
	// CUSTOM0: base.xz relative to patch, random, card height factor
	vec2 base = CUSTOM0.xy;
	vec3 cam = (INV_VIEW_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	vec2 w = cam.xz + mod(base - cam.xz + tile * 0.5, tile) - tile * 0.5;
	vec2 uv = (w + WSIZE * 0.5) / WSIZE;
	float rnd = CUSTOM0.z;
	vec4 tv = textureLod(tint_tex, uv, 0.0);
	vec4 fv = textureLod(flower_tex, uv, 0.0);
	float dens = flower_mode > 0.5 ? fv.a * 1.5 : tv.a;
	float h = textureLod(height_tex, uv, 0.0).r;
	vec2 nn = textureLod(nrm_tex, uv, 0.0).rg * 2.0 - 1.0;
	float steep = length(nn);
	float d = length(w - cam.xz);
	float edge = smoothstep(tile * 0.5, tile * 0.32, d);
	float on = step(rnd, dens) * step(steep, 0.55);
	float s = on * edge * size_scale;
	vec3 lp = VERTEX;
	lp.xz *= s; lp.y *= s * (0.7 + CUSTOM0.w * 0.7);
	// wind, gusts travel across the land; the player pushes blades aside
	float gust = texture(noise_tex, w * 0.012 + g_time * 0.05).r - 0.5;
	float sway = lp.y * (sin(g_time * 1.6 + w.x * 0.21 + w.y * 0.17 + rnd * 6.0) * 0.1 + gust * 0.55);
	vec2 away = w - g_player.xz;
	float pl = smoothstep(1.3, 0.2, length(away));
	lp.xz += normalize(away + 0.001) * pl * lp.y * 0.7;
	lp.x += sway; lp.z += sway * 0.6;
	lp += vec3(w.x, h - 0.12, w.y);
	VERTEX = lp;
	// lit like the ground, not like upright cards, so grass melts into the terrain
	NORMAL = normalize(vec3(nn.x * 0.6, 1.0, nn.y * 0.6));
	vec3 c = flower_mode > 0.5 ? fv.rgb : tv.rgb;
	// patches: some ground lush, some dry, and a tuft-to-tuft wobble on top
	vec4 pn = textureLod(noise_tex, w * 0.021, 0.0);
	float lum = dot(c, vec3(0.3, 0.59, 0.11));
	c = mix(vec3(lum), c, 0.7);
	vec3 dry = c * vec3(1.25, 1.05, 0.62);
	c = mix(c, dry, smoothstep(0.55, 0.8, pn.r) * 0.6);
	c *= 0.7 + pn.g * 0.45;
	col = c * (0.8 + rnd * 0.4);
	fade = UV.y;
}

void fragment() {
	vec4 t = texture(albedo_tex, UV);
	if (t.a < 0.42) discard;
	NORMAL = FRONT_FACING ? NORMAL : -NORMAL;   // blades are lit from the ground normal on both sides
	if (flower_mode > 0.5) {
		// petals take the region flower colour, stems keep their green
		float petal = smoothstep(0.55, 0.8, t.r);
		ALBEDO = mix(t.rgb * vec3(0.6, 0.75, 0.5), t.rgb * col * 1.6, petal);
		EMISSION = col * petal * 0.1;
	} else {
		// dark at the roots where the blades crowd together, bright at the tips
		float tip = 1.0 - fade;
		ALBEDO = t.rgb * col * 1.25 * mix(0.22, 1.12, pow(tip, 0.8));
		BACKLIGHT = col * 0.35 * tip;
		SPECULAR = 0.25;
	}
	ROUGHNESS = 0.7;
}
