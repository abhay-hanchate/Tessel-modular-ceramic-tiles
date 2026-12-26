import { get } from './store'

let ctx: AudioContext | null = null
let out: GainNode

/** Fired clay rings at a few inharmonic partials; that is what makes it sound like ceramic. */
const PARTIALS = [[1, 1, 0.32], [2.76, 0.5, 0.18], [5.4, 0.28, 0.09], [8.9, 0.12, 0.05]]

export function clink(pitch = 1, volume = 1, delay = 0) {
  if (!get().sound) return
  if (!ctx) {
    ctx = new AudioContext()
    out = ctx.createGain()
    out.gain.value = 0.16
    out.connect(ctx.destination)
  }
  void ctx.resume()
  const t = ctx.currentTime + delay
  for (const [ratio, level, decay] of PARTIALS) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.value = 1150 * pitch * ratio * (1 + (Math.random() - 0.5) * 0.01)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(level * volume, t + 0.002)
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay)
    o.connect(g).connect(out)
    o.start(t)
    o.stop(t + decay + 0.02)
  }
}

/** A floor of tiles turning over. */
export function cascade() {
  for (let i = 0; i < 22; i++) clink(0.7 + Math.random() * 0.8, 0.12 + Math.random() * 0.22, i * 0.05 + Math.random() * 0.05)
}
