// Trees and plants. Colour comes from the region tint map at each instance's root.
shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

#define WSIZE 6144.0
uniform sampler2D albedo_tex : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D normal_tex : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D tint_tex : source_color, filter_linear, repeat_disable;
uniform vec3 base_color = vec3(1.0);
uniform float tint_amount = 1.0;   // how much the region colour drives this surface
uniform float alpha_cut = 0.0;
uniform float wind = 0.0;
uniform float use_normal = 0.0;
uniform float use_tex = 1.0;
uniform float uv_scale = 1.0;
uniform float back_light = 0.0;
uniform float roughness = 0.85;
uniform float glow = 0.0;
uniform vec3 glow_col = vec3(1.0);
global uniform float g_time;

varying vec3 inst_tint;
varying float vary;

void vertex() {
	vec3 root = MODEL_MATRIX[3].xyz;
	vec2 uv = (root.xz + WSIZE * 0.5) / WSIZE;
	inst_tint = textureLod(tint_tex, uv, 0.0).rgb;
	vary = fract(root.x * 0.137 + root.z * 0.271);
	if (wind > 0.0) {
		float w = COLOR.a * wind;
		float p = root.x * 0.13 + root.z * 0.11 + vary * 6.0;
		VERTEX.x += sin(g_time * 1.1 + p + VERTEX.y * 0.3) * w * 0.22;
		VERTEX.z += sin(g_time * 0.8 + p * 1.3) * w * 0.16;
		VERTEX.y += sin(g_time * 2.1 + VERTEX.x * 0.8) * w * 0.05;
	}
}

void fragment() {
	vec4 t = use_tex > 0.5 ? texture(albedo_tex, UV * uv_scale) : vec4(1.0);
	if (alpha_cut > 0.0) {
		if (t.a < alpha_cut) discard;
		NORMAL = FRONT_FACING ? NORMAL : -NORMAL;  // cards keep their soft canopy normal on both sides
	}
	vec3 c = t.rgb * COLOR.rgb * base_color;
	vec3 region = mix(vec3(1.0), inst_tint * 2.2, tint_amount);
	c *= region * (0.85 + vary * 0.3);
	ALBEDO = c;
	ROUGHNESS = roughness;
	SPECULAR = 0.3;
	if (use_normal > 0.5) {
		NORMAL_MAP = texture(normal_tex, UV * uv_scale).rgb;
		NORMAL_MAP_DEPTH = 1.4;
	}
	BACKLIGHT = vec3(back_light) * c;
	if (glow > 0.0) EMISSION = glow_col * glow;
}
