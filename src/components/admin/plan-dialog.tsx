import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { savePlan } from '@/lib/api.functions'
import type { PlanSummary, Shop } from '@/lib/api.functions'
import { toDateInput, toTimeInput } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAction } from './use-action'

export function PlanDialog({
  trigger,
  shops,
  plan,
}: {
  trigger: ReactNode
  shops: Shop[]
  plan?: PlanSummary
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [shopIds, setShopIds] = useState<number[]>([])
  const [error, setError] = useState('')
  const { run, pending } = useAction()
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    setError('')
    if (plan) {
      const at = new Date(plan.arrivalAt)
      setName(plan.name)
      setDate(plan.planDate)
      setTime(toTimeInput(at))
      setShopIds(plan.shopIds)
    } else {
      const at = new Date(Date.now() + 60 * 60 * 1000)
      at.setMinutes(Math.ceil(at.getMinutes() / 15) * 15, 0, 0)
      setName(`Lunch · ${at.toLocaleDateString(undefined, { weekday: 'long' })}`)
      setDate(toDateInput(new Date()))
      setTime(toTimeInput(at))
      setShopIds(shops.length === 1 ? [shops[0].id] : [])
    }
  }, [open, plan, shops])

  const quickTimes = [15, 30, 45, 60, 90]

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setError('Give the plan a name.')
    if (!date || !time) return setError('Pick a date and arrival time.')
    if (shopIds.length === 0) return setError('Pick at least one shop.')
    const arrivalAt = new Date(`${date}T${time}`).toISOString()
    try {
      const res = await run(
        () => savePlan({ data: { id: plan?.id, name, planDate: date, arrivalAt, shopIds } }),
        plan ? 'Plan updated' : 'Plan created! Share the link 🍜',
      )
      setOpen(false)
      if (!plan) navigate({ to: '/admin/plans/$planId', params: { planId: String(res.id) } })
    } catch {
      /* toasted */
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-extrabold">
              {plan ? 'Edit plan' : 'New food plan'}
            </DialogTitle>
            <DialogDescription>Set when the food lands — everyone gets a countdown.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="plan-name">Plan name</Label>
            <Input id="plan-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="plan-date">Date</Label>
              <Input id="plan-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-time">Food arrives at</Label>
              <Input id="plan-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <span className="self-center text-xs font-bold text-muted-foreground">Arrives in:</span>
            {quickTimes.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  const at = new Date(Date.now() + m * 60000)
                  setDate(toDateInput(at))
                  setTime(toTimeInput(at))
                }}
                className="rounded-full bg-secondary px-3 py-1.5 text-xs font-bold hover:bg-accent"
              >
                +{m}m
              </button>
            ))}
          </div>
          <fieldset className="space-y-2">
            <legend className="mb-1.5 text-sm font-medium">Order from</legend>
            {shops.length === 0 ? (
              <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">
                Add a shop in the “Shops & menu” tab first.
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {shops.map((s) => {
                  const on = shopIds.includes(s.id)
                  return (
                    <label
                      key={s.id}
                      className={cn(
                        'flex cursor-pointer items-center gap-3 rounded-xl bg-card p-3 ring-1 ring-border',
                        on && 'bg-primary/5 ring-2 ring-primary',
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() =>
                          setShopIds((ids) => (on ? ids.filter((x) => x !== s.id) : [...ids, s.id]))
                        }
                        className="size-5 accent-[var(--primary)]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold">{s.name}</span>
                        <span className="text-xs text-muted-foreground">{s.menu.length} dishes</span>
                      </span>
                    </label>
                  )
                })}
              </div>
            )}
          </fieldset>
          {error && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={pending}>
              {pending ? 'Saving…' : plan ? 'Save changes' : 'Create plan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
