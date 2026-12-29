import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'gold' | 'ghost' | 'danger' | 'ivory' | 'success'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  icon?: ReactNode
}

const styles: Record<Variant, string> = {
  gold: 'bg-gold text-ink hover:bg-gold-soft',
  ghost: 'bg-transparent text-ivory border border-gold/40 hover:border-gold hover:bg-white/5',
  danger: 'bg-crimson text-ivory hover:bg-red-700',
  ivory: 'bg-ivory text-ink hover:bg-white',
  success: 'bg-emerald-600 text-white hover:bg-emerald-500',
}

export function Button({ variant = 'gold', icon, className = '', children, ...props }: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-lg font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]} ${className}`}
      {...props}
    >
      {icon}
      {children}
    </button>
  )
}
