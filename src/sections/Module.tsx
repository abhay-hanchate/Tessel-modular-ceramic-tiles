import { Flip } from '@/components/Flip'
import { HatIcon } from '@/components/HatIcon'

const KIT = [
  { icon: <HatIcon className="w-full" />, name: 'Tile', text: '160 mm across, 11 mm thick. 99 of them cover a square metre.' },
  { icon: <HatIcon mirrored className="w-full" />, name: 'Mirror', text: 'Same size, opposite hand. Packed into every box in the right ratio.' },
  { icon: <HatIcon kites="one" className="w-full" />, name: 'Kite', text: 'One eighth of a tile. Fills the gaps along an edge so you cut less.' },
]

export function Module() {
  return (
    <section id="module" className="ink-dark relative h-[340lvh] px-5 md:px-10">
      <div className="sticky top-0 flex h-lvh flex-col justify-between pt-24 pb-8 md:pt-28 md:pb-12">
        <Flip className="max-w-[8ch] text-title">Eight kites make a tile</Flip>
        <ul className="grid gap-4 md:grid-cols-3 md:gap-10">
          {KIT.map((k) => (
            <li key={k.name} className="flex items-start gap-4 md:gap-5">
              <span className="w-13 shrink-0 md:w-20">{k.icon}</span>
              <div>
                <h3 className="text-[1.25rem] tracking-tight md:text-[1.5rem]">{k.name}</h3>
                <p className="mt-1 max-w-[32ch] text-[1rem] leading-snug md:mt-2 md:text-[1.0625rem]">{k.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
