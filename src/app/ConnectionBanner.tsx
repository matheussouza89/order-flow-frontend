import { useConnectionStatus } from '@/shared/api/connection'

export function ConnectionBanner() {
  const status = useConnectionStatus()
  if (status === 'online') return null
  return (
    <div
      role="status"
      className="flex items-center gap-3 border-b border-warning-line bg-warning-bg px-4 py-2.5 text-[15px] text-warning-text before:size-2.5 before:shrink-0 before:bg-warning-mark before:content-['']"
    >
      Sem conexão com o servidor. A página tenta de novo sozinha.
    </div>
  )
}
