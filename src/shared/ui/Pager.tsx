import { Button } from './Button'

type PagerProps = {
  page: number
  totalPages: number
  onChange: (page: number) => void
  label: string
  busy?: boolean
}

export function Pager({ page, totalPages, onChange, label, busy = false }: PagerProps) {
  if (totalPages <= 1) return null
  return (
    <nav
      aria-label={label}
      className="mt-4 flex items-center justify-center gap-4 text-sm text-muted"
    >
      <Button size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Anterior
      </Button>
      <span aria-live="polite" className="num">
        {busy ? `Carregando a página ${page} de ${totalPages}` : `Página ${page} de ${totalPages}`}
      </span>
      <Button size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Próxima
      </Button>
    </nav>
  )
}
