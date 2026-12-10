import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import type { IsoDate } from '@/shared/api/types'
import { DateField } from './DateField'

function Controlled({ initial, error }: { initial: IsoDate | ''; error?: string }) {
  const [value, setValue] = useState<IsoDate | ''>(initial)
  return (
    <div className="max-w-56">
      <DateField label="De" value={value} onChange={setValue} error={error} />
    </div>
  )
}

const meta = {
  title: 'Design system/DateField',
  component: Controlled,
  args: { initial: '2026-11-01' },
} satisfies Meta<typeof Controlled>

export default meta
type Story = StoryObj<typeof meta>

export const Preenchido: Story = {}
export const Vazio: Story = { args: { initial: '' } }
export const ComErro: Story = { args: { error: 'O início precisa ser até o fim.' } }
