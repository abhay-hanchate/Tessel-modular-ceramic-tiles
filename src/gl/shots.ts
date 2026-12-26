/** The film: camera, light and tile behaviour, keyed to where you are on the page. */
export type Shot = {
  px: number; py: number; pz: number
  tx: number; ty: number; tz: number
  fov: number; roll: number
  wave: number; bend: number; arc: number; drop: number; cursor: number
  hero: number; hx: number; hy: number; hz: number; rx: number; ry: number; rz: number; hs: number
  explode: number; fire: number; heat: number
  fogN: number; fogF: number
  r: number; g: number; b: number; air: number
  key: number; env: number; fill: number
  word: number; bloom: number; vig: number; grout: number
}

export type LookName = 'sea' | 'mirror' | 'plain' | 'chosen' | 'vault' | 'wall' | 'name'
export type Key = { el: string; at: number; look?: LookName; s: Partial<Shot> }

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 }
}

export const START: Shot = {
  px: 0, py: 3.1, pz: 17, tx: 0, ty: 6.4, tz: -12, fov: 38, roll: 0,
  wave: 0.72, bend: 0, arc: 2.5, drop: 0, cursor: 1,
  hero: 0, hx: 0, hy: 12, hz: 0, rx: 0, ry: 0, rz: 0, hs: 1,
  explode: 0, fire: 1, heat: 0,
  fogN: 16, fogF: 50, ...rgb('#b7d1c3'), air: 0,
  key: 2.8, env: 0.5, fill: 0.5,
  word: 1, bloom: 0, vig: 0.12, grout: 1,
}

/** `at` runs 0 when a section's top meets the viewport top, to 1 when its bottom meets the bottom. */
export const KEYS: Key[] = [
  { el: '#hero', at: 0, look: 'sea', s: {} },
  { el: '#hero', at: 1, s: { py: 5.5, pz: 15, ty: 3.4, wave: 0.85 } },

  // Rise until the floor becomes a drawing.
  { el: '#pattern', at: 0, s: { px: -4, py: 30, pz: 11, tx: -4, ty: 0, tz: 0, fov: 34, wave: 0.1, word: 0, fogN: 40, fogF: 95, roll: 0.18 } },
  { el: '#pattern', at: 0.42, look: 'mirror', s: { px: -5, py: 33, pz: 0, tx: -5, roll: 0.02, wave: 0, cursor: 0.6 } },
  { el: '#pattern', at: 1, s: { px: 0, py: 20, pz: 1, tx: 0, roll: -0.16, cursor: 0 } },

  // One tile leaves the floor and comes apart.
  { el: '#module', at: 0.12, look: 'plain', s: { px: -0.8, py: 17.6, pz: 6.4, tx: -0.8, ty: 12, tz: 0, fov: 30, roll: 0, drop: 34, hero: 1, rx: 0.1, ry: -0.5, hs: 1.5, fogN: 14, fogF: 44, key: 3 } },
  { el: '#module', at: 0.62, s: { explode: 1, ry: 0.35, rx: 0.02, hs: 1.42, px: -1.2, tx: -1.2, py: 17.9, ty: 11.7, pz: 6.6 } },
  { el: '#module', at: 1, s: { explode: 0, ry: 0.7, rx: 0.25, hs: 1.5, ty: 12, px: -1, tx: -1, py: 16.4, pz: 7.4 } },

  // Kiln.
  { el: '#kiln', at: 0, s: { explode: 0, fire: 0, heat: 0, ...rgb('#cdb9a8'), px: -1.7, tx: -1.7, py: 15.4, pz: 7.6, ry: 0.9, rx: 0.5, drop: 60, key: 2.6, env: 0.5, hs: 1.75 } },
  { el: '#kiln', at: 0.3, s: { fire: 0.32, ry: 1.3, rx: 0.62, ...rgb('#cf9478') } },
  { el: '#kiln', at: 0.48, s: { fire: 0.52, heat: 0.12, ry: 1.7, ...rgb('#3c1410'), key: 1.5, env: 0.3, vig: 0.4 } },
  { el: '#kiln', at: 0.74, s: { fire: 0.9, heat: 1, ry: 2.3, rx: 0.72, ...rgb('#230608'), key: 0.35, env: 0.1, fill: 0.1, bloom: 0.42, vig: 0.6, hs: 1.55, pz: 6.9, py: 15.1 } },
  { el: '#kiln', at: 1, s: { fire: 1, heat: 0, ry: 3.3, rx: 0.55, ...rgb('#b7d1c3'), key: 3, env: 0.62, fill: 0.5, bloom: 0, vig: 0.12, hs: 1.75, pz: 7.6, py: 15.4 } },

  // Back to the floor, now in any glaze.
  { el: '#glazes', at: 0, look: 'chosen', s: { hero: 0, hs: 1, rx: 0, drop: 0, px: 5, py: 5.2, pz: 17, tx: 1, ty: 4.4, tz: -8, fov: 38, roll: -0.03, wave: 0.42, air: 1, cursor: 1.2, fogN: 17, fogF: 52, key: 3.4, env: 0.3 } },
  { el: '#glazes', at: 1, s: { px: -5, tx: -1, py: 5.8, pz: 16, roll: 0.03, wave: 0.5 } },

  // The floor folds overhead and the camera flies the length of it.
  { el: '#vault', at: 0.02, look: 'vault', s: { px: 0, py: 7, pz: 30, tx: 0, ty: 5, tz: 0, fov: 46, roll: 0, wave: 0.05, air: 0, cursor: 0, ...rgb('#93aee0'), grout: 0, fogN: 20, fogF: 74 } },
  { el: '#vault', at: 0.34, s: { bend: 0.125, py: 4.6, pz: 27, ty: 6.4, tz: -10, ...rgb('#c9d8f4'), wave: 0, key: 2.2, env: 0.6, fill: 2.1 } },
  { el: '#vault', at: 1, s: { px: 0.4, py: 5.2, pz: -14, ty: 7.6, tz: -50, roll: 0.55, fov: 58, bend: 0.13 } },

  // A wall to design. The floor seen from straight above is a wall seen from the front.
  { el: '#build', at: -0.35, look: 'wall', s: { bend: 0, grout: 1, fill: 0.5, px: 0, py: 25, pz: 0.6, tx: 0, ty: 0, tz: 0, fov: 34, roll: 0, ...rgb('#b7d1c3'), wave: 0, cursor: 0.22, fogN: 150, fogF: 260, key: 2.5, env: 0.55 } },
  { el: '#build', at: 1, s: {} },

  // The floor spells the name.
  { el: '#end', at: -0.4, look: 'name', s: { py: 62, pz: 40, ty: 0, tz: 3, fov: 40, cursor: 1, fogN: 90, fogF: 190, ...rgb('#b7d1c3'), key: 3.2 } },
  { el: '#end', at: 1, s: { py: 74, pz: 14, tz: 4 } },
]

export function resolve(keys: Key[]) {
  let s = START
  return keys.map((k) => ({ ...k, s: (s = { ...s, ...k.s }) }))
}
