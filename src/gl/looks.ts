import { glaze } from '@/data/glazes'
import type { State } from '@/lib/store'
import type { Look, Tile } from './field'

const noise = (x: number, y: number) =>
  Math.sin(x * 0.16 + 1.3) * Math.cos(y * 0.19 - 0.4) + Math.sin(x * 0.07 - y * 0.11) * 0.8

const of = (id: string, lift = 0): Tile => {
  const g = glaze(id)
  return { hex: g.hex, rough: g.rough, lift }
}

const SEA = ['#86b69d', '#94c1aa', '#78a992', '#a6cdb9']
export const sea: Look = (t, i) => ({ hex: SEA[Math.floor(Math.abs(noise(t.x, t.y) * 2.2 + (i % 5) * 0.32)) % 4], rough: 0.13 })

/** Same floor, but every mirrored tile shows itself. */
export const mirror: Look = (t, i) => (t.mirrored ? { ...of('oxblood'), lift: 0.12 } : sea(t, i))

const HALF_M = 0.36 / 0.027 / 2
const hash = (i: number, seed: number) => {
  const s = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453
  return s - Math.floor(s)
}
const drift = (x: number, y: number, k: number) =>
  Math.sin(x * 0.17 + k * 1.7) * Math.cos(y * 0.21 - k) + Math.sin((x + y) * 0.11 + k * 2.3) * 0.7

/** The customer's wall. Tiles past its edge go back to bare, unglazed clay. */
export const wall = (s: Pick<State, 'layout' | 'mix' | 'seed' | 'width' | 'height' | 'painted'>): Look => (t, i) => {
  if (Math.abs(t.x) > s.width * HALF_M || Math.abs(t.y) > s.height * HALF_M) return { hex: '#dfe6e3', rough: 0.95, lift: -0.16 }
  if (s.painted[i]) return of(s.painted[i])
  const n = s.mix.length
  const r = hash(i, s.seed)
  let k = 0
  if (n > 1) {
    if (s.layout === 'mirrors') k = t.mirrored ? 1 + Math.floor(r * (n - 1)) : 0
    if (s.layout === 'scatter') k = r < 0.62 ? 0 : 1 + Math.floor(((r - 0.62) / 0.38) * (n - 1))
    if (s.layout === 'drift') k = Math.floor(Math.min(0.999, Math.max(0, t.x / (s.width * HALF_M * 2) + 0.5 + (r - 0.5) * 0.42 + drift(t.x, t.y, s.seed) * 0.05)) * n)
    if (s.layout === 'islands') {
      const v = drift(t.x * 1.5, t.y * 1.5, s.seed)
      k = v > 0.42 ? 1 : v < -0.75 && n > 2 ? 2 : v > 0.2 && n > 3 ? 3 : 0
    }
  }
  return of(s.mix[Math.min(k, n - 1)])
}

export const solid = (id: string): Look => () => of(id)

/** Deep at the floor, pale overhead once folded. */
export const vault: Look = (t, i) => {
  const h = Math.abs(t.x) / 20 + ((i * 0.618) % 1) * 0.28 - 0.14
  const hex = h < 0.22 ? '#14307f' : h < 0.42 ? '#1b43b8' : h < 0.6 ? '#4d74d6' : h < 0.78 ? '#a3b9ea' : '#eceee6'
  return { hex: t.mirrored && h < 0.6 ? '#efc958' : hex, rough: 0.12 }
}

/** TESSEL on a block grid, because every letter in it is made of straight bars. */
const BARS: Record<string, [number, number, number, number][]> = {
  T: [[0, 0.82, 1, 1], [0.34, 0, 0.66, 1]],
  E: [[0, 0, 0.34, 1], [0, 0.82, 1, 1], [0, 0.41, 0.88, 0.59], [0, 0, 1, 0.18]],
  S: [[0, 0.82, 1, 1], [0, 0.41, 1, 0.59], [0, 0, 1, 0.18], [0, 0.45, 0.34, 1], [0.66, 0, 1, 0.55]],
  L: [[0, 0, 0.34, 1], [0, 0, 1, 0.18]],
}
export const name = (rows: string[], width: number): Look => {
  const n = rows[0].length
  const gap = 0.22
  const w = width / (n + (n - 1) * gap)
  const h = w * 2
  const total = rows.length * h + (rows.length - 1) * w * 0.35
  const inWord = (x: number, y: number) => {
    const top = total / 2 - y
    const row = Math.floor(top / (h + w * 0.35))
    if (row < 0 || row >= rows.length) return false
    const v = 1 - (top - row * (h + w * 0.35)) / h
    const u = (x + width / 2) / (w * (1 + gap))
    const col = Math.floor(u)
    if (col < 0 || col >= n || v < 0) return false
    const lx = (u - col) * (1 + gap)
    return BARS[rows[row][col]].some(([a, b, c, d]) => lx >= a && lx <= c && v >= b && v <= d)
  }
  return (t, i) => (inWord(t.x, t.y) ? { ...of('oxblood'), lift: 0.55 } : sea(t, i))
}
