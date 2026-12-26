export type Glaze = {
  id: string
  name: string
  hex: string
  /** Surface roughness once fired: lower is glossier. */
  rough: number
  finish: 'Gloss' | 'Satin' | 'Matte'
  note: string
  /** Page background when this glaze fills the scene. */
  air: string
  /** Text colour that reads on `air`. */
  ink: string
}

export const GLAZES: Glaze[] = [
  { id: 'celadon', name: 'Celadon', hex: '#86b69d', rough: 0.14, finish: 'Gloss', air: '#b7d1c3', ink: '#4a0a18',
    note: 'Iron in a clear glaze, fired without oxygen. It pools darker in the middle and thins to pale at the edge.' },
  { id: 'oxblood', name: 'Oxblood', hex: '#6d0f20', rough: 0.1, finish: 'Gloss', air: '#e6b9b4', ink: '#4a0a18',
    note: 'Copper red. The hardest one to fire, so every batch lands a shade apart.' },
  { id: 'cobalt', name: 'Cobalt', hex: '#1b43b8', rough: 0.12, finish: 'Gloss', air: '#b4c6ee', ink: '#0c1c52',
    note: 'The blue of Delft and Lisbon, laid on thick enough to look wet.' },
  { id: 'butter', name: 'Butter', hex: '#efc958', rough: 0.3, finish: 'Satin', air: '#f6e6b0', ink: '#4a0a18',
    note: 'A soft satin yellow. Warms up a north-facing room.' },
  { id: 'tin', name: 'Tin white', hex: '#eceee6', rough: 0.2, finish: 'Gloss', air: '#c9d3d6', ink: '#0c1c52',
    note: 'Opaque white with a little grey in it, never the blue-white of a bathroom showroom.' },
  { id: 'persimmon', name: 'Persimmon', hex: '#dc5527', rough: 0.22, finish: 'Satin', air: '#f5c7a6', ink: '#4a0a18',
    note: 'Iron again, this time with plenty of oxygen. Rusts slightly where it breaks over an edge.' },
  { id: 'lilac', name: 'Ash lilac', hex: '#a58fcb', rough: 0.5, finish: 'Matte', air: '#d9cfec', ink: '#2a0510',
    note: 'Wood ash and a trace of manganese. Dry to the touch, like an eggshell.' },
  { id: 'tenmoku', name: 'Tenmoku', hex: '#2c1713', rough: 0.08, finish: 'Gloss', air: '#c6a78f', ink: '#2a0510',
    note: 'Nearly black until the light catches an edge, then it turns amber.' },
]

export const glaze = (id: string) => GLAZES.find((g) => g.id === id) ?? GLAZES[0]
