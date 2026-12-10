import { useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { describeLongAction, isStillRunning, toApiFailure } from '@/shared/api/failure'
import { Button } from '@/shared/ui/Button'
import { Note, type NoteTone } from '@/shared/ui/Note'
import { rebuildSales, rebuildText } from '../api'

type Outcome = { tone: NoteTone; text: string }

const UNAVAILABLE_TEXT = 'O serviço de pedidos não respondeu. Nada se perdeu. Tente de novo.'

export function RebuildPanel() {
  const queryClient = useQueryClient()
  const running = useRef(false)
  const [pending, setPending] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)

  async function rebuild() {
    if (running.current) return
    running.current = true
    setPending(true)
    setOutcome(null)
    try {
      const result = await rebuildSales()
      setOutcome({ tone: 'success', text: rebuildText(result) })
      void queryClient.invalidateQueries({ queryKey: ['sales'] })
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
      <p className="text-[15px] text-muted">
        Os números parecem errados? Refazer o relatório relê todos os pedidos. Leva alguns segundos
        e pode ser repetido.
      </p>
      <Button pending={pending} onClick={() => void rebuild()}>
        Refazer relatório
      </Button>
      {outcome && (
        <Note tone={outcome.tone} className="justify-self-stretch">
          {outcome.text}
        </Note>
      )}
    </div>
  )
}
