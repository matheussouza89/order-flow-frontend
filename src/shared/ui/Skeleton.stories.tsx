import type { Meta, StoryObj } from '@storybook/react-vite'
import { Skeleton } from './Skeleton'

const meta = {
  title: 'Design system/Skeleton',
  component: Skeleton,
} satisfies Meta<typeof Skeleton>

export default meta
type Story = StoryObj<typeof meta>

export const Card: Story = {
  render: () => (
    <div className="grid w-64 gap-2.5 rounded-box border border-line bg-surface p-4">
      <Skeleton className="h-24" />
      <Skeleton className="h-4 w-3/5" />
      <Skeleton className="h-3.5 w-11/12" />
      <Skeleton className="h-5 w-2/5" />
      <Skeleton className="h-11 rounded-control" />
    </div>
  ),
}
