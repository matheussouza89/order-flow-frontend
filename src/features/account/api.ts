import { queryOptions } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { UserResponse } from '@/shared/api/types'

export async function fetchUser(id: string): Promise<UserResponse> {
  const { data } = await api.get<UserResponse>(`/users/${id}`)
  return data
}

export async function updateName(id: string, name: string): Promise<UserResponse> {
  const { data } = await api.put<UserResponse>(`/users/${id}/name`, { name })
  return data
}

export async function updateEmail(id: string, email: string): Promise<UserResponse> {
  const { data } = await api.put<UserResponse>(`/users/${id}/email`, { email })
  return data
}

export async function updatePassword(id: string, password: string): Promise<UserResponse> {
  const { data } = await api.put<UserResponse>(`/users/${id}/password`, { password })
  return data
}

export function userKey(id: string) {
  return ['user', id] as const
}

export function userQuery(id: string) {
  return queryOptions({ queryKey: userKey(id), queryFn: () => fetchUser(id) })
}
