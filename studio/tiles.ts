import { BufferAttribute, BufferGeometry, Color, Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { SCALE, hatGeometry } from '../src/gl/geometry.ts'
import { tiling, type Placed } from '../src/lib/hat.ts'

/** Real size: a tile is about 16 cm across and 11 mm thick. */
const S = 0.027
export type Map2 = (x: number, y: number) => Matrix4

export const flat: Map2 = (x, y) => new Matrix4().makeTranslation(x, y, 0)
export const column = (R: number): Map2 => (x, y) =>
  new Matrix4().makeRotationY(x / R).setPosition(R * Math.sin(x / R), y, R * Math.cos(x / R))
export const niche = (R: number): Map2 => (x, y) =>
  new Matrix4().makeRotationY(-x / R).setPosition(R * Math.sin(x / R), y, -R * Math.cos(x / R))

/** Bake a w×h patch of tiling onto a surface, with glaze colour in the vertices. */
export function tiled(w: number, h: number, map: Map2, paint: (t: Placed, i: number) => string, shift = [0, 0]) {
  const bases = [false, true].map((m) => {
    const g = hatGeometry(m, 3)
    g.rotateX(Math.PI / 2)
    g.scale(S / SCALE, S / SCALE, (S / SCALE) * 0.56)
    g.deleteAttribute('local')
    return g
  })
  const R = Math.hypot(w, h) / 2 + Math.hypot(shift[0], shift[1]) + 0.2
  const parts: BufferGeometry[] = []
  const v = new Vector3()
  tiling(R, S).forEach((t, i) => {
    const x = t.x - shift[0], y = t.y - shift[1]
    if (Math.abs(x) > w / 2 + 0.06 || Math.abs(y) > h / 2 + 0.06) return
    const g = bases[t.mirrored ? 1 : 0].clone()
    const rnd = (k: number) => { const s = Math.sin((i + 1) * k) * 43758.5453; return s - Math.floor(s) - 0.5 }
    g.applyMatrix4(new Matrix4().makeRotationZ(t.rot))
    g.applyMatrix4(new Matrix4().makeRotationX(rnd(12.9) * 0.022))
    g.applyMatrix4(new Matrix4().makeRotationY(rnd(78.2) * 0.022))
    const base = new Color(paint(t, i)).multiplyScalar(1 + rnd(33.3) * 0.16)
    const thin = base.clone().multiplyScalar(1.45).lerp(new Color('#a5805f'), 0.3)
    const n = g.attributes.normal
    const c = new Float32Array(n.count * 3)
    for (let k = 0; k < n.count; k++) {
      v.fromBufferAttribute(n as BufferAttribute, k)
      ;(v.z > 0.97 ? base : v.z > 0.2 ? thin : base).toArray(c, k * 3)
    }
    g.setAttribute('color', new BufferAttribute(c, 3))
    g.applyMatrix4(map(x, y))
    parts.push(g)
  })
  return mergeGeometries(parts)
}
