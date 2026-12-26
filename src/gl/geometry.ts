import {
  BufferAttribute, BufferGeometry, ClampToEdgeWrapping, DataTexture, DataUtils, ExtrudeGeometry,
  HalfFloatType, LinearFilter, RedFormat, Shape,
} from 'three'
import { HAT, KITES, type Pt } from '../lib/hat.ts'

export const SCALE = 0.36
export const THICK = 0.26
const BEVEL = 0.05
const GAP = 0.03
export const SDF_SPAN = 3.4

/** The lower bevel sits in the grout and is never seen, so skip its triangles. */
function dropHiddenBevel(geo: BufferGeometry) {
  const { position, normal } = geo.attributes
  const P: number[] = [], N: number[] = []
  for (let i = 0; i < position.count; i += 3) {
    const low = [0, 1, 2].every((k) => position.getZ(i + k) < 1e-4)
    const flat = normal.getZ(i) < -0.99
    if (low && !flat) continue
    for (let k = 0; k < 3; k++) {
      P.push(position.getX(i + k), position.getY(i + k), position.getZ(i + k))
      N.push(normal.getX(i + k), normal.getY(i + k), normal.getZ(i + k))
    }
  }
  geo.deleteAttribute('uv')
  geo.setAttribute('position', new BufferAttribute(new Float32Array(P), 3))
  geo.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3))
}

function extrude(poly: Pt[], local: (x: number, y: number) => [number, number], gap: number, segments: number) {
  const shape = new Shape()
  poly.forEach((p, i) => (i ? shape.lineTo(p.x, p.y) : shape.moveTo(p.x, p.y)))
  shape.closePath()
  const geo = new ExtrudeGeometry(shape, {
    depth: THICK - BEVEL * 2,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelOffset: -BEVEL - gap,
    bevelSegments: segments,
    curveSegments: 1,
  })
  dropHiddenBevel(geo)
  const pos = geo.attributes.position
  const uv = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) uv.set(local(pos.getX(i), pos.getY(i)), i * 2)
  // Shape plane XY becomes the floor plane: x stays, y becomes -z, thickness points up.
  geo.translate(0, 0, BEVEL)
  geo.rotateX(-Math.PI / 2)
  const out = new BufferGeometry()
  out.setAttribute('position', geo.attributes.position)
  out.setAttribute('normal', geo.attributes.normal)
  out.setAttribute('local', new BufferAttribute(uv, 2))
  return out
}

const scaled = (poly: Pt[], mirror = false) => {
  const p = poly.map((q) => ({ x: q.x * SCALE, y: q.y * SCALE * (mirror ? -1 : 1) }))
  return mirror ? p.reverse() : p
}

export const hatGeometry = (mirror = false, segments = 2) =>
  extrude(scaled(HAT, mirror), (x, y) => [x, mirror ? -y : y], GAP, segments)

/** Kite `i` of the hat, centred on itself, plus the offset that puts it back in place. */
export function kiteGeometry(i: number) {
  const quad = scaled(KITES[i])
  const cx = quad.reduce((s, p) => s + p.x, 0) / 4
  const cy = quad.reduce((s, p) => s + p.y, 0) / 4
  // Every kite is the same shape, so all eight share one canonical frame for shading.
  const a = Math.atan2(quad[2].y - quad[0].y, quad[2].x - quad[0].x)
  const c = Math.cos(-a), s = Math.sin(-a)
  const geo = extrude(
    quad.map((p) => ({ x: p.x - cx, y: p.y - cy })),
    (x, y) => [x * c - y * s, x * s + y * c],
    0.004,
    3,
  )
  const frame: [number, number, number, number] = [Math.cos(a), -Math.sin(a), -Math.sin(a), -Math.cos(a)]
  return { geo, x: cx, z: -cy, frame }
}

const toSegment = (px: number, py: number, a: Pt, b: Pt) => {
  const dx = b.x - a.x, dy = b.y - a.y
  const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(px - a.x - dx * t, py - a.y - dy * t)
}

function sdf(poly: Pt[]) {
  const N = 160
  const data = new Uint16Array(N * N)
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = ((i + 0.5) / N - 0.5) * SDF_SPAN
      const y = ((j + 0.5) / N - 0.5) * SDF_SPAN
      let d = 9
      for (let k = 0; k < poly.length; k++) d = Math.min(d, toSegment(x, y, poly[k], poly[(k + 1) % poly.length]))
      data[j * N + i] = DataUtils.toHalfFloat(Math.max(0, d - GAP))
    }
  const tex = new DataTexture(data, N, N, RedFormat, HalfFloatType)
  tex.magFilter = tex.minFilter = LinearFilter
  tex.wrapS = tex.wrapT = ClampToEdgeWrapping
  tex.needsUpdate = true
  return tex
}

/** Distance to the nearest edge, used to pool and thin the glaze. */
export const hatSdf = () => sdf(scaled(HAT))
export const kiteSdf = () => {
  const q = scaled(KITES[0])
  const cx = q.reduce((s, p) => s + p.x, 0) / 4
  const cy = q.reduce((s, p) => s + p.y, 0) / 4
  const a = Math.atan2(q[2].y - q[0].y, q[2].x - q[0].x)
  const c = Math.cos(-a), s = Math.sin(-a)
  return sdf(q.map((p) => ({ x: (p.x - cx) * c - (p.y - cy) * s, y: (p.x - cx) * s + (p.y - cy) * c })))
}
