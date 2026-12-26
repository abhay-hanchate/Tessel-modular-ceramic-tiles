/**
 * The hat monotile and its substitution tiling.
 *
 * Discovered by David Smith in 2022 and proven aperiodic by Smith, Myers,
 * Kaplan and Goodman-Strauss (2023). The metatile rules below follow Craig
 * Kaplan's reference implementation, isohedral/hatviz (BSD-3-Clause).
 */
export type Pt = { x: number; y: number }
type Mat = [number, number, number, number, number, number]

const HR3 = Math.sqrt(3) / 2
const PI = Math.PI
const IDENT: Mat = [1, 0, 0, 0, 1, 0]

const pt = (x: number, y: number): Pt => ({ x, y })
const hex = (x: number, y: number) => pt(x + 0.5 * y, HR3 * y)
const add = (p: Pt, q: Pt) => pt(p.x + q.x, p.y + q.y)
const sub = (p: Pt, q: Pt) => pt(p.x - q.x, p.y - q.y)

const inv = (T: Mat): Mat => {
  const d = T[0] * T[4] - T[1] * T[3]
  return [
    T[4] / d, -T[1] / d, (T[1] * T[5] - T[2] * T[4]) / d,
    -T[3] / d, T[0] / d, (T[2] * T[3] - T[0] * T[5]) / d,
  ]
}
const mul = (A: Mat, B: Mat): Mat => [
  A[0] * B[0] + A[1] * B[3], A[0] * B[1] + A[1] * B[4], A[0] * B[2] + A[1] * B[5] + A[2],
  A[3] * B[0] + A[4] * B[3], A[3] * B[1] + A[4] * B[4], A[3] * B[2] + A[4] * B[5] + A[5],
]
const rot = (a: number): Mat => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0]
const trans = (x: number, y: number): Mat => [1, 0, x, 0, 1, y]
const rotAbout = (p: Pt, a: number) => mul(trans(p.x, p.y), mul(rot(a), trans(-p.x, -p.y)))
const apply = (M: Mat, p: Pt) => pt(M[0] * p.x + M[1] * p.y + M[2], M[3] * p.x + M[4] * p.y + M[5])
const seg = (p: Pt, q: Pt): Mat => [q.x - p.x, p.y - q.y, p.x, q.y - p.y, q.x - p.x, p.y]
const match = (p1: Pt, q1: Pt, p2: Pt, q2: Pt) => mul(seg(p2, q2), inv(seg(p1, q1)))
const intersect = (p1: Pt, q1: Pt, p2: Pt, q2: Pt) => {
  const d = (q2.y - p2.y) * (q1.x - p1.x) - (q2.x - p2.x) * (q1.y - p1.y)
  const u = ((q2.x - p2.x) * (p1.y - p2.y) - (q2.y - p2.y) * (p1.x - p2.x)) / d
  return pt(p1.x + u * (q1.x - p1.x), p1.y + u * (q1.y - p1.y))
}

/** Thirteen corners, in kite-lattice coordinates. */
const RAW_OUTLINE: Pt[] = [
  hex(0, 0), hex(-1, -1), hex(0, -2), hex(2, -2), hex(2, -1), hex(4, -2), hex(5, -1),
  hex(4, 0), hex(3, 0), hex(2, 2), hex(0, 3), hex(0, 2), hex(-1, 2),
]

/** One hat covers eight kites of area √3 each. */
export const RAW_AREA = 8 * Math.sqrt(3)

class Leaf {
  mirrored: boolean
  constructor(mirrored: boolean) {
    this.mirrored = mirrored
  }
}
class Meta {
  children: { T: Mat; geom: Meta | Leaf }[] = []
  shape: Pt[]
  constructor(shape: Pt[]) {
    this.shape = shape
  }
  add(T: Mat, geom: Meta | Leaf) {
    this.children.push({ T, geom })
  }
  corner(n: number, i: number) {
    const c = this.children[n]
    return apply(c.T, (c.geom as Meta).shape[i])
  }
  recentre() {
    const n = this.shape.length
    const cx = this.shape.reduce((s, p) => s + p.x, 0) / n
    const cy = this.shape.reduce((s, p) => s + p.y, 0) / n
    this.shape = this.shape.map((p) => pt(p.x - cx, p.y - cy))
    const M = trans(-cx, -cy)
    for (const c of this.children) c.T = mul(M, c.T)
  }
}

type Set4 = [Meta, Meta, Meta, Meta] // H, T, P, F

