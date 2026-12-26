import type { SVGProps } from 'react'
import { HAT, KITES } from '@/lib/hat'

const path = (p: { x: number; y: number }[]) => 'M' + p.map((q) => `${q.x.toFixed(3)} ${(-q.y).toFixed(3)}`).join('L') + 'Z'
export const HAT_PATH = path(HAT)
export const HAT_BOX = '-3.3 -2.9 6.8 5.6'
const KITE_PATHS = KITES.map(path)

type Props = SVGProps<SVGSVGElement> & { mirrored?: boolean; kites?: 'one' }

export function HatIcon({ mirrored, kites, ...p }: Props) {
  return (
    <svg viewBox={HAT_BOX} aria-hidden="true" {...p}>
      <g transform={mirrored ? 'scale(-1 1)' : undefined}>
        <path d={HAT_PATH} fill="currentColor" opacity={kites ? 0.2 : 1} />
        {kites && <path d={KITE_PATHS[2]} fill="currentColor" />}
      </g>
    </svg>
  )
}
