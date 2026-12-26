import { Flip } from '@/components/Flip'
import { Button } from '@/components/ui/button'
import { goTo } from '@/lib/motion'
import { stage } from '@/lib/stage'

export function End({ ready }: { ready: boolean }) {
  // Phones get a smaller floor, so count what is really there.
  const count = (ready && stage.world?.field.tiles.length) || 3859
  return (
    <section id="end" className="ink-dark relative h-[210lvh]">
      <div className="sticky top-0 flex h-lvh flex-col justify-between px-5 pt-24 pb-6 md:px-10 md:pt-28 md:pb-9">
        <div />
        <footer className="cut flex flex-col gap-5 self-stretch bg-celadon py-6 pr-9 pl-10 md:flex-row md:items-center md:justify-between md:py-5 md:pr-12 md:pl-14">
          <Flip as="p" key={count} className="font-display text-[1.375rem] leading-tight font-bold tracking-tight md:text-[1.75rem]">One tile, laid {count.toLocaleString('en-GB')} times</Flip>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button size="sm" tone="soft" onClick={() => goTo('hero')}>Back to the top</Button>
            <Button size="sm" onClick={() => goTo('order')}>Order samples</Button>
          </div>
        </footer>
      </div>
    </section>
  )
}
