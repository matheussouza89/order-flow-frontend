import { QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createAppRouter } from '@/app/router'
import { createQueryClient } from '@/app/queryClient'
import { installSessionInterceptors, signIn, signOut, type Session } from '@/features/auth'
import { fakeTokens } from './jwt'

type RenderOptions = {
  route?: string
  session?: Session | null
  width?: number
}

function mockWidth(width: number) {
  window.matchMedia = (query: string) => {
    const max = query.match(/max-width:\s*(\d+)px/)
    const min = query.match(/min-width:\s*(\d+)px/)
    const matches = max ? width <= Number(max[1]) : min ? width >= Number(min[1]) : false
    return {
      matches,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    } as MediaQueryList
  }
}

async function prepare({ session = null, width = 1280 }: RenderOptions) {
  mockWidth(width)
  installSessionInterceptors()
  if (session) signIn(fakeTokens({ sub: session.userId, role: session.role }))
  else await signOut()
}

export async function renderRoute(route: string, options: Omit<RenderOptions, 'route'> = {}) {
  await prepare(options)
  const queryClient = createQueryClient()
  const router = createAppRouter(queryClient, createMemoryHistory({ initialEntries: [route] }))
  const result = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  await screen.findByRole('banner')
  return { ...result, router, queryClient }
}

export async function renderWithProviders(ui: ReactNode, options: RenderOptions = {}) {
  await prepare(options)
  const queryClient = createQueryClient()
  const rootRoute = createRootRoute()
  const pageRoute = createRoute({ getParentRoute: () => rootRoute, path: '$', component: () => ui })
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => ui,
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute, pageRoute]),
    history: createMemoryHistory({ initialEntries: [options.route ?? '/'] }),
  })
  const result = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { ...result, router, queryClient }
}
