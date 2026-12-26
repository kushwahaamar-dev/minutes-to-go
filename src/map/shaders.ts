/** Joints are looked up in textures this wide. */
export const JOINT_ROW = 2048;

/**
 * Streets are drawn into a field of four channels, each kept with MAX blending so that
 * pieces that meet never darken one another. Red: quiet street coverage. Green: second tier
 * coverage. Blue: how far inside (above 0) or outside (below 0) the lit street a point is,
 * in pixels. Alpha: the brightness of the lit street. The composite turns the field into colour.
 */
export const STREET_VERT = `#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;
in vec2 a_corner;
in vec2 a_p0;
in vec2 a_p1;
in vec2 a_s;
in uvec2 a_joint;
in vec2 a_line;
uniform mat4 u_mvp;
uniform vec2 u_viewport;
uniform usampler2D u_open0;
uniform usampler2D u_open1;
uniform usampler2D u_unsure0;
uniform usampler2D u_unsure1;
uniform vec2 u_reach;
uniform float u_widths[6];
uniform vec3 u_scale;
uniform vec3 u_floor;
uniform vec3 u_fade;
uniform vec3 u_boost;
uniform float u_range;
out vec2 v_local;
flat out vec4 v_geo;
flat out vec4 v_sc;
flat out float v_second;
flat out vec3 v_s;
flat out vec4 v_open;
flat out vec4 v_unsure;

float at(usampler2D t, uint j) {
  return float(texelFetch(t, ivec2(int(j & 2047u), int(j >> 11u)), 0).r) * 0.1;
}

float nearest(vec2 ends, float len, vec2 s) {
  return min(min(ends.x + s.x, ends.y + len - s.x), min(ends.x + s.y, ends.y + len - s.y));
}

void main() {
  vec4 c0 = u_mvp * vec4(a_p0, 0.0, 1.0);
  vec4 c1 = u_mvp * vec4(a_p1, 0.0, 1.0);
  vec2 q0 = c0.xy / c0.w * 0.5 * u_viewport;
  vec2 q1 = c1.xy / c1.w * 0.5 * u_viewport;
  vec2 d = q1 - q0;
  float len = length(d);
  vec2 dir = len > 1e-5 ? d / len : vec2(1.0, 0.0);
  vec2 normal = vec2(-dir.y, dir.x);

  float W = u_widths[int(a_line.y + 0.5)];
  float wq = W * u_scale.x;
  float wu = W * u_scale.y;
  float wl = W * u_scale.z;
  float hq = 0.5 * max(wq, u_floor.x);
  float hu = 0.5 * max(wu, u_floor.y);
  float hl = 0.5 * max(wl, u_floor.z);
  float sq = mix(1.0, min(1.0, wq / u_floor.x * u_boost.x), u_fade.x);
  float su = mix(1.0, min(1.0, wu / u_floor.y * u_boost.y), u_fade.y);
  float sl = mix(1.0, min(1.0, wl / u_floor.z * u_boost.z), u_fade.z);

  vec2 o = vec2(at(u_open0, a_joint.x), at(u_open0, a_joint.y));
  vec2 n = vec2(at(u_open1, a_joint.x), at(u_open1, a_joint.y));
  vec2 uo = vec2(at(u_unsure0, a_joint.x), at(u_unsure0, a_joint.y));
  vec2 un = vec2(at(u_unsure1, a_joint.x), at(u_unsure1, a_joint.y));
  float L = a_line.x;
  bool lit = nearest(o, L, a_s) <= u_reach.x || nearest(n, L, a_s) <= u_reach.y;
  bool second = nearest(uo, L, a_s) <= u_reach.x || nearest(un, L, a_s) <= u_reach.y;

  float pad = hq + 1.5;
  if (second) pad = max(pad, hu + 2.0);
  if (lit) pad = max(pad, hl + u_range + 1.0);

  float along = mix(-pad, len + pad, a_corner.x);
  float across = a_corner.y * pad;
  vec2 at_ = q0 + dir * along + normal * across;
  gl_Position = vec4(at_ / (0.5 * u_viewport), 0.0, 1.0);
  v_local = vec2(along, across);
  v_geo = vec4(len, hq, hu, hl);
  v_sc = vec4(sq, sl, lit ? 1.0 : 0.0, second ? 1.0 : 0.0);
  v_second = su;
  v_s = vec3(a_s, L);
  v_open = vec4(o, n);
  v_unsure = vec4(uo, un);
}`;

