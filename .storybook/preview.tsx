import type { Preview } from '@storybook/react-vite'
import { QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { mswLoader } from 'msw-storybook-addon/csf3'
import { createQueryClient } from '../src/app/queryClient'
import { Toaster } from '../src/shared/ui/Toaster'
import { handlers } from '../src/mocks/handlers'
import '../src/app/styles.css'

const preview: Preview = {
  loaders: [mswLoader()],
  parameters: {
    msw: [...handlers],
  },
  globalTypes: {
    theme: {
      description: 'Tema',
      toolbar: {
        title: 'Tema',
        items: [
          { value: 'light', title: 'Claro' },
          { value: 'dark', title: 'Escuro' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'light' },
  decorators: [
    (Story, context) => {
      if (!context.parameters.app) return <Story />
      const rootRoute = createRootRoute({
        component: () => (
          <div className="mx-auto max-w-6xl p-4">
            <Story />
            <Toaster />
          </div>
        ),
      })
      const router = createRouter({
        routeTree: rootRoute,
        history: createMemoryHistory({ initialEntries: ['/'] }),
      })
      return (
        <QueryClientProvider client={createQueryClient()}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      )
    },
    (Story, context) => {
      document.documentElement.dataset.theme = String(context.globals.theme)
      return <Story />
    },
  ],
}

export default preview
