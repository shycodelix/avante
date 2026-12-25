// FAIL-BEFORE shader: same original QA-only gradient with the vertical axis
// deliberately inverted. The golden pixel check must reject it. Never used by
// any production renderer.

fn ps2Quantize(c: vec3f) -> vec3f {
  return floor(clamp(c, vec3f(0.0), vec3f(1.0)) * 31.0 + 0.5) / 31.0;
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let x = clamp(uv.x, 0.0, 1.0);
  let y = 1.0 - clamp(uv.y, 0.0, 1.0);
  let indigo = vec3f(0.10, 0.12, 0.34);
  let violet = vec3f(0.38, 0.28, 0.52);
  let rose = vec3f(0.78, 0.38, 0.42);
  let amber = vec3f(0.98, 0.66, 0.34);
  let fog = vec3f(0.62, 0.58, 0.60);
  var band = indigo;
  if (y >= 0.20) { band = violet; }
  if (y >= 0.40) { band = rose; }
  if (y >= 0.60) { band = amber; }
  if (y >= 0.80) { band = fog; }
  let veil = mix(0.0, 0.25, x) * (0.35 + 0.65 * smoothstep(0.0, 1.0, y));
  let mixed = mix(band, fog, veil);
  return vec4f(ps2Quantize(mixed), 1.0);
}
