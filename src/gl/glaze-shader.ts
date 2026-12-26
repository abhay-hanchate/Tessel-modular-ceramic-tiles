/** GLSL shared by every ceramic surface in the scene. */

export const NOISE = /* glsl */ `
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){ return vnoise(p)*.55 + vnoise(p*2.1+7.3)*.3 + vnoise(p*4.3+1.7)*.15; }
`

/** Moves one instanced tile: assemble, ripple, flip, lift, then fold onto a cylinder. */
export const FIELD_VERTEX = /* glsl */ `
attribute vec2 local;
attribute vec4 iPlace;   // x, z, rotation, random
attribute vec4 iFrom;    // glaze rgb, lift
attribute vec4 iTo;
attribute vec4 iTime;    // flip start, roughness from, roughness to, is hero
uniform float uFar, uTime, uFlip, uWave, uBend, uAssemble, uRadius, uDrop, uHero, uArc;
uniform vec4 uCursor;
varying vec2 vLocal; varying vec3 vGlaze; varying vec4 vSurf; varying vec3 vTx, vTz;

vec3 spin(vec3 v, vec3 k, float a){ float c = cos(a), s = sin(a); return v*c + cross(k,v)*s + k*dot(k,v)*(1.-c); }

void placeTile(in vec3 pos, in vec3 nor, out vec3 P, out vec3 N){
  float rnd = iPlace.w;
  vec2 at = iPlace.xy;

  // Out of frame or lost in the fog: collapse the tile before doing any real work.
  if (uBend < 1e-4 && uAssemble > .999) {
    vec4 q = projectionMatrix*viewMatrix*vec4(at.x, -uDrop, at.y, 1.);
    float w = max(q.w, 0.);
    if (q.w < -5. || q.w > uFar || abs(q.x) > w + 6.*projectionMatrix[0][0] || abs(q.y) > w + 8.*projectionMatrix[1][1]) {
      P = vec3(0., -500., 0.); N = vec3(0., 1., 0.);
      vLocal = vec2(0.); vGlaze = vec3(0.); vSurf = vec4(1.); vTx = vec3(1., 0., 0.); vTz = vec3(0., 0., 1.);
      return;
    }
  }

  float cr = cos(iPlace.z), sr = sin(iPlace.z);
  vec3 p = vec3(pos.x*cr + pos.z*sr, pos.y, -pos.x*sr + pos.z*cr);
  vec3 n = vec3(nor.x*cr + nor.z*sr, nor.y, -nor.x*sr + nor.z*cr);
  vec3 tx = vec3(cr, 0., -sr), tz = vec3(sr, 0., cr);
  p.y -= .13;

  // Glaze change: the tile hops, turns over once and lands in its new colour.
  float e = clamp((uTime - iTime.x)/uFlip, 0., 1.);
  float s = e*e*(3.-2.*e);
  float changed = step(.0005, abs(iFrom.r-iTo.r)+abs(iFrom.g-iTo.g)+abs(iFrom.b-iTo.b));
  float turn = s*6.28318*changed;
  float dirn = rnd*6.28318;
  vec3 ax = vec3(cos(dirn), 0., sin(dirn));
  float y = mix(iFrom.w, iTo.w, s) + sin(3.14159*s)*1.7*changed;

  // Sea: each tile stays rigid and rides the swell at its own centre.
  float far = 1. + smoothstep(4., -26., at.y)*1.5;
  float a1 = at.x*.21 + uTime*.55, a2 = at.y*.27 - uTime*.7 + at.x*.09, a3 = (at.x-at.y)*.46 + uTime*.9;
  y += uWave*far*(sin(a1)*.55 + sin(a2)*.6 + sin(a3)*.16 + .5);
  vec2 g = uWave*far*vec2(cos(a1)*.115 + cos(a2)*.054 + cos(a3)*.07, cos(a2)*.16 - cos(a3)*.07);

  // Pointer pressure.
  vec2 cd = at - uCursor.xy;
  float cl = dot(cd, cd);
  float bump = uCursor.z*exp(-cl*.16);
  y += bump*1.15;
  g -= bump*cd*.16;

  // Hand-laid: no two tiles sit perfectly level.
  g += (vec2(fract(rnd*71.3), fract(rnd*37.7)) - .5)*.035;

  // Assembly from the centre outward.
  float dist = length(at);
  float as = clamp((uAssemble*(uRadius+16.) - dist)/16., 0., 1.);
  float ea = 1. - pow(1.-as, 4.);
  y += (1.-ea)*(7. + rnd*9.);
  float tumble = (1.-ea)*(2.5 + rnd*3.);
  float size = smoothstep(0., .22, as)*(1. - iTime.w*step(.0001, uHero));

  float tot = turn + tumble;
  p = spin(p, ax, tot); n = spin(n, ax, tot); tx = spin(tx, ax, tot); tz = spin(tz, ax, tot);

  vec3 up = normalize(vec3(-g.x, 1., -g.y));
  vec3 ta = cross(vec3(0,1,0), up); float tl = length(ta);
  if (tl > 1e-5) { ta /= tl; float an = asin(clamp(tl,0.,1.)); p = spin(p,ta,an); n = spin(n,ta,an); tx = spin(tx,ta,an); tz = spin(tz,ta,an); }

  y -= uDrop*(1. + rnd*.35);

  // Fold the floor around a cylinder above it.
  vec3 c = vec3(at.x, y + .13, at.y);
  if (uBend > 1e-4) {
    float R = 1./uBend, th = at.x*uBend;
    size *= 1. - smoothstep(uArc, uArc+.02, abs(th));
    float ct = cos(th), st = sin(th);
    c.x = st*(R - c.y); c.y = R - ct*(R - c.y);
    mat2 m = mat2(ct, st, -st, ct);
    p.xy = m*p.xy; n.xy = m*n.xy; tx.xy = m*tx.xy; tz.xy = m*tz.xy;
  }
  P = c + p*size;
  N = n;
  vLocal = local;
  vGlaze = mix(iFrom.rgb, iTo.rgb, step(.25, s));
  vSurf = vec4(mix(iTime.y, iTime.z, step(.25, s)), rnd, pos.y, nor.y);
  vTx = normalize((modelViewMatrix*vec4(tx,0.)).xyz);
  vTz = normalize((modelViewMatrix*vec4(tz,0.)).xyz);
}
`

