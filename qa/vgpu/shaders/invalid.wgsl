// Negative validation fixture: invalid WGSL. vgpu check --require-validation
// must reject it and never silently degrade to parse-and-reflect.
@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  return vec4f(uv.x, missingSymbol, 0.0, 1.0);
}
