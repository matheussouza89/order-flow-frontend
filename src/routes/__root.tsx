import { createRootRouteWithContext } from '@tanstack/react-router'
import { AppShell } from '@/app/AppShell'
import { NotFound } from '@/app/NotFound'
import type { RouterContext } from '@/app/router'

export const Route = createRootRouteWithContext<RouterContext>()({
  component: AppShell,
  notFoundComponent: NotFound,
})
