import { MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking, type IUniform, type Texture } from 'three'
import { FIELD_VERTEX, NOISE, SOLO_VERTEX, SURFACE_FRAGMENT, SURFACE_NORMAL } from './glaze-shader'
import { SDF_SPAN } from './geometry'

export type Uniforms = Record<string, IUniform>
export type Frame = [number, number, number, number]

type Options = {
  vertex: 'field' | 'solo'
  uniforms: Uniforms
  sdf: Texture
  /** Directions of the texture axes in the tile's own x/z plane. */
  frame: Frame
  /** Adds the clay-to-glaze firing stages. */
  firing?: boolean
}

const FIRING_HEAD = /* glsl */ `
uniform float uFire, uHeat;
vec3 blackbody(float t){
  vec3 c = mix(vec3(.18,.0,.0), vec3(1.,.13,.01), smoothstep(.0,.45,t));
  c = mix(c, vec3(1.,.24,.03), smoothstep(.4,.75,t));
  return mix(c, vec3(1.,.4,.07), smoothstep(.75,1.,t));
}
`

/** A standard material whose vertices, colour, roughness and normal come from the glaze model. */
export function ceramic({ vertex, uniforms, sdf, frame, firing }: Options) {
  const mat = new MeshStandardMaterial({ metalness: 0, roughness: 0.2 })
  const all: Uniforms = { ...uniforms, uSdf: { value: sdf }, uSpan: { value: SDF_SPAN }, uFrame: { value: frame } }
  mat.onBeforeCompile = (sh) => {
    // Share uniform objects so one write updates every material.
    for (const k in all) sh.uniforms[k] = all[k]
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${vertex === 'field' ? FIELD_VERTEX : SOLO_VERTEX}`)
      .replace('#include <beginnormal_vertex>', 'vec3 tileP, objectNormal; placeTile(position, normal, tileP, objectNormal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = tileP;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${SURFACE_FRAGMENT}${firing ? FIRING_HEAD : ''}`)
      .replace('#include <color_fragment>', firing ? FIRING_COLOUR : PLAIN_COLOUR)
      .replace(
        '#include <roughnessmap_fragment>',
        firing
          ? 'float roughnessFactor = fireRough;'
          : 'float roughnessFactor = clamp(vSurf.x*(.85+.3*vnoise(vLocal*5.+vSurf.y*40.)) + (vSurf.w > .9 ? 0. : .25), .05, 1.);',
      )
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${SURFACE_NORMAL}`)
      .replace('#include <emissivemap_fragment>', firing ? 'totalEmissiveRadiance += fireGlow;' : '')
  }
  mat.customProgramCacheKey = () => `${vertex}-${firing ? 'fire' : 'plain'}`
  return mat
}

// Sides fall into shadow towards the grout, which reads as contact shadow.
const PLAIN_COLOUR = /* glsl */ `
float eD = edgeAt(vLocal);
diffuseColor.rgb = glazeColour(vGlaze, vSurf.w > .5 ? eD : 0., vLocal, vSurf.y);
diffuseColor.rgb *= mix(.3, 1., smoothstep(.0, .24, vSurf.z));
`

const FIRING_COLOUR = /* glsl */ `
float eD = vSurf.w > .5 ? edgeAt(vLocal) : 0.;
float nz = fbm(vLocal*2.6 + 3.) ;
float grit = vnoise(vLocal*60.);
vec3 wet = vec3(.225,.165,.125)*(.85+.3*nz);
vec3 bisque = vec3(.72,.40,.27)*(.9+.2*nz)*(.94+.12*grit);
vec3 chalk = mix(vec3(.72,.76,.71), vGlaze, .22)*(.92+.14*grit);
vec3 fired = glazeColour(vGlaze, eD, vLocal, vSurf.y);
float toB = smoothstep(0.,1., clamp((uFire-.1)/.16*1.6 - nz*.6, 0., 1.));
float toC = smoothstep(.0,.12, (uFire-.34)/.1*1.3 - (vLocal.x+1.3)/2.6 - nz*.2);
float toF = smoothstep(0.,.14, (uFire-.6)/.18*1.35 - nz);
vec3 fc = mix(mix(mix(wet, bisque, toB), chalk, toC), fired, toF);
diffuseColor.rgb = fc * mix(.35, 1., smoothstep(0., .22, vSurf.z));
float fireRough = mix(mix(mix(.42, .92, toB), .98, toC), vSurf.x, toF);
float hot = clamp(uHeat*(1.12 - .28*nz) - .04, 0., 1.);
vec3 fireGlow = blackbody(hot)*pow(hot, 1.7)*(.42+.75*nz)*(1. + .5*(1.-smoothstep(0.,.12,eD)));
`

/** Shadow pass has to move the vertices the same way the colour pass does. */
export function fieldDepth(uniforms: Uniforms) {
  const mat = new MeshDepthMaterial({ depthPacking: RGBADepthPacking })
  mat.onBeforeCompile = (sh) => {
    for (const k in uniforms) sh.uniforms[k] = uniforms[k]
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${FIELD_VERTEX}`)
      .replace('#include <begin_vertex>', 'vec3 transformed, tileN; placeTile(position, vec3(0.,1.,0.), transformed, tileN);')
  }
  mat.customProgramCacheKey = () => 'field-depth'
  return mat
}

export { NOISE }
