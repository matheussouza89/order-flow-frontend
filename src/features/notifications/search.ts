import { z } from 'zod'
import type { NotificationState } from '@/shared/api/types'
import { pageParam } from '@/shared/lib/pageSearch'

export const NOTIFICATION_SLUGS = {
  falhou: 'FAILED',
  'na-fila': 'PENDING',
  enviada: 'SENT',
  'sem-destinatario': 'NO_RECIPIENT',
  substituida: 'SUPERSEDED',
} as const satisfies Record<string, NotificationState>

export type NotificationSlug = keyof typeof NOTIFICATION_SLUGS

export const NOTIFICATION_SLUG_LIST = Object.keys(NOTIFICATION_SLUGS) as NotificationSlug[]

export const notificationsSearchSchema = z.object({
  estado: z
    .enum(NOTIFICATION_SLUG_LIST as [NotificationSlug, ...NotificationSlug[]])
    .catch('falhou')
    .default('falhou'),
  page: pageParam,
})

export type NotificationsSearch = z.infer<typeof notificationsSearchSchema>
