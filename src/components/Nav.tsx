import { Volume2, VolumeX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/cn'
import { goTo } from '@/lib/motion'
import { clink } from '@/lib/sound'
import { set, useStore } from '@/lib/store'
import { HatIcon } from './HatIcon'
import { Button } from './ui/button'

const LINKS = [['kiln', 'Firing'], ['glazes', 'Glazes'], ['rooms', 'Rooms'], ['questions', 'Questions']] as const

export function Nav({ dark }: { dark: boolean }) {
  const [ink, setInk] = useState('scene')
  const sound = useStore((s) => s.sound)

  useEffect(() => {
    const read = () => {
      let now = 'scene'
      document.querySelectorAll<HTMLElement>('main > section').forEach((s) => {
        if (s.getBoundingClientRect().top <= 44) now = s.dataset.ink ?? 'scene'
      })
      setInk(now)
    }
    read()
    addEventListener('scroll', read, { passive: true })
    return () => removeEventListener('scroll', read)
  }, [])

  const tone = ink === 'scene' ? (dark ? 'ink-light' : 'ink-dark') : ink
  return (
    <header className={cn('fixed inset-x-0 top-0 z-50 flex items-center justify-between px-5 py-4 transition-colors duration-500 md:px-10 md:py-6', tone)}>
      <button onClick={() => goTo('hero')} className="cut -ml-2 bg-(--paper) px-6 py-2 transition-colors duration-500" aria-label="Tessel, back to top">
        <HatIcon className="w-9" />
      </button>
      <nav aria-label="Main" className="flex items-center">
        <div className="cut -mr-2 flex items-center bg-(--paper) pr-6 pl-3 transition-colors duration-500 md:pl-6">
        {LINKS.map(([id, label]) => (
          <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); goTo(id) }}
            className="hidden px-2.5 py-2 text-[1.0625rem] font-medium underline decoration-transparent decoration-2 underline-offset-6 transition-[text-decoration-color] duration-300 hover:decoration-current md:block">
            {label}
          </a>
        ))}
        <button aria-pressed={sound} aria-label={sound ? 'Turn tile sounds off' : 'Turn tile sounds on'}
          onClick={() => { set({ sound: !sound }); clink(1); clink(1.3, 0.7, 0.09) }} className="grid size-11 place-items-center">
          {sound ? <Volume2 className="size-5.5" strokeWidth={1.75} /> : <VolumeX className="size-5.5" strokeWidth={1.75} />}
        </button>
        </div>
        <Button size="sm" onClick={() => goTo('build')}>Build a wall</Button>
      </nav>
    </header>
  )
}
