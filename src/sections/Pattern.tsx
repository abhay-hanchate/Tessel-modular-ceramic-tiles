import type { ReactNode } from 'react'
import { Flip } from '@/components/Flip'

const Panel = ({ children }: { children: ReactNode }) => (
  <div className="cut-panel w-[min(32rem,100%)] bg-celadon px-8 py-12 md:px-12 md:py-14">{children}</div>
)

export function Pattern() {
  return (
    <section id="pattern" className="ink-dark relative h-[380lvh] px-5 md:px-10">
      <div className="absolute top-[42lvh]">
        <Panel>
          <Flip className="text-[clamp(2rem,1.3rem+2.4vw,3.5rem)]">Every tile here is the same shape</Flip>
          <p className="mt-6 text-body">
            Look for the point where the pattern starts again. There isn’t one. Mathematicians spent about sixty years hunting for a single shape that could do this. David Smith, a retired print technician in Yorkshire, found it in 2022.
          </p>
        </Panel>
      </div>
      <div className="absolute top-[205lvh]">
        <Panel>
          <Flip className="text-[clamp(2rem,1.3rem+2.4vw,3.5rem)]">About one in eight is a mirror</Flip>
          <p className="mt-6 text-body">
            The pattern only closes if some tiles are flipped. A glazed tile has one good face and can’t be turned over, so we press the mirror image from its own mould. Here they are in oxblood.
          </p>
        </Panel>
      </div>
    </section>
  )
}
