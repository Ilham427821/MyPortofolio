import { IMG_W, IMG_H } from './config';

export const FULL_VS = `#version 300 es
in vec2 a; out vec2 v; void main(){ v = a*0.5+0.5; gl_Position = vec4(a,0.,1.); }`;

// ripple simulation: R = height now, G = height before
export const SIM_FS = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D u_state, u_mask; uniform vec2 u_texel; uniform float u_damp;
uniform vec4 u_drops[24]; uniform int u_n; uniform float u_aspect;
uniform vec4 u_view;
uniform vec2 u_res;
void main(){
  vec4 s = texture(u_state, v);
  float n = texture(u_state, v + vec2(u_texel.x,0.)).r + texture(u_state, v - vec2(u_texel.x,0.)).r
          + texture(u_state, v + vec2(0.,u_texel.y)).r + texture(u_state, v - vec2(0.,u_texel.y)).r;
  float h = (n * 0.5 - s.g) * u_damp;
  for (int i = 0; i < 24; i++) {
    if (i >= u_n) break;
    vec2 d = v - u_drops[i].xy; d.x *= u_aspect;
    float r = u_drops[i].z;
    h += u_drops[i].w * exp(-dot(d,d) / (r*r));
  }
  vec2 px = vec2(v.x, 1.0 - v.y) * u_res;
  vec2 w = (px - u_view.xy) / u_view.z / vec2(${IMG_W}.0, ${IMG_H}.0);
  float m = texture(u_mask, w).r;
  h *= mix(0.55, 1.0, m);
  o = vec4(h, s.r, 0., 1.);
}`;

// background plate
export const BG_FS = `#version 300 es
precision highp float;
out vec4 o; uniform sampler2D u_bg, u_bgN; uniform vec4 u_view; uniform vec2 u_res; uniform float u_nmix;
void main(){
  vec2 px = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  vec2 w = (px - u_view.xy) / u_view.z / vec2(${IMG_W}.0, ${IMG_H}.0);
  o = vec4(mix(texture(u_bg, w).rgb, texture(u_bgN, w).rgb, u_nmix), 1.);
}`;

// koi: a bending strip mesh, head at t = 0
export const KOI_VS = `#version 300 es
in vec2 a;
uniform vec2 u_pos; uniform float u_ang, u_len, u_wid, u_phase, u_amp, u_bend;
uniform vec4 u_view; uniform vec2 u_res; uniform vec2 u_shift;
out vec2 v;
void main(){
  float t = a.x;
  float sway = u_amp * pow(t, 1.6) * sin(u_phase - t * 5.5) + u_amp * 0.15 * sin(u_phase);
  float bend = u_bend * (t - 0.25) * (t - 0.25) * 1.6;
  vec2 local = vec2(a.y * u_wid * 0.5 + (sway + bend) * u_len, (t - 0.42) * u_len);
  float c = cos(u_ang), s = sin(u_ang);
  vec2 fwd = vec2(c, s), right = vec2(-s, c);
  vec2 world = u_pos + right * local.x - fwd * local.y + u_shift;
  vec2 px = world * u_view.z + u_view.xy;
  gl_Position = vec4(px / u_res * 2.0 - 1.0, 0., 1.); gl_Position.y *= -1.0;
  v = vec2(a.y * 0.5 + 0.5, t);
}`;

export const KOI_FS = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D u_tex, u_texN; uniform float u_shadow, u_depth, u_alpha, u_night, u_nmix, u_deep;
const vec3 WATER = vec3(0.36, 0.72, 0.80);
void main(){
  if (u_shadow > 0.5) {
    vec2 e = smoothstep(0.0, 0.1, v) * smoothstep(1.0, 0.9, v);
    float a = texture(u_tex, v, 2.5).a * 0.32 * u_alpha * e.x * e.y;
    o = vec4(vec3(0.05, 0.25, 0.36) * a, a);
  } else {
    float dp = clamp(u_deep, 0.0, 1.0);
    vec4 c = texture(u_tex, v);
    vec3 base = mix(c.rgb, texture(u_texN, v).rgb, u_nmix) / max(c.a, 1e-3);
    vec3 col = mix(base, mix(WATER * 0.95, vec3(0.06, 0.12, 0.2), u_nmix), u_depth * (1.0 - 0.7 * u_night));
    col *= mix(vec3(1.0), vec3(2.8, 1.5, 1.05), u_night * (1.0 - u_nmix));
    vec3 nb = base * 0.86;
    nb = mix(nb, vec3(dot(nb, vec3(0.3, 0.5, 0.2))), 0.1 + 0.22 * dp);
    nb = mix(nb, vec3(0.05, 0.15, 0.22), 0.18 + 0.4 * dp);
    col = mix(col, nb, u_nmix);
    float a = c.a * u_alpha * (1.0 - u_depth * 0.35) * (1.0 - 0.2 * dp * u_nmix);
    o = vec4(col * a, a);
  }
}`;