function seeds(): Set4 {
  const plain = new Leaf(false)
  const mirror = new Leaf(true)
  const o = RAW_OUTLINE

  const Ho = [pt(0, 0), pt(4, 0), pt(4.5, HR3), pt(2.5, 5 * HR3), pt(1.5, 5 * HR3), pt(-0.5, HR3)]
  const H = new Meta(Ho)
  H.add(match(o[5], o[7], Ho[5], Ho[0]), plain)
  H.add(match(o[9], o[11], Ho[1], Ho[2]), plain)
  H.add(match(o[5], o[7], Ho[3], Ho[4]), plain)
  H.add(mul(trans(2.5, HR3), mul([-0.5, -HR3, 0, HR3, -0.5, 0], [0.5, 0, 0, 0, -0.5, 0])), mirror)

  const T = new Meta([pt(0, 0), pt(3, 0), pt(1.5, 3 * HR3)])
  T.add([0.5, 0, 0.5, 0, 0.5, HR3], plain)

  const pair = (shape: Pt[]) => {
    const m = new Meta(shape)
    m.add([0.5, 0, 1.5, 0, 0.5, HR3], plain)
    m.add(mul(trans(0, 2 * HR3), mul([0.5, HR3, 0, -HR3, 0.5, 0], [0.5, 0, 0, 0, 0.5, 0])), plain)
    return m
  }
  const P = pair([pt(0, 0), pt(4, 0), pt(3, 2 * HR3), pt(-1, 2 * HR3)])
  const F = pair([pt(0, 0), pt(3, 0), pt(3.5, HR3), pt(3, 2 * HR3), pt(-1, 2 * HR3)])
  return [H, T, P, F]
}

type Rule = [number, number, string, number] | [number, number, number, number, string, number]
const RULES: Rule[] = [
  [0, 0, 'P', 2], [1, 0, 'H', 2], [2, 0, 'P', 2], [3, 0, 'H', 2], [4, 4, 'P', 2],
  [0, 4, 'F', 3], [2, 4, 'F', 3], [4, 1, 3, 2, 'F', 0], [8, 3, 'H', 0], [9, 2, 'P', 0],
  [10, 2, 'H', 0], [11, 4, 'P', 2], [12, 0, 'H', 2], [13, 0, 'F', 3], [14, 2, 'F', 1],
  [15, 3, 'H', 4], [8, 2, 'F', 1], [17, 3, 'H', 0], [18, 2, 'P', 0], [19, 2, 'H', 2],
  [20, 4, 'F', 3], [20, 0, 'P', 2], [22, 0, 'H', 2], [23, 4, 'F', 3], [23, 0, 'F', 3],
  [16, 0, 'P', 2], [9, 4, 0, 2, 'T', 2], [4, 0, 'F', 3],
]

function patchOf([H, T, P, F]: Set4) {
  const shapes: Record<string, Meta> = { H, T, P, F }
  const out = new Meta([])
  out.add(IDENT, H)
  for (const r of RULES) {
    let a: Pt, b: Pt, shape: Meta, edge: number
    if (r.length === 4) {
      const n = (out.children[r[0]].geom as Meta).shape.length
      a = out.corner(r[0], (r[1] + 1) % n)
      b = out.corner(r[0], r[1])
      shape = shapes[r[2]]
      edge = r[3]
    } else {
      a = out.corner(r[2], r[3])
      b = out.corner(r[0], r[1])
      shape = shapes[r[4]]
      edge = r[5]
    }
    const s = shape.shape
    out.add(match(s[edge], s[(edge + 1) % s.length], a, b), shape)
  }
  return out
}

function inflate(patch: Meta): Set4 {
  const bps1 = patch.corner(8, 2)
  const bps2 = patch.corner(21, 2)
  const rbps = apply(rotAbout(bps1, (-2 * PI) / 3), bps2)
  const p72 = patch.corner(7, 2)
  const p252 = patch.corner(25, 2)
  const llc = intersect(bps1, rbps, patch.corner(6, 2), p72)

  const take = (shape: Pt[], ids: number[]) => {
    const m = new Meta(shape)
    for (const i of ids) m.add(patch.children[i].T, patch.children[i].geom)
    return m
  }

  let w = sub(patch.corner(6, 2), llc)
  const Ho = [llc, bps1]
  w = apply(rot(-PI / 3), w)
  Ho.push(add(Ho[1], w))
  Ho.push(patch.corner(14, 2))
  w = apply(rot(-PI / 3), w)
  Ho.push(sub(Ho[3], w))
  Ho.push(patch.corner(6, 2))

  const H = take(Ho, [0, 9, 16, 27, 26, 6, 1, 8, 10, 15])
  const P = take([p72, add(p72, sub(bps1, llc)), bps1, llc], [7, 2, 3, 4, 28])
  const F = take(
    [bps2, patch.corner(24, 2), patch.corner(25, 0), p252, add(p252, sub(llc, bps1))],
    [21, 20, 22, 23, 24, 25],
  )
  const B = add(Ho[1], sub(Ho[4], Ho[5]))
  const T = take([B, apply(rotAbout(B, -PI / 3), Ho[2]), Ho[2]], [11])

  const set: Set4 = [H, T, P, F]
  set.forEach((m) => m.recentre())
  return set
}