/** Single tile (hero and kites) uses the same surface but ordinary transforms. */
export const SOLO_VERTEX = /* glsl */ `
attribute vec2 local;
uniform vec3 uColor; uniform float uRough, uSeed;
varying vec2 vLocal; varying vec3 vGlaze; varying vec4 vSurf; varying vec3 vTx, vTz;
void placeTile(in vec3 pos, in vec3 nor, out vec3 P, out vec3 N){
  P = pos; P.y -= .13; N = nor; vLocal = local; vGlaze = uColor; vSurf = vec4(uRough, uSeed, pos.y, nor.y);
  vTx = normalize((modelViewMatrix*vec4(1,0,0,0)).xyz); vTz = normalize((modelViewMatrix*vec4(0,0,1,0)).xyz);
}
`

export const SURFACE_FRAGMENT = /* glsl */ `
varying vec2 vLocal; varying vec3 vGlaze; varying vec4 vSurf; varying vec3 vTx, vTz;
uniform sampler2D uSdf; uniform float uSpan; uniform vec4 uFrame;
${NOISE}
float edgeAt(vec2 q){ return texture2D(uSdf, q/uSpan + .5).r; }

vec3 glazeColour(vec3 base, float d, vec2 q, float seed){
  vec2 s = q + seed*61.;
  float n = fbm(s*3.2);
  // Pools dark in the middle, thins over the edge where the clay shows through.
  vec3 deep = base*(.86 + .2*n);
  float lum = dot(base, vec3(.3,.59,.11));
  vec3 thin = mix(base*1.5 + .05, vec3(.62,.43,.3), .28 + .25*(1.-lum));
  float brk = 1. - smoothstep(.0, .085 + .07*n, d);
  vec3 c = mix(deep, thin, brk*.62);
  // Iron specks.
  vec2 cell = floor(s*15.); vec2 f = fract(s*15.) - .5;
  float r = h21(cell);
  float dot_ = smoothstep(.2*r, .05*r, length(f - (vec2(h21(cell+3.1), h21(cell+9.7))-.5)*.6))*step(.935, r);
  c = mix(c, c*.45, dot_*.7);
  return c*(.95 + .1*fract(seed*17.3));
}
`

export const SURFACE_NORMAL = /* glsl */ `
if (vSurf.w > .9) {
  float o = .03;
  float e0 = min(edgeAt(vLocal), .3);
  vec2 sl = vec2(min(edgeAt(vLocal+vec2(o,0.)),.3) - e0, min(edgeAt(vLocal+vec2(0.,o)),.3) - e0)/o;
  vec2 q = vLocal*2.4 + vSurf.y*61.;
  vec2 w = vec2(vnoise(q+vec2(.12,0.))-vnoise(q-vec2(.12,0.)), vnoise(q+vec2(0.,.12))-vnoise(q-vec2(0.,.12)));
  float pillow = .16*(1.-smoothstep(0., .3, e0));
  vec2 t = sl*pillow + w*.11;
  vec3 lx = vTx*uFrame.x + vTz*uFrame.y, ly = vTx*uFrame.z + vTz*uFrame.w;
  normal = normalize(normal - lx*t.x - ly*t.y);
}
`
