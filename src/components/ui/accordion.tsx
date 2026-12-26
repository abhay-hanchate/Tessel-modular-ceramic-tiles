import { Plus } from 'lucide-react'
import { Accordion as A } from 'radix-ui'

export function Accordion({ items }: { items: { q: string; a: string }[] }) {
  return (
    <A.Root type="single" collapsible defaultValue="0">
      {items.map((it, i) => (
        <A.Item key={it.q} value={String(i)} className="border-b border-(--ink)/25">
          <A.Header asChild>
            <h3 className="tracking-normal">
              <A.Trigger className="group flex w-full items-center justify-between gap-6 py-5 text-left font-sans text-lead leading-tight font-medium">
                {it.q}
                <Plus className="size-6 shrink-0 transition-transform duration-500 ease-glaze group-data-[state=open]:rotate-45" strokeWidth={1.75} />
              </A.Trigger>
            </h3>
          </A.Header>
          <A.Content className="fold overflow-hidden">
            <p className="max-w-[58ch] pb-7 text-body">{it.a}</p>
          </A.Content>
        </A.Item>
      ))}
    </A.Root>
  )
}
