import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createQueryClient } from './app/queryClient'
import { createAppRouter } from './app/router'
import { initSession, installSessionInterceptors } from './features/auth'
import { followSystemTheme } from './shared/theme/theme'
import './app/styles.css'

async function startMocks() {
  if (import.meta.env.VITE_MOCKS !== 'true') return
  const { worker } = await import('./mocks/browser')
  await worker.start({ onUnhandledFrame: 'bypass' })
}

await startMocks()
followSystemTheme()
installSessionInterceptors()
await initSession()

const queryClient = createQueryClient()
const router = createAppRouter(queryClient)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
