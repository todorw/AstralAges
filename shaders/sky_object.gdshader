// Moons, suns, planets: textured cards far away in the sky.
shader_type spatial;
render_mode unshaded, blend_premul_alpha, cull_disabled, shadows_disabled, depth_draw_never, fog_disabled;
uniform sampler2D tex : source_color, filter_linear_mipmap, repeat_disable;
uniform sampler2D tex_alt : source_color, filter_linear_mipmap, repeat_disable;
uniform float alt_mix = 0.0;
uniform float fade = 1.0;
uniform float brightness = 1.0;
void fragment() {
	vec4 c = mix(texture(tex, UV), texture(tex_alt, UV), alt_mix);
	ALBEDO = c.rgb * brightness * fade;
	ALPHA = c.a * fade;
}
