import type { ReactNode } from 'react'

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid place-items-center py-6 sm:py-10">
      <section className="grid w-full max-w-100 gap-5 rounded-box border border-line bg-surface p-6">
        <h1 className="font-cond text-[28px] leading-[1.1] font-bold">{title}</h1>
        {children}
      </section>
    </div>
  )
}