// sprite (seagull + seagull shadow)
export const SPR_VS = `#version 300 es
in vec2 a; uniform vec2 u_pos, u_size; uniform float u_rot, u_flip, u_squash, u_yaw; uniform vec4 u_view; uniform vec2 u_res;
out vec2 v; out float wy;
void main(){
  vec2 q = a * 0.5;
  float lx = q.x * u_size.x, z = lx * sin(u_yaw), pf = 1.0 / (1.0 + z / (u_size.x * 2.4));
  vec2 local = vec2(lx * cos(u_yaw) * u_flip, -q.y * u_size.y) * pf;
  float c = cos(u_rot), s = sin(u_rot);
  vec2 r = vec2(c*local.x - s*local.y, s*local.x + c*local.y); r.y *= u_squash;
  vec2 world = u_pos + r; wy = world.y;
  vec2 px = world * u_view.z + u_view.xy;
  gl_Position = vec4(px / u_res * 2.0 - 1.0, 0., 1.); gl_Position.y *= -1.0;
  v = vec2(q.x + 0.5, 0.5 - q.y);
}`;

export const SPR_FS = `#version 300 es
precision highp float;
in vec2 v; in float wy; out vec4 o; uniform sampler2D u_tex, u_texN; uniform float u_mode, u_white, u_alpha, u_night, u_flat, u_wl, u_nmix, u_submerge;
const vec3 SUB_WATER = vec3(0.36, 0.72, 0.80);
void main(){
  if (u_mode > 0.5) {
    vec2 e = smoothstep(0.0, 0.12, v) * smoothstep(1.0, 0.88, v);
    float a = texture(u_tex, v, 2.5).a * 0.34 * u_alpha * e.x * e.y;
    o = vec4(vec3(0.04, 0.22, 0.33) * a, a); return;
  }
  vec4 c = texture(u_tex, v); c.rgb = mix(c.rgb, texture(u_texN, v).rgb, u_nmix); c.rgb /= max(c.a, 1e-3);
  vec3 warm = c.rgb * vec3(1.04, 1.03, 0.96) + vec3(0.07, 0.07, 0.05);
  vec3 col = mix(c.rgb, warm, u_white);
  col *= mix(vec3(1.0), vec3(0.8, 0.82, 0.92), u_night * (1.0 - u_nmix));
  if (u_submerge > 0.001) {
    vec3 wt = mix(SUB_WATER * 0.94, vec3(0.06, 0.15, 0.24), u_night);
    col = mix(col, wt, u_submerge * (1.0 - 0.35 * u_night));
  }
  float sink = smoothstep(0.80, 0.985, v.y) * (1.0 - u_flat);
  col = mix(col, col * vec3(0.78, 0.92, 0.98), sink * 0.6);
  float a = c.a * (1.0 - sink * 0.55) * (1.0 - u_submerge * 0.22) * u_alpha;
  if (u_wl < 1e8) { float under = smoothstep(u_wl - 4.0, u_wl + 2.0, wy); a *= 1.0 - under; col = mix(col, col * vec3(0.8, 0.93, 0.98), smoothstep(u_wl - 26.0, u_wl, wy) * 0.8); }
  o = vec4(col * a, a);
}`;