export const STREET_FRAG = `#version 300 es
precision highp float;
in vec2 v_local;
flat in vec4 v_geo;
flat in vec4 v_sc;
flat in float v_second;
flat in vec3 v_s;
flat in vec4 v_open;
flat in vec4 v_unsure;
uniform float u_ppm;
uniform vec4 u_radii;
uniform float u_range;
uniform vec4 u_dash;
uniform vec3 u_outline;
out vec4 outColor;

float cut(vec4 dd, float sm, float over) {
  float L = v_s.z;
  float extra = abs(over) / u_ppm;
  float dOld = min(dd.x + sm, dd.y + L - sm) + extra;
  float dNew = min(dd.z + sm, dd.w + L - sm) + extra;
  float eOld = (u_radii.x - dOld) * u_ppm;
  float eNew = (u_radii.y - dNew) * u_ppm;
  float eOut = (min(u_radii.x, u_radii.z) - dOld) * u_ppm;
  float eIn = (min(u_radii.y, u_radii.w) - dNew) * u_ppm;
  return max(max(min(eOld, eNew), eOut), eIn);
}

void main() {
  float len = v_geo.x;
  float along = v_local.x;
  float v = v_local.y;
  float clamped = clamp(along, 0.0, len);
  float over = along - clamped;
  float r = length(vec2(over, v));
  float sm = mix(v_s.x, v_s.y, len > 1e-4 ? clamped / len : 0.0);

  float quiet = clamp(max(v_geo.y, 0.5) - r + 0.5, 0.0, 1.0) * v_sc.x;

  float second = 0.0;
  float eLit = -u_range;
  float bright = 0.0;
  float cutLit = -1e9;
  if (v_sc.z > 0.5) {
    cutLit = cut(v_open, sm, over);
    eLit = min(max(v_geo.w, 0.5) - r, cutLit);
    bright = eLit > -u_range ? v_sc.y : 0.0;
  }
  if (v_sc.w > 0.5) {
    float cutSecond = min(cut(v_unsure, sm, over), -cutLit);
    float u = sm * u_ppm;
    float h = max(v_geo.z, 0.5);
    float period = u_dash.x + u_dash.y;
    float p = mod(u, period);
    float dash = clamp(min(p, u_dash.x - p) + 0.5, 0.0, 1.0);
    float line = dash * clamp(h - r + 0.5, 0.0, 1.0);
    float ring = clamp(min(h - r, r - (h - u_dash.z)) + 0.5, 0.0, 1.0) * dash;
    float q = mod(u + v, u_dash.w);
    float stripe = clamp(min(q, u_outline.x - q) + 0.5, 0.0, 1.0) * clamp(1.0 - abs(over), 0.0, 1.0);
    float inner = clamp(h - u_dash.z - r + 0.5, 0.0, 1.0);
    float wide = smoothstep(u_outline.y, u_outline.z, 2.0 * v_geo.z);
    second = mix(line, max(ring, stripe * inner), wide) * clamp(cutSecond + 0.5, 0.0, 1.0) * v_second;
  }
  float field = clamp((eLit + u_range) / (u_range + 2.0), 0.0, 1.0);
  if (max(quiet, max(second, bright)) < 0.002) discard;
  outColor = vec4(quiet, second, field, bright);
}`;

export const COMPOSITE_VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const COMPOSITE_FRAG = `#version 300 es
precision highp float;
uniform sampler2D u_field;
uniform sampler2D u_glowMap;
uniform vec3 u_quiet;
uniform vec3 u_unsure;
uniform vec3 u_lit;
uniform vec3 u_casing;
uniform vec3 u_glow;
uniform vec2 u_look;
uniform vec2 u_size;
uniform float u_range;
out vec4 outColor;

vec4 over(vec4 top, vec4 under) { return top + under * (1.0 - top.a); }

void main() {
  vec4 f = texelFetch(u_field, ivec2(gl_FragCoord.xy), 0);
  float e = f.b * (u_range + 2.0) - u_range;
  float a = clamp(texture(u_glowMap, gl_FragCoord.xy / u_size).r * 4.0, 0.0, 1.0) * u_look.x;
  vec4 c = vec4(u_quiet * f.r, f.r);
  c = over(vec4(u_unsure * f.g, f.g), c);
  c = over(vec4(u_glow * a, a), c);
  float casing = clamp(e + u_look.y + 0.5, 0.0, 1.0) * smoothstep(0.7, 1.0, f.a);
  c = over(vec4(u_casing * casing, casing), c);
  float fill = clamp(e + 0.5, 0.0, 1.0) * f.a;
  c = over(vec4(u_lit * fill, fill), c);
  outColor = c;
}`;

/** Lit coverage of the field, averaged over 4 x 4 pixels. */
export const LOW_FRAG = `#version 300 es
precision highp float;
uniform sampler2D u_field;
uniform float u_range;
out vec4 outColor;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) * 4;
  float sum = 0.0;
  for (int y = 0; y < 4; y++)
    for (int x = 0; x < 4; x++) {
      vec4 f = texelFetch(u_field, p + ivec2(x, y), 0);
      float e = f.b * (u_range + 2.0) - u_range;
      sum += clamp(e + 0.5, 0.0, 1.0) * f.a;
    }
  outColor = vec4(sum / 16.0);
}`;

/** One direction of a Gaussian blur, nine taps. */
export const BLUR_FRAG = `#version 300 es
precision highp float;
uniform sampler2D u_source;
uniform vec2 u_step;
uniform vec2 u_size;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / u_size;
  float sum = 0.0;
  float total = 0.0;
  for (int k = -4; k <= 4; k++) {
    float w = exp(-float(k * k) / 8.0);
    sum += w * texture(u_source, uv + u_step * float(k)).r;
    total += w;
  }
  outColor = vec4(sum / total);
}`;

export const GROUND_VERT = `#version 300 es
in vec2 a_pos;
uniform mat4 u_mvp;
void main() {
  gl_Position = u_mvp * vec4(a_pos, 0.0, 1.0);
}`;

export const GROUND_FRAG = `#version 300 es
precision mediump float;
uniform vec3 u_color;
out vec4 outColor;
void main() {
  outColor = vec4(u_color, 1.0);
}`;
