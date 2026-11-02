// All sculpted characters. Paint lives in the vertices: COLOR.rgb albedo, COLOR.a metal,
// UV.x roughness, UV.y pattern id / 16. UV2 is a rest-pose projection so patterns stay on the body.
shader_type spatial;
render_mode cull_back, diffuse_burley, specular_schlick_ggx;
uniform sampler2D noise_tex : filter_linear_mipmap, repeat_enable;
uniform float hit_flash = 0.0;
uniform float dissolve = 0.0;
uniform vec3 tint = vec3(1.0);
global uniform float g_time;

void fragment() {
	float pattern = floor(UV.y * 16.0 + 0.5);
	vec3 c = COLOR.rgb * tint;
	float metal = COLOR.a;
	float rough = UV.x;
	vec3 em = vec3(0.0);
	vec2 p = UV2;
	float n = texture(noise_tex, p * 1.6).r;
	float nf = texture(noise_tex, p * 7.0).g;
	if (dissolve > 0.0 && n * 0.7 + nf * 0.3 < dissolve) discard;
	float fres = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.5);
	if (pattern < 0.5) {
		c *= 0.92 + nf * 0.16;
	} else if (pattern < 1.5) { // cloth weave
		float w = sin(p.x * 620.0) * sin(p.y * 620.0);
		c *= 0.86 + w * 0.08 + n * 0.28;
	} else if (pattern < 2.5) { // chainmail rings
		vec2 q = p * vec2(70.0, 90.0);
		q.x += mod(floor(q.y), 2.0) * 0.5;
		vec2 f = fract(q) - 0.5;
		float r = length(f);
		float ring = smoothstep(0.5, 0.42, r) * smoothstep(0.14, 0.24, r);
		c *= mix(0.12, 1.2, ring);
		rough += (1.0 - ring) * 0.4;
	} else if (pattern < 3.5) { // leather
		c *= 0.7 + n * 0.5 + nf * 0.25;
		rough *= 0.8 + nf * 0.4;
	} else if (pattern < 4.5) { // scale
		vec2 q = p * vec2(40.0, 30.0);
		q.x += mod(floor(q.y), 2.0) * 0.5;
		float s = length(fract(q) - vec2(0.5, 0.0));
		c *= 0.6 + smoothstep(0.7, 0.3, s) * 0.7;
	} else if (pattern < 5.5) { // glitter, every sequin catches the light on its own schedule
		vec2 q = p * 110.0;
		vec2 cl = floor(q);
		vec4 h = textureLod(noise_tex, (cl + 0.5) * 0.0173, 0.0);
		float tw = pow(max(0.0, sin(dot(VIEW, h.rgb * 6.0) * 7.0 + g_time * (0.5 + h.a) + h.r * 30.0)), 22.0);
		float sq = smoothstep(0.55, 0.2, length(fract(q) - 0.5));
		c *= 0.45 + h.b * 0.7;
		em += mix(vec3(1.0, 0.9, 0.7), vec3(0.6, 0.75, 1.0), h.g) * tw * sq * 5.0;
		rough = 0.25;
	} else if (pattern < 6.5) { // crushed velvet: deep folds and a soft rim sheen
		float folds = texture(noise_tex, p * vec2(1.1, 0.5) + 0.1).a;
		c *= 0.42 + folds * 1.0 + n * 0.3;
		c += COLOR.rgb * fres * 0.5;
	} else if (pattern < 7.5) { // engraved plate: filigree cut into the metal
		float fil = texture(noise_tex, p * vec2(3.0, 2.4)).a;
		float line = smoothstep(0.08, 0.02, abs(fil - 0.55));
		c *= 1.0 - line * 0.75;
		rough += line * 0.3 + nf * 0.05;
		c *= 0.9 + n * 0.2;
	} else if (pattern < 8.5) { // glow
		em += c * 3.2 * (0.8 + 0.2 * sin(g_time * 3.0 + n * 6.0));
	} else if (pattern < 9.5) { // opal
		float h = fract(fres * 1.4 + n * 1.2 + nf * 0.5 + g_time * 0.02);
		vec3 rb = 0.5 + 0.5 * cos(6.2831 * (h + vec3(0.0, 0.33, 0.67)));
		c = mix(c, rb, 0.55);
		em += rb * fres * 0.6;
	}
	ALBEDO = c;
	METALLIC = metal;
	ROUGHNESS = clamp(rough, 0.04, 1.0);
	EMISSION = em + vec3(1.0, 0.25, 0.1) * hit_flash * 2.0;
}
