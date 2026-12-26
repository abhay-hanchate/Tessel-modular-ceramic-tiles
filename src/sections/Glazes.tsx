import { RadioGroup } from 'radix-ui'
import { Button } from '@/components/ui/button'
import { Swatch } from '@/components/ui/swatch'
import { GLAZES, glaze } from '@/data/glazes'
import { goTo } from '@/lib/motion'
import { clink } from '@/lib/sound'
import { set, useStore } from '@/lib/store'

export function Glazes() {
  const id = useStore((s) => s.glaze)
  const g = glaze(id)
  return (
    <section id="glazes" className="relative h-[260lvh]" style={{ '--ink': g.ink, '--paper': g.air, color: g.ink } as React.CSSProperties}>
      <div className="sticky top-0 flex h-lvh flex-col justify-between px-5 pt-24 pb-6 md:px-10 md:pt-28 md:pb-9">
        <div className="flex flex-col justify-between gap-x-12 gap-y-4 md:flex-row md:items-start">
          <h2 key={id} className="turn text-giant leading-[0.86]">{g.name}</h2>
          <div className="max-w-[24rem] md:pt-3">
            <p className="text-body leading-snug">{g.note}</p>
            <p className="mt-3 text-body font-medium">{g.finish} finish</p>
          </div>
        </div>
        <div className="flex flex-col items-start gap-4 md:flex-row md:items-end md:justify-between">
          <RadioGroup.Root value={id} aria-label="Glaze" onValueChange={(v) => { set({ glaze: v }); clink(0.9 + Math.random() * 0.4) }}
            className="cut grid w-full grid-cols-4 gap-x-4 gap-y-1 bg-(--paper) px-8 py-3 transition-colors duration-700 md:flex md:w-auto md:gap-x-3 md:px-9">
            {GLAZES.map((x) => (
              <RadioGroup.Item key={x.id} value={x.id} asChild>
                <Swatch glaze={x} on={x.id === id} className="w-full md:w-17" />
              </RadioGroup.Item>
            ))}
          </RadioGroup.Root>
          <Button onClick={() => { set({ mix: [id, id === 'tin' ? 'cobalt' : 'tin'], painted: {} }); goTo('build') }}>Build with {g.name.toLowerCase()}</Button>
        </div>
      </div>
    </section>
  )
}
