// Iridescent crystal for the Crystal Dunes and Citadel (IMG_9513 / 9514 / 9515).
shader_type spatial;
render_mode cull_back, diffuse_burley, specular_schlick_ggx;
uniform vec3 base = vec3(0.86, 0.82, 0.98);
uniform float strength = 1.0;
global uniform float g_time;
varying vec3 wpos;
void vertex() { wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float f = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.5);
	float h = fract(f * 1.5 + wpos.y * 0.09 + dot(wpos.xz, vec2(0.05)) + g_time * 0.03);
	vec3 rb = 0.5 + 0.5 * cos(6.2831 * (h + vec3(0.0, 0.33, 0.67)));
	ALBEDO = base * 0.55;
	METALLIC = 0.6;
	ROUGHNESS = 0.1;
	SPECULAR = 0.8;
	EMISSION = (rb * f * 1.2 + base * 0.08) * strength;
}
