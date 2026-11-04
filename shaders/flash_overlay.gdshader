// Drawn over modelled characters: a red pulse when they are hit.
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_back, shadows_disabled;
uniform float flash = 0.0;
void fragment() {
	if (flash < 0.01) discard;
	ALBEDO = vec3(1.0, 0.25, 0.1) * flash * 0.8;
}
