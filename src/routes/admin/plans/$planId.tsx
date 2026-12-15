import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { ArrowLeft, ClipboardCopy, Pencil, Trash2 } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { toast } from 'sonner'

import { AdminHeader } from '@/components/admin/admin-header'
import { ConfirmDialog } from '@/components/admin/confirm-dialog'
import { AdminLogin } from '@/components/admin/login'
import { PlanActions, shareUrl } from '@/components/admin/plan-actions'
import { PlanDialog } from '@/components/admin/plan-dialog'
import { useAction } from '@/components/admin/use-action'
import { StatusBadge } from '@/components/app/brand'
import { Countdown } from '@/components/app/countdown'
import { OrderCard } from '@/components/app/order-card'
import { Button } from '@/components/ui/button'
import { deleteOrder, getAdminPlan } from '@/lib/api.functions'
import type { PlacedOrder } from '@/lib/api.functions'
import { formatKs, formatPlanDate, useMounted } from '@/lib/format'

export const Route = createFileRoute('/admin/plans/$planId')({
  loader: ({ params }) => getAdminPlan({ data: { id: Number(params.planId) } }),
  head: () => ({ meta: [{ title: 'Plan · Admin · ခေါက်ဆွဲသုပ်' }] }),
  component: PlanDetailPage,
})

type SummaryRow = { shop: string; label: string; qty: number; total: number }

function summarise(orders: PlacedOrder[]): SummaryRow[] {
  const map = new Map<string, SummaryRow>()
  for (const o of orders)
    for (const i of o.items) {
      const addons = i.addons.map((a) => a.name).sort()
      const label = addons.length ? `${i.name} + ${addons.join(', ')}` : i.name
      const key = `${i.shopName}|${label}`
      const row = map.get(key) ?? { shop: i.shopName, label, qty: 0, total: 0 }
      row.qty += i.quantity
      row.total += i.lineTotal
      map.set(key, row)
    }
  return [...map.values()].sort((a, b) => a.shop.localeCompare(b.shop) || b.qty - a.qty)
}

