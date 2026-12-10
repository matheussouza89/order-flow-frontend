import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type {
  ImportResponse,
  NotificationResponse,
  NotificationState,
  PageResponse,
} from '@/shared/api/types'
import { ADMIN_PAGE_SIZE } from '@/shared/lib/pageSearch'

export async function fetchNotifications(
  state: NotificationState,
  page: number,
): Promise<PageResponse<NotificationResponse>> {
  const { data } = await api.get<PageResponse<NotificationResponse>>('/admin/notifications', {
    params: { state, page: page - 1, size: ADMIN_PAGE_SIZE, sort: ['updatedAt,desc', 'id,asc'] },
  })
  return data
}

export async function fetchNotificationCount(state: NotificationState): Promise<number> {
  const { data } = await api.get<PageResponse<NotificationResponse>>('/admin/notifications', {
    params: { state, page: 0, size: 1 },
  })
  return data.totalElements
}

export async function importContacts(): Promise<ImportResponse> {
  const { data } = await api.post<ImportResponse>('/admin/notifications/contacts/import')
  return data
}

export function notificationsQuery(state: NotificationState, page: number) {
  return queryOptions({
    queryKey: ['notifications', state, page],
    queryFn: () => fetchNotifications(state, page),
    staleTime: 0,
    refetchOnWindowFocus: true,
    placeholderData: keepPreviousData,
  })
}

export function notificationCountQuery(state: NotificationState) {
  return queryOptions({
    queryKey: ['notifications', 'count', state],
    queryFn: () => fetchNotificationCount(state),
    staleTime: 0,
    refetchOnWindowFocus: true,
  })
}

export function importText({ imported }: ImportResponse): string {
  if (imported === 0) return 'Nenhum contato novo para importar.'
  if (imported === 1) return '1 contato importado.'
  return `${imported} contatos importados.`
}

export function showsLastError(state: NotificationState): boolean {
  return state === 'FAILED' || state === 'PENDING'
}
