import { Button } from './Button'
import { showSuccess } from './Toaster'

type CopyButtonProps = { value: string; label?: string }

export function CopyButton({ value, label = 'Copiar número' }: CopyButtonProps) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      showSuccess('Número copiado')
    } catch {
      return
    }
  }
  return (
    <Button size="sm" onClick={() => void copy()}>
      {label}
    </Button>
  )
}
