import { useEffect, useRef } from 'react'
import { glaze } from '@/data/glazes'
import * as looks from '@/gl/looks'
import type { LookName } from '@/gl/shots'
import { World } from '@/gl/world'
import { ScrollTrigger, gsap } from '@/lib/motion'
import { cascade } from '@/lib/sound'
import { calm, stage } from '@/lib/stage'
import { get, subscribe } from '@/lib/store'

/** Room the builder panel takes from the screen, as fractions. */
const panel = () => (innerWidth >= 900 ? { right: Math.min(0.46, 448 / innerWidth), bottom: 0 } : { right: 0, bottom: 0.56 })

export function Scene({ onDark, onReady }: { onDark: (d: boolean) => void; onReady: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let w: World
    try {
      w = new World({ canvas: canvas.current!, still: calm(), small: innerWidth < 760 })
    } catch {
      // No WebGL: the page still reads top to bottom on a plain ground.
      onReady()
      return
    }
    stage.world = w
    let current: LookName = 'sea'
    let begun = false
    const small = innerWidth < 760

    const apply = (name: LookName, origin?: { x: number; y: number }) => {
      const s = get()
      if (name === 'sea') w.paint(looks.sea, origin, 1.5, !begun)
      if (name === 'mirror') w.paint(looks.mirror, origin)
      if (name === 'plain') w.paint(looks.solid('celadon'), null)
      if (name === 'chosen') { w.air.set(glaze(s.glaze).air); w.paint(looks.solid(s.glaze), origin, 1.7) }
      if (name === 'vault') w.paint(looks.vault, null)
      if (name === 'wall') w.paint(looks.wall(s), origin, 0.9)
      if (name === 'name') w.paint(looks.name(small ? ['TES', 'SEL'] : ['TESSEL'], small ? 42 : 80), origin, 1.6)
      w.setGrout(name === 'wall' ? s.grout : '#d9dfd6')
    }
    w.onLook = (n) => {
      const quiet = current === n
      current = n
      apply(n)
      begun = true
      if (!quiet && (n === 'mirror' || n === 'name')) cascade()
    }
    w.onTone = onDark
    w.frameWall(get().width, get().height, panel())

    const off = subscribe((s, p) => {
      if (current === 'chosen' && s.glaze !== p.glaze) { apply('chosen', { x: 0, y: -8 }); cascade() }
      if (s.width !== p.width || s.height !== p.height) w.frameWall(s.width, s.height, panel())
      if (current === 'wall') {
        if (s.grout !== p.grout) w.setGrout(s.grout)
        if (s.painted !== p.painted && Object.keys(s.painted).length > Object.keys(p.painted).length) return // painted one by one
        if (s.layout !== p.layout || s.mix !== p.mix || s.seed !== p.seed || s.width !== p.width || s.height !== p.height || s.painted !== p.painted) apply('wall')
      }
    })

    // Opening: the floor lays itself, then the name rises behind it.
    const at = w.field.uniforms.uAssemble
    if (calm() || scrollY > innerHeight * 0.5) {
      at.value = 1
      w.intro = w.wordRise = 1
      onReady()
    } else {
      gsap.timeline({ delay: 0.15 })
        .to(at, { value: 1, duration: 3.4, ease: 'power1.inOut' }, 0)
        .to(w, { intro: 1, duration: 3.6, ease: 'power3.inOut' }, 0)
        .to(w, { wordRise: 1, duration: 1.7, ease: 'expo.out' }, 2.1)
        .call(onReady, [], 2.5)
    }
    document.fonts.load('800 100px "Zalando Sans Expanded Variable"', 'Tessel').then(() => w.setWord('Tessel'))
    gsap.to(canvas.current, { opacity: 1, duration: 0.8 })
    w.start()

    const measure = () => { w.measure(); w.frameWall(get().width, get().height, panel()) }
    const resize = () => { w.resize(); measure() }
    addEventListener('resize', resize)
    ScrollTrigger.addEventListener('refresh', measure)
    const ro = new ResizeObserver(measure)
    ro.observe(document.body)

    // Stop drawing while an opaque chapter covers the whole screen.
    const covers = () => {
      w.paused = [...document.querySelectorAll('[data-cover]')].some((el) => {
        const r = el.getBoundingClientRect()
        return r.top <= 0 && r.bottom >= innerHeight
      })
    }
    addEventListener('scroll', covers, { passive: true })

    return () => {
      off()
      ro.disconnect()
      removeEventListener('resize', resize)
      removeEventListener('scroll', covers)
      ScrollTrigger.removeEventListener('refresh', measure)
      w.dispose()
      stage.world = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <canvas ref={canvas} aria-hidden="true" className="fixed inset-0 h-lvh w-full opacity-0" />
}
