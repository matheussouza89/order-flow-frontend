import { Monitor, Moon, Sun } from 'lucide-react'
import { useId } from 'react'
import { cn } from '@/shared/lib/utils'
import { useThemePreference, type ThemePreference } from '@/shared/theme/theme'

const LABELS: Record<ThemePreference, string> = {
  system: 'Sistema',
  light: 'Claro',
  dark: 'Escuro',
}

const ORDER: ThemePreference[] = ['system', 'light', 'dark']

const ICONS: Record<ThemePreference, typeof Monitor> = {
  system: Monitor,
  light: Sun,
  dark: Moon,
}

export const barButtonClass =
  'inline-flex h-11 items-center gap-1.5 rounded-control px-2.5 text-[15px] font-medium text-bar-ink hover:bg-bar-active'

export function ThemeButton() {
  const [preference, setPreference] = useThemePreference()
  const Icon = ICONS[preference]
  const next = ORDER[(ORDER.indexOf(preference) + 1) % ORDER.length] ?? 'system'
  return (
    <button
      type="button"
      className={barButtonClass}
      aria-label={`Tema: ${LABELS[preference]}`}
      title={`Tema: ${LABELS[preference]}. Clique para ${LABELS[next].toLowerCase()}.`}
      onClick={() => setPreference(next)}
    >
      <Icon aria-hidden="true" className="size-5" />
    </button>
  )
}

export function ThemeChoice() {
  const [preference, setPreference] = useThemePreference()
  const labelId = useId()
  return (
    <div className="grid gap-2 px-4">
      <p id={labelId} className="text-sm font-medium text-muted">
        Tema
      </p>
      <div
        role="group"
        aria-labelledby={labelId}
        className="grid grid-cols-3 overflow-hidden rounded-control border border-line"
      >
        {ORDER.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={preference === option}
            onClick={() => setPreference(option)}
            className={cn(
              'h-11 border-line bg-surface text-[15px] text-ink not-first:border-l',
              preference === option && 'bg-ink font-medium text-surface',
            )}
          >
            {LABELS[option]}
          </button>
        ))}
      </div>
    </div>
  )
}
