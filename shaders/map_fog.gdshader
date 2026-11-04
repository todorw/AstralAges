// Land you have not explored sits under a sepia haze on the map.
shader_type canvas_item;
uniform sampler2D explored : filter_linear;
void fragment() {
	vec4 c = texture(TEXTURE, UV);
	float seen = smoothstep(0.15, 0.7, texture(explored, UV).r);
	vec3 fog = mix(vec3(0.16, 0.13, 0.1), c.rgb * 0.45 + vec3(0.08, 0.065, 0.05), 0.5);
	COLOR = vec4(mix(fog, c.rgb, seen), c.a);
}
