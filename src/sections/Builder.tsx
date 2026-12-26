import { Download, Eraser, Shuffle } from 'lucide-react'
import { useRef, type PointerEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Segmented } from '@/components/ui/segmented'
import { Slider } from '@/components/ui/slider'
import { Swatch } from '@/components/ui/swatch'
import { GLAZES, glaze } from '@/data/glazes'
import { cn } from '@/lib/cn'
import { estimate } from '@/lib/estimate'
import { goTo } from '@/lib/motion'
import { clink } from '@/lib/sound'
import { stage } from '@/lib/stage'
import { get, set, useStore, type Layout } from '@/lib/store'

const LAYOUTS: { value: Layout; label: string }[] = [
  { value: 'mirrors', label: 'Mirrors' }, { value: 'scatter', label: 'Scatter' }, { value: 'drift', label: 'Drift' }, { value: 'islands', label: 'Islands' },
]
const GROUTS = [['#e4e2da', 'White'], ['#b9b3a6', 'Sand'], ['#77736e', 'Grey'], ['#2b2523', 'Black']] as const
const metres = (v: number) => `${v.toFixed(1)} m`

export function Builder() {
  const s = useStore((x) => x)
  const e = estimate(s.width, s.height)
  const last = useRef(-1)
  const down = useRef<{ x: number; y: number } | null>(null)

  const paint = (x: number, y: number) => {
    const w = stage.world
    const { brush, mix, painted } = get()
    if (!w) return
    const i = w.pick(x, y)
    if (i < 0 || i === last.current) return
    const t = w.field.tiles[i]
    const half = 0.36 / 0.027 / 2
    if (Math.abs(t.x) > get().width * half || Math.abs(t.y) > get().height * half) return
    last.current = i
    const g = glaze(brush ?? mix[mix.length - 1])
    w.field.paintOne(i, { hex: g.hex, rough: g.rough })
    set({ painted: { ...painted, [i]: g.id } })
    clink(0.85 + ((i * 0.37) % 1) * 0.6)
  }
  const start = (ev: PointerEvent) => {
    if ((ev.target as HTMLElement).closest('[data-panel]')) return
    down.current = { x: ev.clientX, y: ev.clientY }
    last.current = -1
    if (ev.pointerType !== 'touch') paint(ev.clientX, ev.clientY)
  }
  const move = (ev: PointerEvent) => { if (down.current && ev.pointerType !== 'touch') paint(ev.clientX, ev.clientY) }
  const end = (ev: PointerEvent) => {
    // On touch a tap paints and a drag scrolls.
    if (ev.pointerType === 'touch' && down.current && Math.hypot(ev.clientX - down.current.x, ev.clientY - down.current.y) < 8) paint(ev.clientX, ev.clientY)
    down.current = null
  }

  const toggle = (id: string) => {
    const has = s.mix.includes(id)
    if (has && s.mix.length === 1) return
    clink(has ? 0.8 : 1.2)
    set({ mix: has ? s.mix.filter((m) => m !== id) : [...s.mix.slice(-3), id], brush: id })
  }
  const save = () => {
    const url = stage.world?.snapshot()
    if (!url) return
    const a = document.createElement('a')
    a.href = url
    a.download = 'my-tessel-wall.png'
    a.click()
  }

  return (
    <section id="build" className="ink-dark relative h-[190lvh] select-none">
      <div onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={() => (down.current = null)} onPointerLeave={() => (down.current = null)}
        className="sticky top-0 h-lvh cursor-crosshair touch-pan-y">
        <div data-panel data-lenis-prevent className="no-bar absolute inset-x-0 bottom-0 max-h-[57lvh] cursor-auto overflow-y-auto bg-celadon px-5 pt-6 pb-8 min-[900px]:inset-y-0 min-[900px]:right-0 min-[900px]:left-auto min-[900px]:flex min-[900px]:max-h-none min-[900px]:w-[28rem] min-[900px]:flex-col min-[900px]:justify-center min-[900px]:pt-24 min-[900px]:pr-10 min-[900px]:pb-6 min-[900px]:pl-10">
          <h2 className="text-[clamp(1.9rem,1.5rem+1.2vw,2.75rem)]">Build your wall</h2>
          <p className="mt-3 text-[1.0625rem] leading-snug">Pick up to four glazes, then click any tile to change it by hand.</p>

          <div className="mt-5 grid grid-cols-8 gap-1 min-[900px]:grid-cols-4 min-[900px]:gap-x-4 min-[900px]:gap-y-2" role="group" aria-label="Glazes in your wall">
            {GLAZES.map((g) => <Swatch key={g.id} glaze={g} on={s.mix.includes(g.id)} aria-pressed={s.mix.includes(g.id)} onClick={() => toggle(g.id)} className="w-full" />)}
          </div>

          <div className="mt-5"><Segmented label="Layout" value={s.layout} options={LAYOUTS} onChange={(layout) => { set({ layout, painted: {} }); clink(1.1) }} /></div>

          <div className="mt-5 grid grid-cols-2 gap-x-6">
            <Slider label="Width" value={s.width} min={1} max={4.6} step={0.1} format={metres} onChange={(width) => set({ width })} />
            <Slider label="Height" value={s.height} min={0.6} max={3} step={0.1} format={metres} onChange={(height) => set({ height })} />
          </div>

          <div className="mt-3 flex items-center justify-between">
            <div role="group" aria-label="Grout colour" className="flex items-center gap-2">
              <span className="mr-1 text-[0.9375rem]">Grout</span>
              {GROUTS.map(([hex, label]) => (
                <button key={hex} type="button" aria-label={label} title={label} aria-pressed={s.grout === hex} onClick={() => set({ grout: hex })}
                  className={cn('size-7 rounded-full outline-2 outline-offset-2 transition-[outline-color] duration-300', s.grout === hex ? 'outline-(--ink)' : 'outline-transparent')} style={{ background: hex }} />
              ))}
            </div>
            <div className="flex">
              {([[Shuffle, 'Shuffle the layout', () => { set({ seed: s.seed + 1, painted: {} }); clink(1.3) }], [Eraser, 'Clear hand-placed tiles', () => set({ painted: {} })], [Download, 'Save as an image', save]] as const).map(([Icon, label, act]) => (
                <button key={label} type="button" aria-label={label} title={label} onClick={act} className="grid size-10 place-items-center rounded-full transition-colors duration-300 hover:bg-(--ink)/12">
                  <Icon className="size-5" strokeWidth={1.75} />
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 border-t border-(--ink)/25 pt-4" aria-live="polite">
            <p className="flex items-baseline justify-between font-display font-bold tracking-tight">
              <span className="text-[2rem] leading-none">{e.tiles.toLocaleString('en-GB')} tiles</span>
              <span className="text-[1.5rem] leading-none">€{e.price.toLocaleString('en-GB')}</span>
            </p>
            <p className="mt-2 text-[0.9375rem]">{e.boxes} boxes for {e.area.toFixed(1)} m², including {e.mirrors} mirrors and 8% spare</p>
          </div>
          <Button className="mt-5 w-full" onClick={() => { set({ samples: s.mix.slice(0, 4) }); goTo('order') }}>Order samples of these</Button>
        </div>
      </div>
    </section>
  )
}
