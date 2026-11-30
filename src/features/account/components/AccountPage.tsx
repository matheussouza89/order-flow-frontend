import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { emailSchema, nameSchema, passwordSchema, signOut, useSession } from '@/features/auth'
import { useDelayedFlag } from '@/shared/lib/useDelayedFlag'
import { Button } from '@/shared/ui/Button'
import { ErrorBlock } from '@/shared/ui/ErrorBlock'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Skeleton } from '@/shared/ui/Skeleton'
import { showSuccess } from '@/shared/ui/Toaster'
import { updateEmail, updateName, updatePassword, userQuery } from '../api'
import { AccountForm } from './AccountForm'

export function AccountPage() {
  const session = useSession()
  const navigate = useNavigate()
  const userId = session?.userId ?? ''
  const query = useQuery({ ...userQuery(userId), enabled: Boolean(session) })
  const showSkeleton = useDelayedFlag(query.isPending)

  async function leave() {
    await signOut()
    await navigate({ to: '/' })
    showSuccess('Você saiu da conta')
  }

  function content() {
    if (query.isError && !query.data) {
      return (
        <ErrorBlock
          prominent
          title="Sua conta não carregou"
          text="O serviço de contas não respondeu. Tente de novo em instantes."
          onRetry={() => void query.refetch()}
        />
      )
    }
    if (!query.data) {
      return showSkeleton ? <Skeleton className="h-40 rounded-box" /> : null
    }
    const user = query.data
    return (
      <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AccountForm
          userId={userId}
          field="name"
          label="Nome"
          autoComplete="name"
          initialValue={user.name}
          schema={nameSchema}
          submitLabel="Salvar nome"
          successText="Nome salvo"
          save={(value) => updateName(userId, value)}
        />
        <AccountForm
          userId={userId}
          field="email"
          label="E-mail"
          type="email"
          autoComplete="email"
          hint="Vale na hora: o próximo login usa o e-mail novo, e os avisos de pedido vão para ele."
          initialValue={user.email}
          schema={emailSchema}
          submitLabel="Salvar e-mail"
          successText="E-mail salvo"
          save={(value) => updateEmail(userId, value)}
        />
        <AccountForm
          userId={userId}
          field="password"
          label="Senha nova"
          type="password"
          autoComplete="new-password"
          hint="Mínimo de 8 caracteres. Aparelhos já conectados continuam conectados."
          initialValue=""
          schema={passwordSchema}
          submitLabel="Trocar senha"
          successText="Senha trocada"
          save={(value) => updatePassword(userId, value)}
          clearAfterSave
        />
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Conta"
        actions={
          <Button size="sm" onClick={() => void leave()}>
            Sair
          </Button>
        }
      />
      {content()}
    </>
  )
}
