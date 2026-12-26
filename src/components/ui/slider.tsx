import { Slider as S } from 'radix-ui'

type Props = { label: string; value: number; min: number; max: number; step: number; format: (v: number) => string; onChange: (v: number) => void }

export function Slider({ label, value, min, max, step, format, onChange }: Props) {
  return (
    <div>
      <div className="flex justify-between text-[0.9375rem]">
        <span>{label}</span>
        <span className="font-medium">{format(value)}</span>
      </div>
      <S.Root value={[value]} min={min} max={max} step={step} onValueChange={([v]) => onChange(v)} className="relative flex h-8 touch-none items-center select-none">
        <S.Track className="relative h-1.5 grow rounded-full bg-(--ink)/18">
          <S.Range className="absolute h-full rounded-full bg-(--ink)" />
        </S.Track>
        <S.Thumb aria-label={label} className="cut-kite block h-7 w-6 bg-(--ink) transition-transform duration-300 ease-press hover:scale-115 focus-visible:scale-130 focus-visible:outline-none" />
      </S.Root>
    </div>
  )
}
