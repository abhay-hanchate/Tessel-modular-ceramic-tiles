import assert from 'node:assert/strict'
import { test } from 'node:test'
import { HAT, KITES, RAW_AREA, corners, inside, tiling } from '../src/lib/hat.ts'

const SCALE = 0.36
const R = 47
const tiles = tiling(R, SCALE)

test('a hat is thirteen corners and exactly eight kites', () => {
  assert.equal(HAT.length, 13)
  assert.equal(KITES.length, 8)
})

test('the disc is covered once: no gaps, no overlaps', () => {
  const polys = tiles.map((t) => corners(t, SCALE))
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 1500; i++) {
    const a = rnd() * Math.PI * 2
    const r = Math.sqrt(rnd()) * (R - 3)
    const p = { x: Math.cos(a) * r, y: Math.sin(a) * r }
    const hits = polys.filter((poly) => inside(poly, p)).length
    assert.equal(hits, 1, `point ${p.x},${p.y} is covered ${hits} times`)
  }
})

test('tile count matches the area it covers', () => {
  const expected = (Math.PI * R * R) / (RAW_AREA * SCALE * SCALE)
  assert.ok(Math.abs(tiles.length / expected - 1) < 0.02, `${tiles.length} vs ${expected}`)
})

test('mirrored tiles appear at about one in φ⁴ + 1', () => {
  const share = tiles.filter((t) => t.mirrored).length / tiles.length
  assert.ok(Math.abs(share - 1 / (6.854 + 1)) < 0.01, `share ${share}`)
})
