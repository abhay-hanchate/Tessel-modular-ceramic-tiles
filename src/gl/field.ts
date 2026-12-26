import {
  Color, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector4,
} from 'three'
import { HAT, inside, tiling, type Placed } from '../lib/hat.ts'
import { ceramic, fieldDepth, type Uniforms } from './materials'
import { SCALE, hatGeometry, hatSdf } from './geometry'

export type Tile = { hex: string; rough: number; lift?: number }
/** Decides what every tile should become. Return null to leave a tile alone. */
export type Look = (t: Placed, i: number) => Tile | null
type Slot = { mesh: 0 | 1; index: number }

const colours = new Map<string, Color>()
const colour = (hex: string) => {
  let c = colours.get(hex)
  if (!c) colours.set(hex, (c = new Color(hex)))
  return c
}

/** Thousands of tiles in two draw calls: one for the tile, one for its mirror image. */
export class Field {
  readonly group = new Group()
  readonly tiles: Placed[]
  readonly rand: Float32Array
  readonly heroIndex: number
  readonly uniforms: Uniforms = {
    uFar: { value: 99 }, uTime: { value: 0 }, uFlip: { value: 0.95 }, uWave: { value: 0 }, uBend: { value: 0 },
    uAssemble: { value: 0 }, uRadius: { value: 0 }, uDrop: { value: 0 }, uHero: { value: 0 },
    uArc: { value: 2.5 }, uCursor: { value: new Vector4(999, 999, 0, 0) },
  }
  private slots: Slot[] = []
  private attrs: { from: InstancedBufferAttribute; to: InstancedBufferAttribute; time: InstancedBufferAttribute }[] = []

  constructor(readonly radius: number, still: boolean, detail: number) {
    this.tiles = tiling(radius, SCALE)
    this.uniforms.uRadius.value = radius
    if (still) this.uniforms.uFlip.value = 0.02
    this.rand = new Float32Array(this.tiles.length).map((_, i) => {
      const s = Math.sin((i + 1) * 91.17) * 43758.5453
      return s - Math.floor(s)
    })
    // The tile that later leaves the floor is the unmirrored one closest to the centre.
    this.heroIndex = this.tiles.findIndex((t) => !t.mirrored)

    const sdf = hatSdf()
    const depth = fieldDepth(this.uniforms)
    for (const mirrored of [false, true]) {
      const ids = this.tiles.map((_, i) => i).filter((i) => this.tiles[i].mirrored === mirrored)
      const base = hatGeometry(mirrored, detail)
      const geo = new InstancedBufferGeometry()
      for (const k in base.attributes) geo.setAttribute(k, base.attributes[k])
      const place = new Float32Array(ids.length * 4)
      const time = new Float32Array(ids.length * 4)
      ids.forEach((id, k) => {
        const t = this.tiles[id]
        place.set([t.x, -t.y, t.rot, this.rand[id]], k * 4)
        time.set([-99, 0.15, 0.15, id === this.heroIndex ? 1 : 0], k * 4)
        this.slots[id] = { mesh: mirrored ? 1 : 0, index: k }
      })
      const make = (a: Float32Array) => {
        const b = new InstancedBufferAttribute(a, 4)
        b.setUsage(DynamicDrawUsage)
        return b
      }
      const from = make(new Float32Array(ids.length * 4).fill(0.4))
      const to = make(new Float32Array(ids.length * 4).fill(0.4))
      const tm = make(time)
      geo.setAttribute('iPlace', new InstancedBufferAttribute(place, 4))
      geo.setAttribute('iFrom', from)
      geo.setAttribute('iTo', to)
      geo.setAttribute('iTime', tm)
      geo.instanceCount = ids.length
      this.attrs.push({ from, to, time: tm })

      const mesh = new Mesh(
        geo,
        ceramic({ vertex: 'field', uniforms: this.uniforms, sdf, frame: mirrored ? [1, 0, 0, 1] : [1, 0, 0, -1] }),
      )
      mesh.customDepthMaterial = depth
      mesh.frustumCulled = false
      mesh.castShadow = mesh.receiveShadow = true
      this.group.add(mesh)
    }
  }

  /** Repaint tiles; the change spreads from `origin` as a travelling wave of flips. */
  paint(look: Look, origin: { x: number; y: number } | null = { x: 0, y: 0 }, spread = 1.5, instant = false) {
    const now = this.uniforms.uTime.value as number
    this.tiles.forEach((t, i) => {
      const next = look(t, i)
      if (!next) return
      if (instant) this.settle(i)
      const far = origin ? Math.hypot(t.x - origin.x, t.y - origin.y) / this.radius : 0
      this.set(i, next, origin && !instant ? now + far * spread + this.rand[i] * 0.12 : -99)
      if (instant) this.settle(i)
    })
    this.flush()
  }

  paintOne(i: number, next: Tile) {
    this.set(i, next, this.uniforms.uTime.value as number)
    this.flush()
  }

  /** Drop any history so the tile simply is its current colour. */
  private settle(i: number) {
    const { mesh, index } = this.slots[i]
    const { from, to } = this.attrs[mesh]
    for (let k = index * 4; k < index * 4 + 4; k++) from.array[k] = to.array[k]
  }

  private set(i: number, next: Tile, start: number) {
    const { mesh, index } = this.slots[i]
    const { from, to, time } = this.attrs[mesh]
    const o = index * 4
    const now = this.uniforms.uTime.value as number
    const F = from.array, T = to.array, M = time.array
    // Halfway through an earlier flip: carry on from whichever face is showing.
    if ((now - M[o]) / (this.uniforms.uFlip.value as number) > 0.35) {
      F[o] = T[o]; F[o + 1] = T[o + 1]; F[o + 2] = T[o + 2]; F[o + 3] = T[o + 3]
      M[o + 1] = M[o + 2]
    }
    const c = colour(next.hex)
    T[o] = c.r; T[o + 1] = c.g; T[o + 2] = c.b; T[o + 3] = next.lift ?? 0
    M[o] = start
    M[o + 2] = next.rough
  }

  private flush() {
    for (const a of this.attrs) a.from.needsUpdate = a.to.needsUpdate = a.time.needsUpdate = true
  }

  /** Which tile covers a floor point? World x/z in, tile index out, or -1. */
  hit(x: number, z: number) {
    const y = -z
    let found = -1
    for (let i = 0; i < this.tiles.length; i++) {
      const t = this.tiles[i]
      const dx = x - t.x, dy = y - t.y
      if (dx * dx + dy * dy > 3) continue
      const c = Math.cos(-t.rot), s = Math.sin(-t.rot)
      const lx = (dx * c - dy * s) / SCALE
      const ly = (dx * s + dy * c) / SCALE
      if (inside(HAT, { x: lx, y: t.mirrored ? -ly : ly })) { found = i; break }
    }
    return found
  }
}
