import { useSyncExternalStore } from 'react'

export type Layout = 'mirrors' | 'scatter' | 'drift' | 'islands'
export type State = {
  /** Glaze filling the floor in the glaze chapter. */
  glaze: string
  /** Wall builder. */
  layout: Layout
  mix: string[]
  grout: string
  seed: number
  width: number
  height: number
  brush: string | null
  painted: Record<number, string>
  /** Sample box. */
  samples: string[]
  sound: boolean
}

let state: State = {
  glaze: 'celadon',
  layout: 'mirrors',
  mix: ['cobalt', 'tin'],
  grout: '#e4e2da',
  seed: 1,
  width: 3,
  height: 2.4,
  brush: null,
  painted: {},
  samples: ['celadon', 'oxblood'],
  sound: false,
}
const listeners = new Set<(s: State, prev: State) => void>()

export const get = () => state
export function set(patch: Partial<State>) {
  const prev = state
  state = { ...state, ...patch }
  listeners.forEach((l) => l(state, prev))
}
export function subscribe(l: (s: State, prev: State) => void) {
  listeners.add(l)
  return () => { listeners.delete(l) }
}
export const useStore = <T,>(pick: (s: State) => T) => useSyncExternalStore(subscribe, () => pick(state))