/* ------------------------------------------------------------------ */
/* Public API: tiles normalised to a chosen scale and centred on their */
/* own centroid, so placement is just position + rotation + mirror.    */
/* ------------------------------------------------------------------ */

const centroid = (poly: Pt[]) => {
  let a = 0, cx = 0, cy = 0
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length]
    const c = p.x * q.y - q.x * p.y
    a += c
    cx += (p.x + q.x) * c
    cy += (p.y + q.y) * c
  }
  return pt(cx / (3 * a), cy / (3 * a))
}
const RAW_CENTRE = centroid(RAW_OUTLINE)

/** Corners of one hat around its own centroid, before mirroring. */
export const HAT: Pt[] = RAW_OUTLINE.map((p) => sub(p, RAW_CENTRE))

/** The eight kites inside a hat, as quads around the hat centroid. */
export const KITES: Pt[][] = (() => {
  // Kites meet at hexagon centres (6-fold), edge midpoints (4-fold) and hexagon corners (3-fold).
  const out: Pt[][] = []
  const R = 2 // hexagon circumradius in raw units
  const a = R * HR3 // apothem
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      const cx = 2 * a * i * Math.cos(PI / 6)
      const cy = 2 * a * (i * Math.sin(PI / 6) + j)
      for (let k = 0; k < 6; k++) {
        const v = (k * PI) / 3
        const quad = [
          pt(cx, cy),
          pt(cx + a * Math.cos(v - PI / 6), cy + a * Math.sin(v - PI / 6)),
          pt(cx + R * Math.cos(v), cy + R * Math.sin(v)),
          pt(cx + a * Math.cos(v + PI / 6), cy + a * Math.sin(v + PI / 6)),
        ]
        const mid = pt((quad[0].x + quad[2].x) / 2, (quad[0].y + quad[2].y) / 2)
        if (inside(RAW_OUTLINE, mid)) out.push(quad.map((p) => sub(p, RAW_CENTRE)))
      }
    }
  return out
})()

export function inside(poly: Pt[], p: Pt) {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j]
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit
  }
  return hit
}

export type Placed = { x: number; y: number; rot: number; mirrored: boolean }

/** Every hat within `radius` of the origin, for hats scaled by `scale`, nearest first. */
export function tiling(radius: number, scale: number): Placed[] {
  let set = seeds()
  const need = radius / scale / 2 // metatile space holds hats at half size
  const reach = () => Math.min(...set[0].shape.map((p) => Math.hypot(p.x, p.y)))
  for (let level = 1; level < 7 && reach() * 0.8 < need; level++) set = inflate(patchOf(set))

  const out: Placed[] = []
  const visit = (node: Meta | Leaf, T: Mat) => {
    if (node instanceof Meta) {
      for (const c of node.children) visit(c.geom, mul(T, c.T))
      return
    }
    const c = apply(T, RAW_CENTRE)
    const x = c.x * 2 * scale
    const y = c.y * 2 * scale
    // The first column of the matrix is the direction of the tile's own x axis.
    if (Math.hypot(x, y) <= radius) out.push({ x, y, rot: Math.atan2(T[3], T[0]), mirrored: node.mirrored })
  }
  visit(set[0], IDENT)
  return out.sort((p, q) => p.x * p.x + p.y * p.y - q.x * q.x - q.y * q.y)
}

/** Corners of a placed hat in world units. */
export function corners(t: Placed, scale: number): Pt[] {
  const c = Math.cos(t.rot), s = Math.sin(t.rot)
  return HAT.map((p) => {
    const x = p.x * scale
    const y = (t.mirrored ? -p.y : p.y) * scale
    return pt(t.x + c * x - s * y, t.y + s * x + c * y)
  })
}