// final: refract the scene through the ripples + specular + caustics + night mood
export const OUT_FS = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D u_scene, u_h, u_mask; uniform vec2 u_htexel; uniform float u_refr, u_shine;
uniform vec4 u_view; uniform vec2 u_res;
uniform float u_time, u_caus, u_causSize, u_glint, u_sun, u_curLight, u_curSize, u_curOn, u_night;
uniform vec2 u_cur, u_moon; uniform vec4 u_lan[5]; uniform vec4 u_name; uniform float u_nmix;
const float TAU = 6.28318530718;
float caustic(vec2 p, float t){
  vec2 i = p; float c = 1.0; float inten = 0.005;
  for (int n = 0; n < 5; n++) {
    float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= 5.0; c = 1.17 - pow(c, 1.4);
  return pow(abs(c), 8.0);
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  float hl = texture(u_h, v - vec2(u_htexel.x,0.)).r, hr = texture(u_h, v + vec2(u_htexel.x,0.)).r;
  float hd = texture(u_h, v - vec2(0.,u_htexel.y)).r, hu = texture(u_h, v + vec2(0.,u_htexel.y)).r;
  float h = texture(u_h, v).r;
  vec2 g = vec2(hr - hl, hu - hd);
  vec2 px = vec2(v.x, 1.0 - v.y) * u_res;
  vec2 w = (px - u_view.xy) / u_view.z / vec2(${IMG_W}.0, ${IMG_H}.0);
  float m = texture(u_mask, w).r;
  vec2 uv = v + g * 0.045 * u_refr * m;
  vec3 col = texture(u_scene, uv).rgb;
  vec2 dc = (px - u_cur) / (160.0 * u_curSize);
  float spot = exp(-dot(dc, dc)) * u_curOn * (1.0 - u_night);
  vec2 wp = w * vec2(${IMG_W}.0, ${IMG_H}.0) + g * 900.0 * u_refr;
  vec2 cp = wp / (230.0 * u_causSize) - 250.0;
  float ca = caustic(cp, u_time * 0.5 + 23.0);
  float ca2 = caustic(cp * 1.3 + 1.7, u_time * 0.37 + 11.0);
  float cs = clamp(ca * 0.7 + ca2 * 0.5, 0.0, 1.6);
  col += mix(vec3(0.9, 1.0, 1.0), vec3(0.45, 0.7, 0.85), u_night * u_nmix) * smoothstep(0.05, 1.1, cs) * 0.75 * u_caus * m * (1.0 + spot * 2.5 * u_curLight) * (1.0 - 0.55 * u_night * u_nmix);
  vec2 cid = floor(px / 11.0), f = fract(px / 11.0) - 0.5;
  vec2 jit = vec2(hash(cid), hash(cid + 7.3)) - 0.5;
  vec2 dd = f - jit * 0.6;
  float life = fract(u_time * 0.6 + hash(cid + 3.1));
  float twk = sin(life * 3.14159);
  float where = smoothstep(0.35, 0.95, cs * 0.55 + length(g) * 10.0 + spot * 0.4);
  float star = exp(-dot(dd, dd) * 140.0) + exp(-abs(dd.x) * 60.0 - abs(dd.y) * 9.0) * 0.35 + exp(-abs(dd.y) * 60.0 - abs(dd.x) * 9.0) * 0.35;
  float gl = star * twk * where * step(0.82, hash(cid + 19.0 + floor(u_time * 0.6 + hash(cid + 3.1))));
  col += vec3(1.0, 0.98, 0.92) * gl * 1.3 * u_glint * m;
  col += vec3(1.0, 0.97, 0.9) * spot * 0.22 * u_curLight;
  vec3 n = normalize(vec3(-g * 7.0, 1.0));
  vec3 L = normalize(vec3(-0.55, 0.6, 0.6));
  float spec = pow(max(dot(reflect(-L, n), vec3(0.,0.,1.)), 0.0), 90.0);
  float lit = dot(n, L) - dot(vec3(0.,0.,1.), L);
  col += (spec * 0.5 + max(lit, 0.0) * 0.35 + min(lit, 0.0) * 0.18) * u_shine * m;
  col += h * 0.10 * u_shine * m;
  if (u_night > 0.001) {
    float mw = smoothstep(0.55, 0.95, m);
    vec3 nc = mix(col * mix(vec3(0.24, 0.28, 0.46), vec3(0.24, 0.4, 0.55), mw), col, u_nmix);
    nc += vec3(0.015, 0.025, 0.07) * (0.3 + v.y) * mw;
    vec2 mq = (wp + g * 700.0 * u_refr - u_moon) / vec2(115.0, 240.0);
    float mr = length(mq);
    float bands = pow(0.5 + 0.5 * sin(wp.y * 0.09 + u_time * 1.6 + sin(wp.x * 0.03 + u_time * 0.7) * 0.7 + h * 25.0), 2.5);
    float moonGlow = (exp(-mr * mr * 3.0) * (0.45 + 0.7 * bands) + exp(-mr * 1.1) * 0.12) * mw;
    nc += vec3(0.78, 0.86, 1.0) * moonGlow * mix(0.5, 0.22, u_nmix);
    vec3 Lm = normalize(vec3(0.35, -0.5, 0.8));
    float sm = pow(max(dot(reflect(-Lm, n), vec3(0., 0., 1.)), 0.0), 40.0);
    nc += vec3(0.7, 0.82, 1.0) * (sm * 0.6 + length(g) * 2.5) * u_shine * mw;
    vec2 gc = floor(px / 5.0), gf = fract(px / 5.0) - 0.5;
    float r1 = hash(gc + 41.0), ph = fract(u_time * (0.35 + r1 * 0.6) + hash(gc + 5.0));
    float tw = pow(max(0.0, sin(ph * 6.2832)), 10.0);
    float dens = 0.988 - min(0.05, moonGlow * 0.12 + length(g) * 1.5);
    float sp = tw * step(dens, hash(gc + 13.0)) * exp(-dot(gf, gf) * 26.0);
    vec3 sc = mix(vec3(0.85, 0.92, 1.0), vec3(1.0, 0.85, 0.98), hash(gc + 2.0));
    nc += sc * sp * 0.9 * u_glint * mw * (1.0 - 0.75 * u_nmix);
    vec2 bc = floor(px / 23.0), bf = fract(px / 23.0) - 0.5 - (vec2(hash(bc), hash(bc + 3.0)) - 0.5) * 0.5;
    float bt = pow(max(0.0, sin(fract(u_time * 0.25 + hash(bc + 9.0)) * 6.2832)), 6.0);
    float bstar = (exp(-dot(bf, bf) * 260.0) + exp(-abs(bf.x) * 90.0 - abs(bf.y) * 12.0) * 0.5 + exp(-abs(bf.y) * 90.0 - abs(bf.x) * 12.0) * 0.5);
    nc += vec3(0.9, 0.95, 1.0) * bstar * bt * step(0.95, hash(bc + 21.0)) * 0.8 * u_glint * mw;
    nc += vec3(0.8, 0.88, 1.0) * gl * 0.45 * u_glint * m;
    vec3 warm = vec3(1.0, 0.62, 0.3);
    for (int i = 0; i < 5; i++) {
      vec4 L = u_lan[i];
      if (L.z <= 0.0) continue;
      vec2 d = (px - L.xy) / L.z;
      float f = exp(-dot(d, d) * 0.55) * L.w;
      nc = nc * (1.0 + warm * f * 1.1) + warm * f * (0.06 + length(g) * 3.0);
    }
    vec2 dn = (px - u_name.xy) / u_name.zw;
    float nf = exp(-dot(dn, dn) * 1.4);
    nc = mix(nc, nc * vec3(1.6, 0.95, 0.5), nf * 0.85) + vec3(1.0, 0.55, 0.22) * nf * 0.24;
    col = mix(col, nc, u_night);
  }
  o = vec4(col, 1.);
}`;

export const SUN_FS = `#version 300 es
precision highp float;
out vec4 o; uniform vec2 u_res; uniform float u_sun, u_time;
void main(){
  vec2 p = gl_FragCoord.xy / u_res; p.y = 1.0 - p.y;
  float asp = u_res.x / u_res.y;
  vec2 q = vec2(p.x * asp, p.y);
  float d = length(q - vec2(-0.05, -0.12));
  float glow = exp(-d * d * 2.2) * 0.55 + exp(-d * 5.0) * 0.35;
  float a = atan(q.y + 0.12, q.x + 0.05);
  float rays = 0.5 + 0.5 * sin(a * 22.0 + sin(a * 7.0 + u_time * 0.15) * 2.0 + u_time * 0.05);
  rays = pow(rays, 3.0) * exp(-d * 1.4) * 0.35;
  float k = (glow + rays) * u_sun * clamp(asp, 0.55, 1.0);
  o = vec4(vec3(1.0, 0.96, 0.84) * k, k * 0.0);
}`;

export const TITLE_FS = `#version 300 es
precision highp float;
out vec4 o; uniform sampler2D u_tex; uniform vec2 u_res; uniform float u_k;
void main(){ o = texture(u_tex, vec2(gl_FragCoord.x / u_res.x, 1.0 - gl_FragCoord.y / u_res.y)) * u_k; }`;
