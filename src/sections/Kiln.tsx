import { useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { useProgress } from '@/lib/motion'

/** Scroll position, kiln temperature. */
const CURVE: [number, number][] = [[0, 20], [0.08, 20], [0.3, 1000], [0.4, 60], [0.5, 60], [0.76, 1240], [0.82, 1240], [1, 20]]
const STAGES = [
  { from: 0, name: 'Pressed', text: 'Stoneware clay goes into a steel mould under 200 tonnes, then dries for four days.' },
  { from: 0.12, name: 'First firing', text: 'At 573°C the quartz in the clay shifts and the tile grows for a moment. We slow right down so it doesn’t crack.' },
  { from: 0.34, name: 'Glazed', text: 'Ground glass and metal oxides in water, poured on by hand. It dries to a chalk that looks nothing like the finished colour.' },
  { from: 0.54, name: 'Second firing', text: 'The chalk melts into glass and runs. It gets thin on the edges and pools in the middle.' },
  { from: 0.86, name: 'Cooled', text: 'Two days with the door shut. Open it early and the glaze crazes.' },
]
const temp = (p: number) => {
  let i = 0
  while (i < CURVE.length - 2 && p > CURVE[i + 1][0]) i++
  const [a, ta] = CURVE[i], [b, tb] = CURVE[i + 1]
  return ta + (tb - ta) * Math.min(1, Math.max(0, (p - a) / (b - a)))
}

export function Kiln({ dark }: { dark: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const num = useRef<HTMLSpanElement>(null)
  const [stage, setStage] = useState(0)

  useProgress(ref, (p) => {
    if (num.current) num.current.textContent = Math.round(temp(p)).toLocaleString('en-GB')
    let s = 0
    STAGES.forEach((x, i) => { if (p >= x.from) s = i })
    setStage(s)
  })

  return (
    <section ref={ref} id="kiln" aria-labelledby="kiln-title" className={cn('relative h-[560lvh] transition-colors duration-700', dark ? 'ink-light' : 'ink-dark')}>
      <div className="sticky top-0 flex h-lvh flex-col justify-end px-5 pb-10 md:justify-center md:px-10 md:pb-0">
        <h2 id="kiln-title" className="sr-only">How a tile is fired</h2>
        <p aria-hidden="true" className="font-display text-giant leading-none font-bold tracking-[-0.05em] tabular-nums">
          <span ref={num}>20</span>°
        </p>
        <ol className="relative mt-5 h-44 md:mt-8 md:h-52">
          {STAGES.map((s, i) => (
            <li key={s.name} aria-current={i === stage ? 'step' : undefined}
              className={cn('absolute max-w-[27rem] transition-[opacity,translate] ease-glaze', i === stage ? 'opacity-100 delay-200 duration-500' : i < stage ? '-translate-y-6 opacity-0 duration-200' : 'translate-y-6 opacity-0 duration-200')}>
              <h3 className="text-[clamp(1.75rem,1.3rem+1.4vw,2.75rem)]">{s.name}</h3>
              <p className="mt-3 text-body leading-snug">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
