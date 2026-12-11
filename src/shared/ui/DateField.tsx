import * as Popover from '@radix-ui/react-popover'
import { CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { DayPicker } from 'react-day-picker'
import { ptBR } from 'react-day-picker/locale'
import 'react-day-picker/style.css'
import type { IsoDate } from '@/shared/api/types'
import { formatDate, parseBrDate } from '@/shared/lib/dates'
import { cn } from '@/shared/lib/utils'
import { Button } from './Button'
import { controlClass, Field } from './Field'

type DateFieldProps = {
  label: string
  value: IsoDate | ''
  onChange: (value: IsoDate | '') => void
  onTextChange?: (text: string) => void
  error?: string
}

type DateInputProps = {
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean | 'true' | 'false'
  value: IsoDate | ''
  onChange: (value: IsoDate | '') => void
  onTextChange?: (text: string) => void
  calendarLabel: string
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function toLocalDate(date: IsoDate): Date {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1)
}

function fromLocalDate(date: Date): IsoDate {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function DateInput({ value, onChange, onTextChange, calendarLabel, ...control }: DateInputProps) {
  const [text, setText] = useState(value ? formatDate(value) : '')
  const [shown, setShown] = useState(value)
  const [open, setOpen] = useState(false)

  if (value !== shown) {
    setShown(value)
    if (value !== (parseBrDate(text) ?? '')) {
      setText(value ? formatDate(value) : '')
    }
  }

  function type(next: string) {
    setText(next)
    onTextChange?.(next)
    onChange(parseBrDate(next) ?? '')
  }

  function pick(date: Date | undefined) {
    if (!date) return
    const picked = fromLocalDate(date)
    setText(formatDate(picked))
    onTextChange?.(formatDate(picked))
    onChange(picked)
    setOpen(false)
  }

  const selected = value ? toLocalDate(value) : undefined

  return (
    <div className="flex gap-2">
      <input
        {...control}
        inputMode="numeric"
        autoComplete="off"
        placeholder="dd/mm/aaaa"
        className={cn(controlClass, 'num')}
        value={text}
        onChange={(event) => type(event.target.value)}
      />
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <Button className="w-11 shrink-0 px-0" aria-label={calendarLabel}>
            <CalendarDays aria-hidden="true" className="size-5" />
          </Button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="end"
            sideOffset={8}
            className="z-50 rounded-box border border-line bg-raised p-3 text-ink shadow-float [--rdp-accent-background-color:var(--accent-soft)] [--rdp-accent-color:var(--accent)]"
          >
            <DayPicker
              mode="single"
              locale={ptBR}
              selected={selected}
              defaultMonth={selected}
              onSelect={pick}
            />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  )
}

export function DateField({ label, value, onChange, onTextChange, error }: DateFieldProps) {
  return (
    <Field label={label} error={error}>
      <DateInput
        value={value}
        onChange={onChange}
        onTextChange={onTextChange}
        calendarLabel={`Abrir calendário: ${label}`}
      />
    </Field>
  )
}
