import { cn } from '@/lib/utils'
import { formatTime, funnyMessage, splitDuration, useNow } from '@/lib/format'
import type { PlanStatus } from '@/lib/api.functions'

function Unit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex min-w-16 flex-col items-center rounded-2xl bg-background/90 px-3 py-2 shadow-sm ring-1 ring-black/5 sm:min-w-20">
      <span className="font-display text-3xl font-extrabold tabular-nums sm:text-4xl">
        {String(value).padStart(2, '0')}
      </span>
      <span className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
        {label}
      </span>
    </div>
  )
}

export function Countdown({
  arrivalAt,
  status,
  compact = false,
}: {
  arrivalAt: string
  status: PlanStatus
  compact?: boolean
}) {
  const now = useNow()
  const target = new Date(arrivalAt).getTime()

  if (status === 'cancelled') {
    return (
      <div
        className={cn(
          'rounded-3xl bg-muted p-5 text-center',
          compact && 'rounded-2xl p-3 text-left',
        )}
      >
        <p className="font-display text-lg font-bold">Plan cancelled 😢</p>
        {!compact && (
          <p className="text-sm text-muted-foreground">
            Your stomach has been notified. Maybe next time.
          </p>
        )}
      </div>
    )
  }

  if (now === null) {
    return (
      <div
        className={cn(
          'h-36 animate-pulse rounded-3xl bg-secondary motion-reduce:animate-none',
          compact && 'h-12 rounded-2xl',
        )}
        aria-hidden
      />
    )
  }

  const left = target - now
  const arrived = left <= 0
  const { hours, minutes, seconds } = splitDuration(left)
  const message = funnyMessage(left)

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-x-2 text-sm">
        <span
          className={cn(
            'font-display font-extrabold tabular-nums',
            arrived ? 'text-success' : 'text-primary',
          )}
        >
          {arrived ? '🍽️ Arrived' : `⏱ ${hours ? `${hours}h ` : ''}${minutes}m ${seconds}s`}
        </span>
        <span className="text-muted-foreground">{message}</span>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-3xl p-5 text-center sm:p-6',
        arrived
          ? 'bg-gradient-to-br from-emerald-200 via-lime-100 to-amber-100'
          : 'bg-gradient-to-br from-accent via-amber-200 to-orange-200',
      )}
      role="timer"
      aria-live="off"
    >
      <p className="mb-3 text-xs font-extrabold tracking-[0.2em] text-foreground/70 uppercase">
        {arrived ? 'Food arrived' : `Food arrives at ${formatTime(arrivalAt)}`}
      </p>
      {arrived ? (
        <div className="mb-3 flex items-center justify-center gap-3">
          <span className="animate-wiggle text-5xl">🍜</span>
          <span className="font-display text-2xl font-extrabold sm:text-3xl">
            {hours > 0 ? `${hours}h ` : ''}
            {minutes}m {seconds}s ago
          </span>
        </div>
      ) : (
        <div className="mb-3 flex items-center justify-center gap-2">
          {hours > 0 && <Unit value={hours} label="hrs" />}
          <Unit value={minutes} label="min" />
          <Unit value={seconds} label="sec" />
        </div>
      )}
      <p className="font-display text-base font-bold text-balance sm:text-lg">{message}</p>
      {status === 'confirmed' && (
        <p className="mt-2 inline-block rounded-full bg-background/80 px-3 py-1 text-xs font-bold">
          ✅ Order confirmed with the shop
        </p>
      )}
    </div>
  )
}