function PlanDetailPage() {
  const data = Route.useLoaderData()
  const router = useRouter()
  const mounted = useMounted()
  const { run } = useAction()

  useEffect(() => {
    const t = setInterval(() => router.invalidate(), 20000)
    return () => clearInterval(t)
  }, [router])

  const orders = data.isAdmin && data.plan ? data.orders : []
  const summary = useMemo(() => summarise(orders), [orders])

  if (!data.isAdmin) return <AdminLogin />
  if (!data.plan)
    return (
      <div className="bg-noodle min-h-screen">
        <AdminHeader />
        <main className="mx-auto max-w-content px-4 py-16 text-center sm:px-6">
          <p className="mb-2 text-5xl">🫥</p>
          <h1 className="mb-4 font-display text-3xl font-extrabold">This plan is gone</h1>
          <Button asChild>
            <Link to="/admin">Back to plans</Link>
          </Button>
        </main>
      </div>
    )

  const { plan, shops, waiting } = data
  const shopsForPlan = shops.filter((s) => plan.shopIds.includes(s.id))
  const shops_ = [...new Set(summary.map((r) => r.shop))]

  function summaryText() {
    const lines = [`🍜 ${plan.name} — ${formatPlanDate(plan.planDate)}`, '']
    for (const shop of shops_) {
      lines.push(`🏪 ${shop}`)
      for (const r of summary.filter((x) => x.shop === shop)) lines.push(`  ${r.qty} × ${r.label}`)
      lines.push('')
    }
    lines.push('👥 By person')
    for (const o of orders) {
      lines.push(`• ${o.personName} — ${formatKs(o.total)}`)
      for (const i of o.items)
        lines.push(
          `   ${i.quantity}× ${i.name}${i.addons.length ? ` + ${i.addons.map((a) => a.name).join(', ')}` : ''}`,
        )
      if (o.note) lines.push(`   📝 ${o.note}`)
    }
    lines.push('', `Total: ${formatKs(plan.total)}`)
    return lines.join('\n')
  }

  return (
    <div className="bg-noodle min-h-screen pb-16">
      <AdminHeader />
      <main className="mx-auto max-w-content px-4 sm:px-6">
        <Link
          to="/admin"
          className="mb-4 inline-flex items-center gap-1 text-sm font-bold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> All plans
        </Link>

        <section className="mb-6 grid gap-4 md:grid-cols-[1fr_1fr] md:items-center">
          <div>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <StatusBadge status={plan.status} />
              <span className="text-sm font-bold text-primary">{formatPlanDate(plan.planDate)}</span>
            </div>
            <div className="mb-2 flex items-start gap-2">
              <h1 className="font-display text-4xl leading-tight font-extrabold">{plan.name}</h1>
              <PlanDialog
                plan={plan}
                shops={shops}
                trigger={
                  <Button variant="ghost" size="icon" aria-label="Edit plan" className="mt-1">
                    <Pencil />
                  </Button>
                }
              />
            </div>
            <p className="mb-4 text-sm text-muted-foreground">
              From {shopsForPlan.map((s) => s.name).join(', ') || '—'}
            </p>
            {mounted && (
              <p className="mb-4 truncate rounded-xl bg-card px-3 py-2 font-mono text-xs ring-1 ring-border">
                {shareUrl(plan.shareToken)}
              </p>
            )}
            <PlanActions plan={plan} afterDelete />
          </div>
          <Countdown arrivalAt={plan.arrivalAt} status={plan.status} />
        </section>

        <div className="mb-6 grid grid-cols-3 gap-2 sm:gap-4">
          <Stat label="Ordered" value={String(orders.length)} />
          <Stat label="Waiting" value={String(waiting.length)} />
          <Stat label="Total" value={formatKs(plan.total)} />
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <section className="space-y-4">
            <div className="rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-extrabold">Order for the shop</h2>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={orders.length === 0}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(summaryText())
                      toast.success('Summary copied — ready for Viber/Telegram 📋')
                    } catch {
                      toast.error('Could not copy. Select the text manually.')
                    }
                  }}
                >
                  <ClipboardCopy /> Copy
                </Button>
              </div>
              {summary.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing ordered yet.</p>
              ) : (
                <div className="space-y-4">
                  {shops_.map((shop) => (
                    <div key={shop}>
                      <p className="mb-1 text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
                        🏪 {shop}
                      </p>
                      <ul className="divide-y divide-border">
                        {summary
                          .filter((r) => r.shop === shop)
                          .map((r) => (
                            <li key={r.label} className="flex items-center gap-3 py-2 text-sm">
                              <span className="grid min-w-9 place-items-center rounded-lg bg-primary px-2 py-0.5 font-display font-extrabold text-primary-foreground">
                                {r.qty}×
                              </span>
                              <span className="flex-1 font-semibold">{r.label}</span>
                              <span className="text-muted-foreground tabular-nums">{formatKs(r.total)}</span>
                            </li>
                          ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border sm:p-5">
              <h2 className="mb-2 font-display text-xl font-extrabold">Still waiting on 🤔</h2>
              {waiting.length === 0 ? (
                <p className="text-sm text-muted-foreground">Everyone has ordered. Legendary. 🏆</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {waiting.map((p) => (
                    <span key={p.id} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-bold">
                      {p.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section>
            <h2 className="mb-3 font-display text-2xl font-extrabold">Orders by person</h2>
            {orders.length === 0 ? (
              <div className="rounded-3xl border-2 border-dashed border-border p-8 text-center">
                <p className="mb-1 text-4xl">📭</p>
                <p className="font-bold">No orders yet</p>
                <p className="text-sm text-muted-foreground">Share the link to get the noodles rolling.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((o) => (
                  <OrderCard
                    key={o.id}
                    order={o}
                    action={
                      <ConfirmDialog
                        trigger={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Delete ${o.personName}'s order`}
                            className="text-destructive"
                          >
                            <Trash2 />
                          </Button>
                        }
                        title={`Delete ${o.personName}’s order?`}
                        description="They’ll reappear in the name list and can order again."
                        onConfirm={() => run(() => deleteOrder({ data: { id: o.id } }), 'Order deleted')}
                      />
                    }
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-card p-3 shadow-sm ring-1 ring-border sm:p-4">
      <p className="truncate font-display text-xl font-extrabold sm:text-3xl">{value}</p>
      <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">{label}</p>
    </div>
  )
}
