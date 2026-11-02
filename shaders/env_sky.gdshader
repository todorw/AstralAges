// Cheap sky used only for reflections and ambient. The visible sky is shaders/sky.gdshader.
shader_type sky;
uniform vec3 zenith; uniform vec3 horizon; uniform vec3 sun_dir; uniform vec3 sun_col;
void sky() {
	float y = max(EYEDIR.y, 0.0);
	COLOR = mix(horizon, zenith, pow(y, 0.5));
	COLOR += sun_col * pow(max(dot(EYEDIR, sun_dir), 0.0), 40.0) * 2.0;
	if (EYEDIR.y < 0.0) COLOR = mix(horizon, horizon * 0.25, min(1.0, -EYEDIR.y * 4.0));
}
