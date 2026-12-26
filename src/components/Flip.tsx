import { useEffect, useRef, type ElementType, type ReactNode } from 'react'
import { SplitText } from 'gsap/SplitText'
import { gsap } from '@/lib/motion'
import { calm } from '@/lib/stage'

type Props = { as?: ElementType; className?: string; children: ReactNode; delay?: number; play?: boolean }

/** Headings turn over word by word, the way the tiles do. */
export function Flip({ as: Tag = 'h2', className, children, delay = 0, play = true }: Props) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!play || calm()) return
    let split: SplitText | undefined
    let tween: gsap.core.Tween | undefined
    let dead = false
    document.fonts.ready.then(() => {
      if (dead || !ref.current) return
      split = new SplitText(ref.current, { type: 'words', wordsClass: 'will-change-transform' })
      tween = gsap.from(split.words, {
        rotationX: -100, yPercent: 40, opacity: 0, transformPerspective: 700, transformOrigin: '50% 100% -20px',
        duration: 1.1, ease: 'expo.out', stagger: 0.06, delay,
        scrollTrigger: { trigger: ref.current, start: 'top 86%' },
        onComplete: () => split?.revert(),
      })
    })
    return () => {
      dead = true
      tween?.scrollTrigger?.kill()
      tween?.kill()
      split?.revert()
    }
  }, [play, delay])
  return <Tag ref={ref} className={className}>{children}</Tag>
}
