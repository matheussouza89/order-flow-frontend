import { toast, Toaster as SonnerToaster } from 'sonner'
import { MOBILE_QUERY, useMediaQuery } from '@/shared/lib/useMediaQuery'

export const TOAST_DURATION_MS = 4000

export function Toaster() {
  const mobile = useMediaQuery(MOBILE_QUERY)
  return (
    <SonnerToaster
      position={mobile ? 'bottom-center' : 'bottom-right'}
      duration={TOAST_DURATION_MS}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex w-full items-center gap-3 rounded-box border border-success-line bg-success-bg px-4 py-3 text-[15px] text-success-text shadow-float before:size-2.5 before:shrink-0 before:bg-success-mark before:content-[""]',
          actionButton:
            'ml-auto !bg-transparent !p-0 font-medium !text-accent underline underline-offset-3',
        },
      }}
    />
  )
}

export function showSuccess(message: string, action?: { label: string; onClick: () => void }) {
  toast(message, action ? { action } : undefined)
}
