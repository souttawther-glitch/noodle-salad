import { Link } from '@tanstack/react-router'
import { cn } from '@/lib/utils'

export function BrandMark({ className }: { className?: string }) {
  return (
    <Link to="/" className={cn('flex items-center gap-2', className)}>
      <span className="grid size-10 place-items-center rounded-2xl bg-primary text-xl shadow-md shadow-primary/30">
        🍜
      </span>
      <span className="leading-tight">
        <span className="block font-display text-lg font-extrabold">ခေါက်ဆွဲသုပ်</span>
        <span className="block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
          Team food orders
        </span>
      </span>
    </Link>
  )
}

export function StatusBadge({ status }: { status: 'open' | 'confirmed' | 'cancelled' }) {
  const map = {
    open: 'bg-accent text-accent-foreground',
    confirmed: 'bg-success text-white',
    cancelled: 'bg-muted text-muted-foreground line-through',
  } as const
  const label = { open: '🟢 Open', confirmed: '✅ Confirmed', cancelled: '✖ Cancelled' }[status]
  return (
    <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap', map[status])}>
      {label}
    </span>
  )
}
