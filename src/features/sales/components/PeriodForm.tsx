import { useState, type FormEvent } from 'react'
import type { IsoDate } from '@/shared/api/types'
import { Button } from '@/shared/ui/Button'
import { DateField } from '@/shared/ui/DateField'
import { periodErrors, type Period } from '../schemas'

type PeriodFormProps = { period: Period; onApply: (period: Period) => void }

export function PeriodForm({ period, onApply }: PeriodFormProps) {
  const [from, setFrom] = useState<IsoDate | ''>(period.from)
  const [to, setTo] = useState<IsoDate | ''>(period.to)
  const [typed, setTyped] = useState<{ de?: string; ate?: string }>({})
  const [errors, setErrors] = useState<{ de?: string; ate?: string }>({})

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found = periodErrors(from, to, typed)
    setErrors(found)
    if (from && to && !found.de && !found.ate) onApply({ from, to })
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      aria-label="Período"
      className="grid grid-cols-2 items-start gap-3 rounded-box border border-line bg-surface p-4 sm:grid-cols-[minmax(0,14rem)_minmax(0,14rem)_auto]"
    >
      <DateField
        label="De"
        value={from}
        onChange={setFrom}
        onTextChange={(text) => setTyped((current) => ({ ...current, de: text }))}
        error={errors.de}
      />
      <DateField
        label="Até"
        value={to}
        onChange={setTo}
        onTextChange={(text) => setTyped((current) => ({ ...current, ate: text }))}
        error={errors.ate}
      />
      <Button type="submit" className="col-span-2 sm:col-span-1 sm:mt-[26px]">
        Aplicar
      </Button>
    </form>
  )
}
