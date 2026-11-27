import type { Meta, StoryObj } from '@storybook/react-vite'
import { delay, http } from 'msw'
import { API, errorBody, handlers } from '@/mocks/handlers'
import { CatalogPage } from './CatalogPage'

const meta = {
  title: 'Telas/Catálogo',
  component: CatalogPage,
  parameters: { app: true },
  args: { search: { page: 1, sort: 'novos' }, onSearchChange: () => undefined },
} satisfies Meta<typeof CatalogPage>

export default meta
type Story = StoryObj<typeof meta>

export const ComProdutos: Story = {}

export const Carregando: Story = {
  parameters: {
    msw: [
      http.get(`${API}/products`, async () => {
        await delay('infinite')
        return new Response()
      }),
      ...handlers,
    ],
  },
}

export const Erro: Story = {
  parameters: {
    msw: [http.get(`${API}/products`, () => errorBody(503, 'Service unavailable')), ...handlers],
  },
}
