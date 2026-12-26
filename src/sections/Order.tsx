import { useState, type FormEvent } from 'react'
import { Accordion } from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Swatch } from '@/components/ui/swatch'
import { Flip } from '@/components/Flip'
import { GLAZES, glaze } from '@/data/glazes'
import { clink } from '@/lib/sound'
import { set, useStore } from '@/lib/store'

const FAQ = [
  { q: 'Do I need a specialist to lay it?', a: 'A good tiler can do it. Every box comes with a numbered plan, and because the tiles only fit one way there is very little to measure. Start in the middle and work out.' },
  { q: 'What happens at the edges?', a: 'Fill what you can with loose kites, then cut the rest with a wet saw. A plain wall loses about 6% to cuts, which the 8% spare in your order covers.' },
  { q: 'Can it go outside or in a pool?', a: 'Yes. The body is stoneware and takes on less than half a percent of water, so frost can’t split it. Matte and satin glazes suit steps and pool edges.' },
  { q: 'What if a tile cracks in five years?', a: 'Every glaze batch has a number printed under the tile. We keep spares from each batch for ten years.' },
  { q: 'Why does the colour vary?', a: 'The glaze is poured by hand and the kiln is hotter in some corners than others. Mix tiles from two or three boxes as you lay them and the wall comes alive.' },
]

const field = 'w-full border-b-2 border-(--ink)/40 bg-transparent py-3 text-body transition-colors duration-300 placeholder:text-(--ink)/55 focus:border-(--ink) focus:outline-none aria-invalid:border-ember'

export function Order() {
  const samples = useStore((s) => s.samples)
  const [sent, setSent] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const toggle = (id: string) => {
    const has = samples.includes(id)
    if (!has && samples.length === 4) return setErrors({ ...errors, samples: 'The box holds four. Take one out first.' })
    setErrors({ ...errors, samples: '' })
    clink(has ? 0.8 : 1.2)
    set({ samples: has ? samples.filter((x) => x !== id) : [...samples, id] })
  }
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    const name = String(d.get('name')).trim(), email = String(d.get('email')).trim(), address = String(d.get('address')).trim()
    const bad = {
      samples: samples.length ? '' : 'Pick at least one glaze.',
      name: name ? '' : 'Add your name so the courier can find you.',
      email: /^\S+@\S+\.\S+$/.test(email) ? '' : 'Check the email. It needs an @ and a domain.',
      address: address ? '' : 'Add the address the box should go to.',
    }
    setErrors(bad)
    if (Object.values(bad).some(Boolean)) return
    setSent(name.split(' ')[0])
    clink(1); clink(1.25, 0.8, 0.1); clink(1.5, 0.8, 0.2)
  }

  return (
    <>
      <section id="order" data-cover data-ink="ink-mint" className="ink-mint relative bg-oxblood px-5 py-28 md:px-10 md:py-40">
        <div className="grid gap-14 min-[1000px]:grid-cols-[1.1fr_1fr] min-[1000px]:gap-24">
          <div>
            <Flip className="max-w-[9ch] text-title">Hold one before you decide</Flip>
            <p className="mt-8 max-w-[36ch] text-lead leading-snug">Four full-size tiles in the post, free. Screens lie about glaze, so put them where they’ll live and look again at dusk.</p>
          </div>
          {/* Both states share one grid cell, so confirming never changes the page height. */}
          <div className="grid *:[grid-area:1/1]">
          {sent && (
            <div role="status" className="turn sticky top-[30lvh] self-start">
              <h3 className="text-[clamp(2rem,1.5rem+2vw,3.5rem)]">Thanks, {sent}</h3>
              <p className="mt-5 max-w-[36ch] text-lead leading-snug">
                Your box: {samples.map((x) => glaze(x).name.toLowerCase()).join(', ')}.
              </p>
              <Button tone="soft" className="mt-8" onClick={() => setSent(null)}>Change the order</Button>
            </div>
          )}
            <form noValidate onSubmit={submit} inert={!!sent} className={sent ? 'invisible' : ''}>
              <fieldset>
                <legend className="text-lead font-medium">Your four glazes</legend>
                <div className="mt-5 grid max-w-[30rem] grid-cols-4 gap-x-4 gap-y-3 md:gap-x-7">
                  {GLAZES.map((g) => (
                    <div key={g.id} className="text-center">
                      <Swatch glaze={g} on={samples.includes(g.id)} aria-pressed={samples.includes(g.id)} onClick={() => toggle(g.id)} className="w-full" />
                      <span className="text-[0.9375rem]">{g.name}</span>
                    </div>
                  ))}
                </div>
                <p role="alert" className="mt-2 min-h-6 text-ember">{errors.samples}</p>
              </fieldset>
              {([['name', 'Name', 'name', 'text'], ['email', 'Email', 'email', 'email'], ['address', 'Address', 'street-address', 'text']] as const).map(([id, label, auto, type]) => (
                <div key={id} className="mt-3">
                  <label htmlFor={id} className="text-[1.0625rem] font-medium">{label}</label>
                  <input id={id} name={id} type={type} autoComplete={auto} aria-invalid={!!errors[id]} aria-describedby={`${id}-e`} className={field} />
                  <p id={`${id}-e`} className="min-h-6 pt-1 text-[0.9375rem] text-ember">{errors[id]}</p>
                </div>
              ))}
              <Button type="submit" className="mt-5">Order samples</Button>
            </form>
          </div>
        </div>
      </section>
      <section id="questions" data-cover data-ink="ink-dark" className="ink-dark relative bg-butter px-5 py-28 md:px-10 md:py-40">
        <div className="grid gap-12 min-[1000px]:grid-cols-[1fr_1.4fr] min-[1000px]:gap-24">
          <Flip className="max-w-[8ch] text-title">Before you tile</Flip>
          <Accordion items={FAQ} />
        </div>
      </section>
    </>
  )
}
