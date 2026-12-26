import { ToggleGroup } from 'radix-ui'

type Props<T extends string> = { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }

export function Segmented<T extends string>({ label, value, options, onChange }: Props<T>) {
  return (
    <ToggleGroup.Root type="single" aria-label={label} value={value} onValueChange={(v) => v && onChange(v as T)} className="grid auto-cols-fr grid-flow-col gap-1">
      {options.map((o) => (
        <ToggleGroup.Item key={o.value} value={o.value} className="cut-sm h-10 bg-(--ink)/10 px-2 text-[0.9375rem] transition-colors duration-300 hover:bg-(--ink)/20 data-[state=on]:bg-(--ink) data-[state=on]:text-(--paper)">
          {o.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  )
}
