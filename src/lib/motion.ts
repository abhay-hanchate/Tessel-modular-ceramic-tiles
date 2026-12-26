import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Lenis from 'lenis'
import { useEffect, type RefObject } from 'react'
import { calm } from './stage'

gsap.registerPlugin(ScrollTrigger, SplitText)
export { gsap, ScrollTrigger }

let lenis: Lenis | null = null

export function startScroll() {
  if (calm()) return () => {}
  lenis = new Lenis({ autoRaf: false, lerp: 0.09, wheelMultiplier: 0.95 })
  lenis.on('scroll', ScrollTrigger.update)
  const raf = (t: number) => lenis?.raf(t * 1000)
  gsap.ticker.add(raf)
  gsap.ticker.lagSmoothing(0)
  return () => {
    gsap.ticker.remove(raf)
    lenis?.destroy()
    lenis = null
  }
}

/** Travel to a chapter. Long jumps take a little longer, never tediously so. */
export function goTo(id: string, offset = 0) {
  const el = document.getElementById(id)
  if (!el) return
  const y = el.getBoundingClientRect().top + scrollY + offset
  if (!lenis) return scrollTo(0, y)
  const duration = Math.min(3.2, 1.1 + Math.abs(y - scrollY) / innerHeight / 7)
  lenis.scrollTo(y, { duration, easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), force: true })
}
export const holdScroll = (on: boolean) => (on ? lenis?.stop() : lenis?.start())

/** Report how far a tall section has been scrolled, 0 to 1. */
export function useProgress(ref: RefObject<HTMLElement | null>, fn: (p: number) => void) {
  useEffect(() => {
    const st = ScrollTrigger.create({ trigger: ref.current, start: 'top top', end: 'bottom bottom', onUpdate: (s) => fn(s.progress), onRefresh: (s) => fn(s.progress) })
    return () => st.kill()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}
