import { useEffect, useRef } from 'react'
import { World } from '@/gl/world'
import * as looks from '@/gl/looks'

export default function App() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const w = new World({ canvas: ref.current!, still: false, small: innerWidth < 760 })
    ;(window as any).world = w
    w.onLook = (n) => {
      if (n === 'sea') w.paint(looks.sea)
      if (n === 'mirror') w.paint(looks.mirror)
      if (n === 'plain' || n === 'chosen') w.paint(looks.solid('celadon'))
      if (n === 'vault') w.paint(looks.vault)
      if (n === 'wall') w.paint(looks.solid('cobalt'))
      if (n === 'name') w.paint(looks.name(innerWidth < 760 ? ['TES', 'SEL'] : ['TESSEL'], innerWidth < 760 ? 36 : 78))
    }
    w.field.uniforms.uAssemble.value = 1
    w.intro = 1
    w.wordRise = 1
    document.fonts.load('800 100px "Zalando Sans Expanded Variable"', 'Tessel').then(() => w.setWord('Tessel'))
    w.measure()
    w.start()
    const r = () => w.resize()
    addEventListener('resize', r)
    return () => { removeEventListener('resize', r); w.dispose() }
  }, [])
  const s = (id: string, h: number) => <section id={id} style={{ height: `${h}vh` }} />
  return (
    <main>
      <canvas ref={ref} className="fixed inset-0 h-lvh w-full" />
      {s('hero', 140)}{s('pattern', 300)}{s('module', 300)}{s('kiln', 450)}{s('glazes', 220)}{s('vault', 350)}{s('rooms', 200)}{s('build', 130)}{s('order', 100)}{s('end', 130)}
    </main>
  )
}
