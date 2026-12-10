import type { Meta, StoryObj } from '@storybook/react-vite'
import type { DailySalesResponse } from '@/shared/api/types'
import { addDays } from '@/shared/lib/dates'
import { SalesChart } from './SalesChart'

const PATTERN = [0, 1849.8, 769.8, 0, 2389.6, 1599, 459.8, 0, 3120.5, 899.7]

const days: DailySalesResponse[] = Array.from({ length: 30 }, (_, index) => ({
  date: addDays('2026-11-01', index),
  total: PATTERN[index % PATTERN.length] ?? 0,
}))

const meta = {
  title: 'Vendas/Gráfico por dia',
  component: SalesChart,
  args: { days },
  decorators: [
    (Story) => (
      <div className="rounded-box border border-line bg-surface p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SalesChart>

export default meta
type Story = StoryObj<typeof meta>

export const ComDiasSemVenda: Story = {}
export const SemVendas: Story = { args: { days: days.map((day) => ({ ...day, total: 0 })) } }
export const NoCelular: Story = { globals: { viewport: { value: 'mobile1', isRotated: false } } }
