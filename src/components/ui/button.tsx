import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

/** Ends are cut at 60°, the angle every edge of the tile is built on. */
const button = cva(
  'cut inline-flex shrink-0 items-center justify-center gap-2.5 whitespace-nowrap font-medium transition-[background-color,color,translate] duration-300 ease-glaze active:translate-y-px disabled:pointer-events-none disabled:opacity-45',
  {
    variants: {
      tone: {
        solid: 'bg-(--ink) text-(--paper) hover:bg-(--ink-hover)',
        soft: 'bg-(--soft) text-(--ink) hover:bg-(--ink) hover:text-(--paper)',
      },
      size: { md: 'h-14 px-7 md:px-9 text-[1.0625rem]', sm: 'h-11 px-7 text-[0.9375rem]' },
    },
    defaultVariants: { tone: 'solid', size: 'md' },
  },
)

type Props = ComponentProps<'button'> & VariantProps<typeof button> & { asChild?: boolean }

export function Button({ className, tone, size, asChild, ...p }: Props) {
  const C = asChild ? Slot.Root : 'button'
  return <C className={cn(button({ tone, size }), className)} {...p} />
}
