import { Flip } from '@/components/Flip'

export function Vault() {
  return (
    <section id="vault" className="relative h-[430lvh] px-5 text-cobalt-deep md:px-10">
      <div className="absolute inset-x-5 top-[70lvh] flex md:inset-x-10">
        <div className="cut-panel w-[min(34rem,100%)] bg-[#dfe8fa] px-8 py-12 md:px-12 md:py-14">
          <Flip className="text-[clamp(2rem,1.3rem+2.6vw,3.75rem)]">It follows a curve</Flip>
          <p className="mt-6 text-body">
            Straight-edged tiles need long clean lines, so they fight a bend. This one has no lines running through it. Each tile turns a few degrees from the last, and the surface goes round.
          </p>
        </div>
      </div>
      <div className="absolute inset-x-5 top-[250lvh] flex justify-end md:inset-x-10">
        <dl className="cut-panel grid w-[min(30rem,100%)] gap-6 bg-[#dfe8fa] px-8 py-12 md:px-12 md:py-14">
          {[['Columns', 'Down to 72 cm across with whole tiles.'], ['Vaults and alcoves', 'From a 90 cm radius, on a mesh back.'], ['Floors and walls', 'Flat is the easy one. Lay from the middle out.']].map(([t, d]) => (
            <div key={t}>
              <dt className="font-display text-[1.5rem] font-bold tracking-tight">{t}</dt>
              <dd className="mt-1 text-body">{d}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
