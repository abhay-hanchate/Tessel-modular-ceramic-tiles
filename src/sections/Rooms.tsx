import { useEffect, useRef } from 'react'
import { Flip } from '@/components/Flip'
import { Button } from '@/components/ui/button'
import { ROOMS } from '@/data/rooms'
import { goTo, gsap } from '@/lib/motion'
import { set } from '@/lib/store'

/** Four rooms on one strip, cut from each other along the tile's own 60° edge. */
export function Rooms() {
  const root = useRef<HTMLElement>(null)
  const strip = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mm = gsap.matchMedia()
    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      const el = strip.current!
      const far = () => el.scrollWidth - innerWidth
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } })
      tl.to(el, { x: () => -far(), ease: 'none' }, 0)
      el.querySelectorAll('img').forEach((img) => tl.fromTo(img, { xPercent: -7 }, { xPercent: 7, ease: 'none' }, 0))
    })
    return () => mm.revert()
  }, [])

  return (
    <section ref={root} id="rooms" data-cover data-ink="ink-dark" className="ink-dark relative bg-porcelain [--soft:var(--color-celadon)] min-[900px]:h-[420lvh] motion-reduce:h-auto!">
      <div className="overflow-hidden min-[900px]:sticky min-[900px]:top-0 min-[900px]:h-lvh motion-reduce:static! motion-reduce:h-auto!">
        <div ref={strip} className="flex flex-col gap-14 px-5 py-24 min-[900px]:h-full min-[900px]:w-max min-[900px]:flex-row min-[900px]:items-center min-[900px]:gap-0 min-[900px]:py-0 min-[900px]:pr-[10vw] min-[900px]:pl-10 motion-reduce:w-full! motion-reduce:flex-col! motion-reduce:items-start! motion-reduce:py-24! motion-reduce:gap-14!">
          <div className="shrink-0 min-[900px]:w-[34vw]">
            <Flip className="max-w-[7ch] text-title">Four rooms, one tile</Flip>
          </div>
          {ROOMS.map((r) => (
            <figure key={r.id} className="shrink-0 min-[900px]:-ml-[5vw] min-[900px]:w-[72vw] motion-reduce:ml-0!">
              <div className="slant aspect-[16/10] overflow-hidden min-[900px]:aspect-auto min-[900px]:h-[68lvh]">
                <img src={`/rooms/${r.id}.webp`} alt={r.alt} width={1760} height={1100} loading="lazy" className="size-full object-cover min-[900px]:scale-[1.16]" />
              </div>
              <figcaption className="mt-5 flex flex-col items-start gap-x-10 gap-y-4 min-[900px]:mt-6 min-[900px]:flex-row min-[900px]:pr-[8vw] min-[900px]:pl-2">
                <h3 className="shrink-0 text-[clamp(1.5rem,1.2rem+0.9vw,2.125rem)]">{r.title}</h3>
                <p className="max-w-[38ch] text-[1.0625rem] leading-snug">{r.text}</p>
                <Button size="sm" tone="soft" onClick={() => { set({ mix: r.mix, layout: r.layout, painted: {} }); goTo('build') }}>Start from this wall</Button>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
