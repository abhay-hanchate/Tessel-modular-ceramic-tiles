import assert from 'node:assert/strict'
import { test } from 'node:test'
import { TILE_M2, estimate } from '../src/lib/estimate.ts'

test('about 99 tiles cover a square metre', () => {
  assert.equal(Math.round(1 / TILE_M2), 99)
})

test('an order always covers the wall and comes in whole boxes', () => {
  for (const [w, h] of [[1, 1], [3, 2.4], [4.5, 3]]) {
    const e = estimate(w, h)
    assert.ok(e.tiles * TILE_M2 >= w * h * 1.08)
    assert.equal(e.tiles, e.boxes * 50)
  }
})
