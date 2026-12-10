import { useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { describeLongAction, isStillRunning, toApiFailure } from '@/shared/api/failure'
import { Button } from '@/shared/ui/Button'
import { Note, type NoteTone } from '@/shared/ui/Note'
import { importContacts, importText } from '../api'

type Outcome = { tone: NoteTone; text: string }

const UNAVAILABLE_TEXT =
  'O serviço de contas não respondeu. O que já foi copiado fica. Tente de novo.'

export function ImportContactsPanel() {
  const queryClient = useQueryClient()
  const running = useRef(false)
  const [pending, setPending] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)

  async function runImport() {
    if (running.current) return
    running.current = true
    setPending(true)
    setOutcome(null)
    try {
      const result = await importContacts()
      setOutcome({ tone: 'success', text: importText(result) })
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
    } catch (error) {
      setOutcome({
        tone: isStillRunning(toApiFailure(error)) ? 'warning' : 'danger',
        text: describeLongAction(error, UNAVAILABLE_TEXT),
      })
    } finally {
      running.current = false
      setPending(false)
    }
  }

  return (
    <div className="grid justify-items-start gap-3 rounded-box border border-line bg-surface p-4">
      <p className="max-w-prose text-[15px] text-muted">
        "Importar contatos" copia os e-mails dos clientes para o serviço de avisos. Rode uma vez ao
        começar; ajuda só os avisos ainda na fila.
      </p>
      <Button pending={pending} onClick={() => void runImport()}>
        Importar contatos
      </Button>
      {outcome && (
        <Note tone={outcome.tone} className="justify-self-stretch">
          {outcome.text}
        </Note>
      )}
    </div>
  )
}
