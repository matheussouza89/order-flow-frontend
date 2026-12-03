import { useNavigate } from '@tanstack/react-router'
import { signOut } from '@/features/auth'
import { showSuccess } from '@/shared/ui/Toaster'

export function useSignOut() {
  const navigate = useNavigate()
  return async () => {
    await signOut()
    await navigate({ to: '/' })
    showSuccess('Você saiu da conta')
  }
}
