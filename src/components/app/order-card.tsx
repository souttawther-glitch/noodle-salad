import type { ReactNode } from 'react'
import type { PlacedOrder } from '@/lib/api.functions'
import { formatKs } from '@/lib/format'

const AVATAR = [
  'bg-primary text-primary-foreground',
  'bg-accent text-accent-foreground',
  'bg-success text-white',
  'bg-orange-400 text-white',
  'bg-amber-700 text-white',
  'bg-rose-400 text-white',
]

export function avatarClass(seed: number) {
  return AVATAR[seed % AVATAR.length]
}

export function OrderCard({ order, action }: { order: PlacedOrder; action?: ReactNode }) {
  return (
    <article className="animate-pop rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border">
      <header className="mb-2 flex items-center gap-3">
        <span
          className={`grid size-9 shrink-0 place-items-center rounded-full font-display font-extrabold ${avatarClass(order.personId)}`}
          aria-hidden
        >
          {order.personName.trim().charAt(0).toUpperCase()}
        </span>
        <h3 className="min-w-0 flex-1 truncate font-bold">{order.personName}</h3>
        <span className="font-display font-extrabold text-primary">{formatKs(order.total)}</span>
        {action}
      </header>
      <ul className="space-y-1 pl-12 text-sm">
        {order.items.map((i) => (
          <li key={i.id} className="flex gap-2">
            <span className="font-extrabold tabular-nums text-primary">{i.quantity}×</span>
            <span className="min-w-0 flex-1">
              <span className="font-semibold">{i.name}</span>
              {i.addons.length > 0 && (
                <span className="text-muted-foreground"> + {i.addons.map((a) => a.name).join(', ')}</span>
              )}
            </span>
            <span className="text-muted-foreground tabular-nums">{formatKs(i.lineTotal)}</span>
          </li>
        ))}
      </ul>
      {order.note && (
        <p className="mt-2 ml-12 rounded-xl bg-secondary px-3 py-1.5 text-xs">📝 {order.note}</p>
      )}
    </article>
  )
}
