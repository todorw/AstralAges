// Sea, lakes and rivers share this shader. flow_mode: 0 still water, 1 flowing ribbon.
shader_type spatial;
render_mode blend_mix, cull_disabled, depth_draw_always, diffuse_burley, specular_schlick_ggx, shadows_disabled;

#define WSIZE 6144.0
uniform sampler2D height_tex : filter_linear, repeat_disable;
uniform sampler2D water_tex : source_color, filter_linear, repeat_disable;
uniform sampler2D noise_tex : filter_linear_mipmap, repeat_enable;
uniform float level = 0.0;
uniform float flow_mode = 0.0;
uniform float star_mode = 0.0;
uniform vec3 style_color = vec3(1.0);
global uniform float g_time;

varying vec3 wpos;
varying vec2 ruv;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	ruv = UV;
	if (flow_mode < 0.5) {
		float a = textureLod(noise_tex, wpos.xz * 0.02 + g_time * 0.01, 0.0).r;
		VERTEX.y += (sin(wpos.x * 0.12 + g_time * 0.9 + a * 6.0) + sin(wpos.z * 0.17 - g_time * 0.7)) * 0.05;
	}
}

float star_field(vec2 p, float dens) {
	vec2 c = floor(p), f = fract(p) - 0.5;
	vec4 h = texture(noise_tex, (c + 0.5) * 0.0173);
	float tw = 0.5 + 0.5 * sin(g_time * (1.2 + h.g * 3.0) + h.r * 30.0);
	return step(1.0 - dens, h.b) * smoothstep(0.4, 0.0, length(f - (h.rg - 0.5) * 0.5)) * tw;
}

void fragment() {
	vec2 uv = (wpos.xz + WSIZE * 0.5) / WSIZE;
	vec4 wc = texture(water_tex, uv);
	vec3 base = wc.rgb * style_color;
	float glow = wc.a;
	float depth = max(level - texture(height_tex, uv).r, 0.0);
	float dist = length(wpos - CAMERA_POSITION_WORLD);
	if (flow_mode > 0.5) depth = 2.0;

	float t = g_time;
	vec2 flow = flow_mode > 0.5 ? vec2(0.0, -t * 0.22) : vec2(0.0);
	vec2 q = flow_mode > 0.5 ? ruv * vec2(1.0, 0.06) + flow : wpos.xz;
	float sc = flow_mode > 0.5 ? 2.0 : 0.05;
	vec2 n1 = texture(noise_tex, q * sc + vec2(t * 0.013, t * 0.008)).rg - 0.5;
	vec2 n2 = texture(noise_tex, q * sc * 2.7 - vec2(t * 0.021, -t * 0.012)).ba - 0.5;
	vec2 n3 = texture(noise_tex, q * sc * 7.0 + vec2(-t * 0.03, t * 0.02)).rg - 0.5;
	float amp = mix(0.5, 0.2, smoothstep(40.0, 500.0, dist));
	// far away the small ripples tile visibly, swap them for long swells
	float far_w = smoothstep(120.0, 700.0, dist);
	vec2 n4 = texture(noise_tex, q * sc * 0.09 + vec2(t * 0.004, -t * 0.003)).rg - 0.5;
	vec2 nn = mix((n1 * 1.0 + n2 * 0.7 + n3 * 0.4) * amp, n4 * 0.42, far_w);
	vec3 wn = normalize(vec3(nn.x, 1.0, nn.y));
	NORMAL = normalize((VIEW_MATRIX * vec4(wn, 0.0)).xyz);

	vec3 deep = base * 0.3;
	vec3 shallow = mix(base * 1.4, base + vec3(0.1), 0.4);
	vec3 col = mix(shallow, deep, smoothstep(0.3, 7.0, depth));
	float alpha = mix(0.72, 0.95, smoothstep(0.0, 4.0, depth));
	if (depth < 0.02) alpha *= smoothstep(0.0, 0.02, depth);
	ALPHA = alpha;
	ROUGHNESS = 0.07 + length(nn) * 0.25;
	SPECULAR = 0.65;
	METALLIC = 0.0;

	// shoreline foam, glowing in bioluminescent regions
	float ripple = sin(depth * 2.6 - t * 1.1 + n1.x * 7.0) * 0.5 + 0.5;
	float foam = smoothstep(1.3, 0.1, depth) * smoothstep(0.42, 0.72, ripple + n2.y) * step(flow_mode, 0.5);
	ALBEDO = mix(col, vec3(0.9), foam * (1.0 - glow));
	vec3 em = base * foam * glow * 6.0;

	// sparkling glints and star fields on the surface
	float sp = 0.0;
	vec2 sq = (flow_mode > 0.5 ? ruv * vec2(9.0, 9.0) : wpos.xz * 0.5) + nn * 2.0;
	if ((glow > 0.02 || star_mode > 0.5) && dist < 900.0) {
		float amt = max(glow, star_mode);
		sp = star_field(sq + vec2(0.0, flow.y * (flow_mode > 0.5 ? 16.0 : 0.0)), 0.24 * amt);
		sp += star_field(sq * 2.3 + 11.0 + vec2(0.0, flow.y * (flow_mode > 0.5 ? 34.0 : 0.0)), 0.3 * amt) * 0.6;
		vec3 sc2 = mix(vec3(0.5, 0.65, 1.0), vec3(1.0, 0.65, 0.95), n2.x + 0.5);
		em += (sc2 + base) * sp * 2.6;
		// patches of soft glow, like nebulae under the current
		float neb = smoothstep(0.1, 0.5, n1.x + n2.y * 0.6 + 0.2);
		em += base * neb * amt * 0.65;
	}
	EMISSION = em;
}
