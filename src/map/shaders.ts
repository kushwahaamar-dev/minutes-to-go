/** Joints are looked up in textures this wide. */
export const JOINT_ROW = 2048;

/**
 * Streets are drawn into a field of four channels, each kept with MAX blending so that
 * pieces that meet never darken one another. Red: quiet streets. Green: streets where only
 * an unsure toilet is within the walk. Blue: the tone under the lit streets. Alpha: the lit
 * streets. The composite turns the field into colour.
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
uniform float u_cap;
uniform vec2 u_tone;
uniform float u_reveal[6];
out vec2 v_local;
flat out vec4 v_geo;
flat out vec4 v_sc;
flat out float v_second;
flat out float v_toned;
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

  int kind = int(a_line.y + 0.5);
  float W = u_widths[kind];
  float k = u_reveal[kind];
  float wq = W * u_scale.x;
  float wu = W * u_scale.y;
  float wl = W * u_scale.z;
  float hq = 0.5 * max(wq, u_floor.x);
  float hu = 0.5 * max(min(wu, u_cap), u_floor.y);
  float hl = 0.5 * max(wl, u_floor.z);
  float sq = mix(1.0, min(1.0, wq / u_floor.x * u_boost.x), u_fade.x) * k;
  float su = mix(1.0, min(1.0, min(wu, u_cap) / u_floor.y * u_boost.y), u_fade.y) * k;
  float sl = mix(1.0, min(1.0, wl / u_floor.z * u_boost.z), u_fade.z) * k;

  vec2 o = vec2(at(u_open0, a_joint.x), at(u_open0, a_joint.y));
  vec2 n = vec2(at(u_open1, a_joint.x), at(u_open1, a_joint.y));
  vec2 uo = vec2(at(u_unsure0, a_joint.x), at(u_unsure0, a_joint.y));
  vec2 un = vec2(at(u_unsure1, a_joint.x), at(u_unsure1, a_joint.y));
  float L = a_line.x;
  bool lit = nearest(o, L, a_s) <= u_reach.x || nearest(n, L, a_s) <= u_reach.y;
  bool second = nearest(uo, L, a_s) <= u_reach.x || nearest(un, L, a_s) <= u_reach.y;

  // Footpaths and steps are no part of the tone: it follows roads.
  bool road = kind != 2 && kind != 3;
  bool toned = lit && road && u_tone.x > 0.0;
  if (k < 0.004 && !toned) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  float pad = hq + 1.5;
  if (second) pad = max(pad, hu + 2.0);
  if (lit) pad = max(pad, hl + (toned ? u_tone.x : 0.0) + 1.5);

  float along = mix(-pad, len + pad, a_corner.x);
  float across = a_corner.y * pad;
  vec2 at_ = q0 + dir * along + normal * across;
  gl_Position = vec4(at_ / (0.5 * u_viewport), 0.0, 1.0);
  v_local = vec2(along, across);
  v_geo = vec4(len, hq, hu, hl);
  v_sc = vec4(sq, sl, lit ? 1.0 : 0.0, second ? 1.0 : 0.0);
  v_toned = toned ? 1.0 : 0.0;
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
flat in float v_toned;
flat in vec3 v_s;
flat in vec4 v_open;
flat in vec4 v_unsure;
uniform float u_ppm;
uniform vec4 u_radii;
uniform vec2 u_dash;
uniform vec2 u_tone;
out vec4 outColor;

// Pixels inside the reach (above 0) or outside it, along the street, from the walk at both ends.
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

float edge(float e) { return clamp(e + 0.5, 0.0, 1.0); }

void main() {
  float len = v_geo.x;
  float along = v_local.x;
  float clamped = clamp(along, 0.0, len);
  float over = along - clamped;
  float r = length(vec2(over, v_local.y));
  float sm = mix(v_s.x, v_s.y, len > 1e-4 ? clamped / len : 0.0);

  float quiet = edge(max(v_geo.y, 0.5) - r) * v_sc.x;

  float lit = 0.0;
  float tone = 0.0;
  float cutLit = -1e9;
  if (v_sc.z > 0.5) {
    cutLit = cut(v_open, sm, over);
    float h = max(v_geo.w, 0.5);
    lit = edge(min(h - r, cutLit)) * v_sc.y;
    if (v_toned > 0.5) tone = edge(min(h + u_tone.x - r, cutLit + u_tone.x));
  }

  float second = 0.0;
  if (v_sc.w > 0.5) {
    float cutSecond = min(cut(v_unsure, sm, over), -cutLit);
    float p = mod(sm, u_dash.y);
    float dash = edge(min(p, u_dash.x - p) * u_ppm);
    second = dash * edge(max(v_geo.z, 0.5) - r) * edge(cutSecond) * v_second;
  }
  if (max(max(quiet, second), max(tone, lit)) < 0.002) discard;
  outColor = vec4(quiet, second, tone, lit);
}`;

export const COMPOSITE_VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Stage 0 lays the tone down, before the water goes over it. Stage 1 draws the streets. */
export const COMPOSITE_FRAG = `#version 300 es
precision highp float;
uniform sampler2D u_field;
uniform vec3 u_quiet;
uniform vec3 u_unsure;
uniform vec3 u_lit;
uniform vec3 u_tone;
uniform float u_toneAlpha;
uniform int u_stage;
out vec4 outColor;

vec4 over(vec4 top, vec4 under) { return top + under * (1.0 - top.a); }

void main() {
  vec4 f = texelFetch(u_field, ivec2(gl_FragCoord.xy), 0);
  if (u_stage == 0) {
    float a = f.b * u_toneAlpha;
    outColor = vec4(u_tone * a, a);
    return;
  }
  vec4 c = vec4(u_quiet * f.r, f.r);
  c = over(vec4(u_unsure * f.g, f.g), c);
  c = over(vec4(u_lit * f.a, f.a), c);
  outColor = c;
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
