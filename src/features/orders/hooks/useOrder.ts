import { useQuery } from '@tanstack/react-query'
import { orderQuery } from '../api'

export function useOrder(id: string) {
  return useQuery({ ...orderQuery(id), staleTime: 0, refetchOnWindowFocus: true })
}
