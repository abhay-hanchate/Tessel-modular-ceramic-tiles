/** Real tile: 8 kites at 27 mm lattice pitch, so just over 101 cm² each. */
export const TILE_M2 = 8 * Math.sqrt(3) * 0.027 ** 2
export const PER_BOX = 50
export const PRICE_M2 = 148
const SPARES = 1.08

export function estimate(width: number, height: number) {
  const area = width * height
  const boxes = Math.ceil((area / TILE_M2) * SPARES / PER_BOX)
  const tiles = boxes * PER_BOX
  return { area, tiles, boxes, mirrors: Math.round(tiles / 7.854), price: Math.round(tiles * TILE_M2 * PRICE_M2) }
}
