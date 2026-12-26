import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'
import type { Glaze } from '@/data/glazes'
import { HAT_BOX, HAT_PATH } from '../HatIcon'

type Props = ComponentProps<'button'> & { glaze: Glaze; on?: boolean }

/** A glaze sample in the shape of the tile. */
export function Swatch({ glaze, on, className, ...p }: Props) {
  return (
    <button type="button" aria-label={glaze.name} title={glaze.name} className={cn('group aspect-[6.8/5.6] w-14 outline-offset-2', className)} {...p}>
      <svg viewBox={HAT_BOX} className="size-full overflow-visible" aria-hidden="true">
        <g className="origin-center transition-transform duration-500 ease-press group-hover:scale-110 group-hover:-rotate-8">
          <path d={HAT_PATH} fill="none" stroke="var(--ink)" strokeWidth={on ? 1.05 : 0} strokeLinejoin="round" className="transition-[stroke-width] duration-300 ease-press" />
          <path d={HAT_PATH} fill={glaze.hex} stroke="var(--paper)" strokeWidth={on ? 0.42 : 0} strokeLinejoin="round" className="transition-[stroke-width] duration-300 ease-press" />
        </g>
      </svg>
    </button>
  )
}
