import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/shared/lib/utils'
import { Spinner } from './Spinner'

export const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control border font-medium',
    'transition-[background-color,border-color,transform] duration-150 ease-[cubic-bezier(.2,.8,.2,1)]',
    '[@media(hover:hover)_and_(pointer:fine)]:hover:enabled:-translate-y-px',
    'active:enabled:translate-y-px active:enabled:scale-[.985] active:enabled:duration-[90ms]',
    'disabled:cursor-not-allowed disabled:border-line disabled:bg-bg disabled:text-disabled',
  ],
  {
    variants: {
      variant: {
        primary:
          'border-accent bg-accent text-on-accent hover:enabled:bg-[color-mix(in_oklab,var(--accent)_86%,var(--ink))]',
        secondary:
          'border-line bg-surface text-accent hover:enabled:border-line-hover hover:enabled:bg-accent-soft',
        danger:
          'border-danger-line bg-surface text-danger-mark hover:enabled:border-danger-line-hover hover:enabled:bg-danger-bg',
      },
      size: {
        md: 'h-11 px-5 text-[15px]',
        sm: 'h-9 px-3 text-sm',
      },
      block: {
        true: 'w-full',
        false: '',
      },
    },
    defaultVariants: { variant: 'secondary', size: 'md', block: false },
  },
)

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    pending?: boolean
    asChild?: boolean
  }

export function Button({
  className,
  variant,
  size,
  block,
  pending = false,
  asChild = false,
  disabled,
  type,
  children,
  ...props
}: ButtonProps) {
  if (asChild) {
    return (
      <Slot className={cn(buttonVariants({ variant, size, block }), className)} {...props}>
        {children}
      </Slot>
    )
  }
  return (
    <button
      type={type ?? 'button'}
      className={cn(buttonVariants({ variant, size, block }), className)}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      {...props}
    >
      {pending && <Spinner />}
      {children}
    </button>
  )
}
