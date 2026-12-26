import type { Layout } from '@/lib/store'

export type Room = { id: string; title: string; text: string; alt: string; mix: string[]; layout: Layout }

export const ROOMS: Room[] = [
  { id: 'kitchen', title: 'Behind the sink', text: 'Cobalt, with every mirror tile in tin white. The glaze wipes clean and the grout is epoxy.',
    alt: 'Cobalt blue Tessel tiles with scattered white ones behind an oak kitchen counter, a brass tap and a bowl of lemons', mix: ['cobalt', 'tin'], layout: 'mirrors' },
  { id: 'niche', title: 'A place to read', text: 'Oxblood wrapped around a 95 cm alcove. The lamp catches a few tiles at a time.',
    alt: 'An arched alcove lined with glossy oxblood tiles, with an oak bench, two cushions and a round lamp', mix: ['oxblood', 'persimmon'], layout: 'mirrors' },
  { id: 'column', title: 'Round the column', text: 'Persimmon on a 72 cm column, with oxblood mirrors. No cut tiles anywhere on it.',
    alt: 'A round column covered in orange tiles rising from a circular oak bench in afternoon light', mix: ['persimmon', 'oxblood'], layout: 'mirrors' },
  { id: 'bath', title: 'Bath, both ways', text: 'Butter on the wall and celadon underfoot. For a wet floor, ask for it in satin.',
    alt: 'A white freestanding bath against a butter yellow tiled wall on a pale green tiled floor', mix: ['butter', 'persimmon'], layout: 'mirrors' },
]
