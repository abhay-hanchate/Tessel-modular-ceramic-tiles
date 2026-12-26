import { Flip } from '@/components/Flip'
import { Button } from '@/components/ui/button'
import { goTo } from '@/lib/motion'

export function Hero({ ready }: { ready: boolean }) {
  return (
    <section id="hero" className="ink-dark relative h-[165lvh]">
      <div className="flex flex-col justify-between gap-6 px-5 pt-24 md:flex-row md:px-10">
        <Flip as="h1" key={String(ready)} play={ready} className={`max-w-[15ch] text-[clamp(1.9rem,1.1rem+2.5vw,3.5rem)] leading-[1.02] ${ready ? '' : 'invisible'}`}>
          The wall tile that never repeats itself
        </Flip>
        <div className={`max-w-[23rem] transition-opacity delay-300 duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`}>
          <p className="text-body leading-snug">
            Tessel makes one ceramic tile with thirteen sides. It locks together in any direction and covers a surface forever without starting over.
          </p>
          <div className="mt-6 flex flex-wrap gap-1.5">
            <Button onClick={() => goTo('build')}>Build a wall</Button>
            <Button tone="soft" onClick={() => goTo('order')}>Order samples</Button>
          </div>
        </div>
      </div>
    </section>
  )
}
