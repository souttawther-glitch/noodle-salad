import { Link, createFileRoute } from '@tanstack/react-router'
import { CalendarPlus, ChevronRight } from 'lucide-react'

import { AdminHeader } from '@/components/admin/admin-header'
import { AdminLogin } from '@/components/admin/login'
import { PeoplePanel } from '@/components/admin/people-panel'
import { PlanActions } from '@/components/admin/plan-actions'
import { PlanDialog } from '@/components/admin/plan-dialog'
import { ShopsPanel } from '@/components/admin/shops-panel'
import { StatusBadge } from '@/components/app/brand'
import { Countdown } from '@/components/app/countdown'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getAdminDashboard } from '@/lib/api.functions'
import type { PlanSummary, Shop } from '@/lib/api.functions'
import { formatKs, formatPlanDate } from '@/lib/format'

export const Route = createFileRoute('/admin/')({
  loader: () => getAdminDashboard(),
  head: () => ({ meta: [{ title: 'Admin kitchen · ခေါက်ဆွဲသုပ်' }] }),
  component: AdminPage,
})

function AdminPage() {
  const data = Route.useLoaderData()
  if (!data.isAdmin) return <AdminLogin />
  return <Dashboard shops={data.shops} people={data.people} plans={data.plans} />
}

function Dashboard({
  shops,
  people,
  plans,
}: {
  shops: Shop[]
  people: { id: number; name: string; active: boolean }[]
  plans: PlanSummary[]
}) {
  const activePeople = people.filter((p) => p.active).length
  const dishCount = shops.reduce((s, x) => s + x.menu.length, 0)
  return (
    <div className="bg-noodle min-h-screen pb-16">
      <AdminHeader />
      <main className="mx-auto max-w-content px-4 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-primary">Admin kitchen 👨‍🍳</p>
            <h1 className="font-display text-4xl font-extrabold">What’s cooking?</h1>
          </div>
          <PlanDialog
            shops={shops}
            trigger={
              <Button size="lg" className="shadow-lg shadow-primary/30">
                <CalendarPlus /> New plan
              </Button>
            }
          />
        </div>

        <div className="mb-6 grid grid-cols-3 gap-2 sm:gap-4">
          <Stat label="Plans" value={plans.length} emoji="📅" />
          <Stat label="Dishes" value={dishCount} emoji="🍜" />
          <Stat label="People" value={activePeople} emoji="🙋" />
        </div>

        <Tabs defaultValue="plans">
          <TabsList className="mb-4 h-12 w-full rounded-2xl bg-secondary p-1 sm:w-auto">
            <TabsTrigger value="plans" className="rounded-xl px-4 font-bold">
              Plans
            </TabsTrigger>
            <TabsTrigger value="shops" className="rounded-xl px-4 font-bold">
              Shops & menu
            </TabsTrigger>
            <TabsTrigger value="people" className="rounded-xl px-4 font-bold">
              People
            </TabsTrigger>
          </TabsList>

          <TabsContent value="plans">
            {(shops.length === 0 || activePeople === 0) && (
              <div className="mb-4 rounded-2xl bg-accent/40 p-4 text-sm">
                <p className="font-bold">Getting started 👋</p>
                <ol className="mt-1 list-inside list-decimal space-y-0.5 text-foreground/80">
                  <li className={shops.length ? 'line-through opacity-60' : ''}>Add a shop and its dishes</li>
                  <li className={activePeople ? 'line-through opacity-60' : ''}>Register your teammates</li>
                  <li>Create a plan and share its link</li>
                </ol>
              </div>
            )}
            {plans.length === 0 ? (
              <div className="rounded-3xl border-2 border-dashed border-border p-8 text-center">
                <p className="mb-1 text-4xl">📅</p>
                <p className="font-bold">No plans yet</p>
                <p className="text-sm text-muted-foreground">Create one — lunch won’t organise itself.</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {plans.map((p) => (
                  <li key={p.id} className="rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border sm:p-5">
                    <Link
                      to="/admin/plans/$planId"
                      params={{ planId: String(p.id) }}
                      className="group mb-3 flex items-start gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="mb-0.5 flex flex-wrap items-center gap-2">
                          <h2 className="truncate font-display text-xl font-extrabold group-hover:text-primary">
                            {p.name}
                          </h2>
                          <StatusBadge status={p.status} />
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {formatPlanDate(p.planDate)} · {p.orderCount} orders · {formatKs(p.total)}
                        </p>
                      </div>
                      <ChevronRight className="mt-1 size-5 text-muted-foreground group-hover:text-primary" />
                    </Link>
                    <div className="mb-3">
                      <Countdown arrivalAt={p.arrivalAt} status={p.status} compact />
                    </div>
                    <PlanActions plan={p} />
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
          <TabsContent value="shops">
            <ShopsPanel shops={shops} />
          </TabsContent>
          <TabsContent value="people">
            <PeoplePanel people={people} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}

function Stat({ label, value, emoji }: { label: string; value: number; emoji: string }) {
  return (
    <div className="rounded-2xl bg-card p-3 shadow-sm ring-1 ring-border sm:p-4">
      <p className="text-xl">{emoji}</p>
      <p className="font-display text-2xl font-extrabold sm:text-3xl">{value}</p>
      <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">{label}</p>
    </div>
  )
}
