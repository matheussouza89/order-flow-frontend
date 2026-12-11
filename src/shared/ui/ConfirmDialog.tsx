import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { useRef, type ReactNode } from 'react'
import { Button } from './Button'

type ConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: ReactNode
  keepLabel: string
  confirmLabel: string
  onConfirm: () => void
  pending?: boolean
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  keepLabel,
  confirmLabel,
  onConfirm,
  pending = false,
}: ConfirmDialogProps) {
  const opener = useRef<HTMLElement | null>(null)
  const dismissed = useRef(false)

  function remember() {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dismissed.current = false
  }

  function restoreFocus(event: Event) {
    event.preventDefault()
    const back = opener.current?.isConnected ? opener.current : null
    const heading = document.querySelector<HTMLElement>('#conteudo h1')
    const target = dismissed.current ? (back ?? heading) : (heading ?? back)
    target?.focus()
  }

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) dismissed.current = true
        onOpenChange(next)
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-40 bg-overlay" />
        <AlertDialog.Content
          onOpenAutoFocus={remember}
          onCloseAutoFocus={restoreFocus}
          className="fixed top-1/2 left-1/2 z-50 grid w-[calc(100%-32px)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-box border border-line bg-raised p-6 text-ink shadow-float"
        >
          <AlertDialog.Title className="text-xl font-semibold">{title}</AlertDialog.Title>
          <AlertDialog.Description className="text-[15px] text-muted">
            {description}
          </AlertDialog.Description>
          <div className="flex flex-wrap justify-end gap-3">
            <AlertDialog.Cancel asChild>
              <Button>{keepLabel}</Button>
            </AlertDialog.Cancel>
            <Button variant="danger" pending={pending} onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
