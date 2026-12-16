import { createFileRoute, notFound, useRouter } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { Minus, Pencil, Plus, Search, ShoppingBag, Trash2, UtensilsCrossed } from 'lucide-react'
import { toast } from 'sonner'

import { BrandMark, StatusBadge } from '@/components/app/brand'
import { Countdown } from '@/components/app/countdown'
import { OrderCard } from '@/components/app/order-card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/admin/confirm-dialog'
import { deleteShareOrder, getSharePlan, placeOrder } from '@/lib/api.functions'
import type { MenuAddon, MenuItem, PlacedOrder } from '@/lib/api.functions'
import { dishEmoji, formatKs, formatPlanDate } from '@/lib/format'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/p/$token')({
  loader: async ({ params }) => {
    const data = await getSharePlan({ data: { token: params.token } })
    if (!data) throw notFound()
    return data
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.plan.name} · ခေါက်ဆွဲသုပ်` },
          { property: 'og:title', content: `🍜 ${loaderData.plan.name} — order now!` },
        ]
      : [],
  }),
  pendingComponent: () => (
    <div className="bg-noodle grid min-h-screen place-items-center">
      <p className="animate-wiggle text-6xl" role="status" aria-label="Loading">
        🍜
      </p>
    </div>
  ),
  component: SharePage,
})

type CartLine = {
  key: string
  item: MenuItem
  shopName: string
  addons: MenuAddon[]
  quantity: number
}

const unitPrice = (l: { item: MenuItem; addons: MenuAddon[] }) =>
  l.item.price + l.addons.reduce((s, a) => s + a.price, 0)

function SharePage() {
  const { plan, shops, orders, available } = Route.useLoaderData()
  const { token } = Route.useParams()
  const router = useRouter()

  const [personId, setPersonId] = useState('')
  const [cart, setCart] = useState<CartLine[]>([])
  const [note, setNote] = useState('')
  const [picking, setPicking] = useState<{ item: MenuItem; shopName: string } | null>(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [shopFilter, setShopFilter] = useState<number | 'all'>('all')
  const [query, setQuery] = useState('')
  const [justOrdered, setJustOrdered] = useState<{ name: string; updated: boolean } | null>(null)
  const [editing, setEditing] = useState<{ personId: number; name: string } | null>(null)

  const isOpen = plan.status === 'open'

  // Keep everyone's list fresh.
  useEffect(() => {
    const t = setInterval(() => router.invalidate(), 15000)
    return () => clearInterval(t)
  }, [router])

  // If someone else grabbed this name in the meantime, unselect it.
  useEffect(() => {
    if (!personId) return
    if (editing && String(editing.personId) === personId) return
    if (!available.some((p) => String(p.id) === personId)) {
      setPersonId('')
      setEditing(null)
    }
  }, [available, personId, editing])

  const cartCount = cart.reduce((s, l) => s + l.quantity, 0)
  const cartTotal = cart.reduce((s, l) => s + unitPrice(l) * l.quantity, 0)
  const grandTotal = orders.reduce((s, o) => s + o.total, 0)
  const selectedName =
    (editing && String(editing.personId) === personId ? editing.name : undefined) ??
    available.find((p) => String(p.id) === personId)?.name
  const nameOptions =
    editing && String(editing.personId) === personId
      ? [{ id: editing.personId, name: editing.name }]
      : available

  const visibleShops = useMemo(() => {
    const q = query.trim().toLowerCase()
    return shops
      .filter((s) => shopFilter === 'all' || s.id === shopFilter)
      .map((s) => ({
        ...s,
        menu: q ? s.menu.filter((m) => m.name.toLowerCase().includes(q)) : s.menu,
      }))
      .filter((s) => s.menu.length > 0)
  }, [shops, shopFilter, query])
  const totalMenu = shops.reduce((s, x) => s + x.menu.length, 0)

  function cancelEdit() {
    setEditing(null)
    setPersonId('')
    setCart([])
    setNote('')
    setCartOpen(false)
  }

  function startEdit(order: PlacedOrder) {
    const lines: CartLine[] = []
    const missing: string[] = []
    for (const line of order.items) {
      let found: { item: MenuItem; shopName: string } | undefined
      for (const shop of shops) {
        const menuItem = shop.menu.find((m) => m.id === line.menuItemId)
        if (menuItem) {
          found = { item: menuItem, shopName: shop.name }
          break
        }
      }
      if (!found) {
        missing.push(line.name)
        continue
      }
      const menuItem = found.item
      const addons = line.addons.flatMap((addon) => {
        const current = menuItem.addons.find((candidate) => candidate.id === addon.id)
        return current ? [current] : []
      })
      if (addons.length !== line.addons.length) missing.push(`${line.name} add-ons`)
      const ids = addons.map((addon) => addon.id).sort((a, b) => a - b)
      const key = `${found.item.id}:${ids.join(',')}`
      const existing = lines.find((entry) => entry.key === key)
      if (existing) existing.quantity += line.quantity
      else lines.push({ key, item: found.item, shopName: found.shopName, addons, quantity: line.quantity })
    }
    setEditing({ personId: order.personId, name: order.personName })
    setPersonId(String(order.personId))
    setNote(order.note)
    setCart(lines)
    setJustOrdered(null)
    setCartOpen(lines.length > 0)
    if (missing.length) {
      toast.message('Some dishes changed since this order', {
        description: `${missing.join(', ')} couldn’t be loaded. Add them again if you still want them.`,
      })
    }
    document.getElementById('order-heading')?.scrollIntoView({ behavior: 'smooth' })
  }

  async function removeOrder(order: PlacedOrder) {
    try {
      await deleteShareOrder({ data: { token, orderId: order.id } })
      if (editing?.personId === order.personId) cancelEdit()
      toast.success(`${order.personName}’s order was removed`)
      await router.invalidate()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete the order.')
      throw err
    }
  }

  function addToCart(item: MenuItem, shopName: string, chosen: MenuAddon[], quantity: number) {
    const ids = chosen.map((a) => a.id).sort((a, b) => a - b)
    const key = `${item.id}:${ids.join(',')}`
    setCart((c) => {
      const existing = c.find((l) => l.key === key)
      if (existing)
        return c.map((l) => (l.key === key ? { ...l, quantity: l.quantity + quantity } : l))
      return [...c, { key, item, shopName, addons: chosen, quantity }]
    })
    toast.success(`${quantity}× ${item.name} added to your plate 🍽️`, { duration: 1500 })
  }

  function changeQty(key: string, delta: number) {
    setCart((c) =>
      c
        .map((l) => (l.key === key ? { ...l, quantity: l.quantity + delta } : l))
        .filter((l) => l.quantity > 0),
    )
  }

  async function submit() {
    if (!personId) {
      toast.error('Pick your name first — who’s eating? 🤔')
      return
    }
    if (cart.length === 0) {
      toast.error('Your plate is empty!')
      return
    }
    setSubmitting(true)
    try {
      const res = await placeOrder({
        data: {
          token,
          personId: Number(personId),
          note,
          items: cart.map((l) => ({
            menuItemId: l.item.id,
            quantity: l.quantity,
            addonIds: l.addons.map((a) => a.id),
          })),
        },
      })
      setJustOrdered({ name: res.name, updated: res.updated })
      setCart([])
      setNote('')
      setPersonId('')
      setEditing(null)
      setCartOpen(false)
      toast.success(
        res.updated
          ? `Order updated for ${res.name}! ${formatKs(res.total)}`
          : `Order placed for ${res.name}! ${formatKs(res.total)} 🎉`,
      )
      await router.invalidate()
      document.getElementById('everyone')?.scrollIntoView({ behavior: 'smooth' })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not place the order.')
      await router.invalidate()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="bg-noodle min-h-screen pb-32">
      <header className="mx-auto flex max-w-content items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <BrandMark />
        <StatusBadge status={plan.status} />
      </header>

      <main className="mx-auto max-w-content px-4 sm:px-6">
        <section className="mb-6 grid gap-4 md:grid-cols-[1fr_1.1fr] md:items-center">
          <div>
            <p className="text-sm font-bold text-primary">{formatPlanDate(plan.planDate)}</p>
            <h1 className="font-display text-4xl leading-tight font-extrabold sm:text-5xl">
              {plan.name}
            </h1>
            <p className="mt-2 text-muted-foreground">
              {orders.length} ordered · {available.length} still deciding
            </p>
          </div>
          <Countdown arrivalAt={plan.arrivalAt} status={plan.status} />
        </section>

        {justOrdered && (
          <div className="animate-pop mb-6 flex items-center gap-3 rounded-3xl bg-success/15 p-4 ring-1 ring-success/30">
            <span className="text-3xl">🎉</span>
            <div className="flex-1">
              <p className="font-bold">
                {justOrdered.updated ? `${justOrdered.name}’s order is updated` : `${justOrdered.name}, you’re in!`}
              </p>
              <p className="text-sm text-muted-foreground">
                {justOrdered.updated
                  ? 'The group list already shows the new plate.'
                  : 'Changed your mind? Edit or delete it in the list below.'}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setJustOrdered(null)}>
              Close
            </Button>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          {/* ---------------- Ordering ---------------- */}
          <section aria-labelledby="order-heading">
            {!isOpen ? (
              <div className="rounded-3xl bg-card p-6 text-center shadow-sm ring-1 ring-border">
                <p className="mb-2 text-5xl">{plan.status === 'confirmed' ? '📞' : '🙈'}</p>
                <h2 id="order-heading" className="font-display text-2xl font-extrabold">
                  {plan.status === 'confirmed' ? 'Orders are locked in' : 'This plan was cancelled'}
                </h2>
                <p className="text-muted-foreground">
                  {plan.status === 'confirmed'
                    ? 'The admin already called the shop. Missed it? Bribe them with snacks.'
                    : 'No food run this time. Keep your chopsticks ready for the next one.'}
                </p>
              </div>
            ) : (
              <>
                <h2 id="order-heading" className="sr-only">
                  Place your order
                </h2>
                {/* Step 1: who */}
                <div className="mb-6 rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border sm:p-5">
                  <label htmlFor="person" className="mb-2 flex items-center gap-2 font-display text-lg font-extrabold">
                    <Step n={1} /> Who’s hungry?
                  </label>
                  {editing && (
                    <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl bg-accent/30 px-3 py-2">
                      <p className="text-sm font-bold">Editing {editing.name}’s order</p>
                      <Button type="button" variant="ghost" size="sm" onClick={cancelEdit}>
                        Cancel
                      </Button>
                    </div>
                  )}
                  {nameOptions.length === 0 ? (
                    <p className="rounded-2xl bg-muted p-3 text-sm text-muted-foreground">
                      Everyone on the list has ordered already. Edit a plate below if someone changed their mind.
                    </p>
                  ) : (
                    <NameSelect
                      id="person"
                      value={personId}
                      onChange={setPersonId}
                      options={nameOptions}
                      disabled={!!editing}
                    />
                  )}
                  {!editing && available.length > 0 && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Already ordered? Use Edit on your plate in the list.
                    </p>
                  )}
                </div>

                {/* Step 2: menu */}
                <div className="mb-3 flex items-center gap-2 font-display text-lg font-extrabold">
                  <Step n={2} /> Pick your dishes
                </div>
                {totalMenu > 6 && (
                  <div className="relative mb-3">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search the menu…"
                      className="pl-10"
                      aria-label="Search the menu"
                    />
                  </div>
                )}
                {shops.length > 1 && (
                  <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
                    <Chip active={shopFilter === 'all'} onClick={() => setShopFilter('all')}>
                      All shops
                    </Chip>
                    {shops.map((s) => (
                      <Chip key={s.id} active={shopFilter === s.id} onClick={() => setShopFilter(s.id)}>
                        {s.name}
                      </Chip>
                    ))}
                  </div>
                )}

                {totalMenu === 0 ? (
                  <div className="rounded-3xl bg-card p-6 text-center ring-1 ring-border">
                    <UtensilsCrossed className="mx-auto mb-2 size-8 text-muted-foreground" />
                    <p className="font-bold">The menu is empty</p>
                    <p className="text-sm text-muted-foreground">Ask the admin to add some dishes.</p>
                  </div>
                ) : visibleShops.length === 0 ? (
                  <p className="rounded-2xl bg-muted p-4 text-center text-sm text-muted-foreground">
                    Nothing matches “{query}”. Try another craving.
                  </p>
                ) : (
                  <div className="space-y-6">
                    {visibleShops.map((shop) => (
                      <div key={shop.id}>
                        {shops.length > 1 && (
                          <h3 className="mb-2 text-sm font-extrabold tracking-wider text-muted-foreground uppercase">
                            🏪 {shop.name}
                          </h3>
                        )}
                        <ul className="grid gap-2 sm:grid-cols-2">
                          {shop.menu.map((item) => {
                            const inCart = cart
                              .filter((l) => l.item.id === item.id)
                              .reduce((s, l) => s + l.quantity, 0)
                            return (
                              <li key={item.id}>
                                <button
                                  type="button"
                                  onClick={() => setPicking({ item, shopName: shop.name })}
                                  className={cn(
                                    'group flex w-full items-center gap-3 rounded-2xl bg-card p-3 text-left shadow-sm ring-1 ring-border transition-colors hover:ring-primary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none',
                                    inCart > 0 && 'ring-2 ring-primary',
                                  )}
                                >
                                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-2xl">
                                    {dishEmoji(item.name)}
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate font-bold">{item.name}</span>
                                    <span className="block text-sm font-semibold text-primary">
                                      {formatKs(item.price)}
                                    </span>
                                    {item.addons.length > 0 && (
                                      <span className="block truncate text-xs text-muted-foreground">
                                        + {item.addons.length} add-on{item.addons.length > 1 ? 's' : ''}
                                      </span>
                                    )}
                                  </span>
                                  <span
                                    className={cn(
                                      'grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow',
                                      inCart > 0 && 'bg-success text-sm font-extrabold text-white',
                                    )}
                                    aria-hidden
                                  >
                                    {inCart > 0 ? inCart : <Plus className="size-4" />}
                                  </span>
                                </button>
                              </li>
                            )
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>

          {/* ---------------- Everyone's orders ---------------- */}
          <section id="everyone" aria-labelledby="everyone-heading" className="scroll-mt-4">
            <div className="mb-3 flex items-end justify-between gap-2">
              <h2 id="everyone-heading" className="font-display text-2xl font-extrabold">
                Everyone’s orders
              </h2>
              <span className="text-sm font-bold text-muted-foreground">
                {orders.length} {orders.length === 1 ? 'person' : 'people'}
              </span>
            </div>
            {orders.length === 0 ? (
              <div className="rounded-3xl border-2 border-dashed border-border p-6 text-center">
                <p className="mb-1 text-4xl">🥇</p>
                <p className="font-bold">No orders yet</p>
                <p className="text-sm text-muted-foreground">Be the first — fortune favours the hungry.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((o) => (
                  <OrderCard
                    key={o.id}
                    order={o}
                    action={
                      isOpen ? (
                        <div className="flex shrink-0">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Edit ${o.personName}'s order`}
                            onClick={() => startEdit(o)}
                          >
                            <Pencil />
                          </Button>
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
                            description="Their name goes back on the list and they can order again."
                            onConfirm={() => removeOrder(o)}
                          />
                        </div>
                      ) : undefined
                    }
                  />
                ))}
                <div className="flex items-center justify-between rounded-2xl bg-foreground px-4 py-3 text-background">
                  <span className="font-bold">Group total</span>
                  <span className="font-display text-xl font-extrabold">{formatKs(grandTotal)}</span>
                </div>
              </div>
            )}
            {isOpen && available.length > 0 && (
              <div className="mt-4 rounded-2xl bg-card/70 p-3 ring-1 ring-border">
                <p className="mb-2 text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
                  Still deciding 🤔
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {available.map((p) => (
                    <span key={p.id} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-bold">
                      {p.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Sticky cart bar */}
      {isOpen && cartCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="animate-pop mx-auto flex w-full max-w-xl items-center gap-3 rounded-2xl bg-primary px-4 py-3.5 text-primary-foreground shadow-2xl shadow-primary/40 focus-visible:ring-4 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <span className="relative">
              <ShoppingBag className="size-6" />
              <span className="absolute -top-2 -right-2 grid size-5 place-items-center rounded-full bg-accent text-[11px] font-extrabold text-accent-foreground">
                {cartCount}
              </span>
            </span>
            <span className="flex-1 text-left font-bold">
              {selectedName ? `${selectedName}’s plate` : 'Your plate'}
            </span>
            <span className="font-display text-lg font-extrabold">{formatKs(cartTotal)}</span>
            <span className="rounded-xl bg-primary-foreground/20 px-3 py-1 text-sm font-bold">Review →</span>
          </button>
        </div>
      )}

      {/* Dish picker */}
      <DishSheet
        picking={picking}
        onClose={() => setPicking(null)}
        onAdd={(chosen, qty) => {
          if (picking) addToCart(picking.item, picking.shopName, chosen, qty)
          setPicking(null)
        }}
      />

      {/* Cart review */}
      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent side="bottom" className="mx-auto max-h-[92dvh] max-w-xl rounded-t-3xl">
          <SheetHeader className="pb-0">
            <SheetTitle className="font-display text-2xl font-extrabold">
              {editing ? `${editing.name}’s plate` : 'Your plate'} 🍽️
            </SheetTitle>
            <SheetDescription>
              {editing ? 'Change the dishes, then update the group order.' : 'Check everything, then send it to the group order.'}
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 space-y-4 overflow-y-auto px-4">
            <div>
              <label htmlFor="cart-person" className="mb-1.5 block text-sm font-bold">
                Ordering as
              </label>
              <NameSelect
                id="cart-person"
                value={personId}
                onChange={setPersonId}
                options={nameOptions}
                disabled={!!editing}
              />
            </div>
            <ul className="divide-y divide-border rounded-2xl bg-card ring-1 ring-border">
              {cart.map((l) => (
                <li key={l.key} className="flex items-start gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{l.item.name}</p>
                    {l.addons.length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        + {l.addons.map((a) => a.name).join(', ')}
                      </p>
                    )}
                    <p className="text-sm font-semibold text-primary">
                      {formatKs(unitPrice(l) * l.quantity)}
                    </p>
                  </div>
                  <Stepper
                    value={l.quantity}
                    onDec={() => changeQty(l.key, -1)}
                    onInc={() => changeQty(l.key, 1)}
                    decIcon={l.quantity === 1 ? <Trash2 className="size-4" /> : undefined}
                    label={l.item.name}
                  />
                </li>
              ))}
            </ul>
            <div>
              <label htmlFor="note" className="mb-1.5 block text-sm font-bold">
                Note for the shop <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <Textarea
                id="note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Less spicy, no coriander, extra lime…"
                rows={2}
                maxLength={500}
                className="rounded-xl bg-card text-base"
              />
            </div>
          </div>
          <SheetFooter className="border-t pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="mb-1 flex items-center justify-between">
              <span className="font-bold">Total</span>
              <span className="font-display text-2xl font-extrabold">{formatKs(cartTotal)}</span>
            </div>
            <Button size="lg" onClick={submit} disabled={submitting || cart.length === 0}>
              {submitting
                ? 'Sending to the kitchen…'
                : editing
                  ? `Update order for ${editing.name}`
                  : `Place order${selectedName ? ` for ${selectedName}` : ''} 🚀`}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Step({ n }: { n: number }) {
  return (
    <span className="grid size-7 place-items-center rounded-full bg-primary text-sm font-extrabold text-primary-foreground">
      {n}
    </span>
  )
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'shrink-0 rounded-full px-4 py-2 text-sm font-bold whitespace-nowrap ring-1 transition-colors motion-reduce:transition-none',
        active
          ? 'bg-foreground text-background ring-foreground'
          : 'bg-card text-foreground ring-border hover:bg-secondary',
      )}
    >
      {children}
    </button>
  )
}

function NameSelect({
  id,
  value,
  onChange,
  options,
  disabled = false,
}: {
  id: string
  value: string
  onChange: (v: string) => void
  options: { id: number; name: string }[]
  disabled?: boolean
}) {
  return (
    <div className="relative">
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'h-12 w-full appearance-none rounded-xl border border-input bg-card pr-10 pl-4 text-base font-semibold shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
          !value && 'text-muted-foreground',
        )}
      >
        <option value="">Select your name…</option>
        {options.map((p) => (
          <option key={p.id} value={String(p.id)}>
            {p.name}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-muted-foreground">
        ▾
      </span>
    </div>
  )
}

function Stepper({
  value,
  onDec,
  onInc,
  decIcon,
  label,
}: {
  value: number
  onDec: () => void
  onInc: () => void
  decIcon?: React.ReactNode
  label: string
}) {
  return (
    <div className="flex items-center gap-1 rounded-full bg-secondary p-1">
      <button
        type="button"
        onClick={onDec}
        className="grid size-9 place-items-center rounded-full bg-card shadow-sm"
        aria-label={`Fewer ${label}`}
      >
        {decIcon ?? <Minus className="size-4" />}
      </button>
      <span className="w-7 text-center font-display text-lg font-extrabold tabular-nums">{value}</span>
      <button
        type="button"
        onClick={onInc}
        className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm"
        aria-label={`More ${label}`}
      >
        <Plus className="size-4" />
      </button>
    </div>
  )
}

function DishSheet({
  picking,
  onClose,
  onAdd,
}: {
  picking: { item: MenuItem; shopName: string } | null
  onClose: () => void
  onAdd: (addons: MenuAddon[], qty: number) => void
}) {
  const [chosen, setChosen] = useState<number[]>([])
  const [qty, setQty] = useState(1)

  useEffect(() => {
    setChosen([])
    setQty(1)
  }, [picking])

  const item = picking?.item
  const addons = item?.addons ?? []
  const selected = addons.filter((a) => chosen.includes(a.id))
  const unit = (item?.price ?? 0) + selected.reduce((s, a) => s + a.price, 0)

  return (
    <Sheet open={!!picking} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="mx-auto max-h-[92dvh] max-w-xl rounded-t-3xl">
        {item && (
          <>
            <SheetHeader className="pb-0">
              <div className="mb-1 grid size-14 place-items-center rounded-2xl bg-secondary text-3xl">
                {dishEmoji(item.name)}
              </div>
              <SheetTitle className="font-display text-2xl font-extrabold">{item.name}</SheetTitle>
              <SheetDescription>
                {picking?.shopName} · {formatKs(item.price)}
              </SheetDescription>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto px-4">
              {addons.length > 0 ? (
                <fieldset>
                  <legend className="mb-2 text-sm font-bold">
                    Add-ons <span className="font-normal text-muted-foreground">— pick as many as you like</span>
                  </legend>
                  <div className="space-y-2">
                    {addons.map((a) => {
                      const on = chosen.includes(a.id)
                      return (
                        <label
                          key={a.id}
                          className={cn(
                            'flex cursor-pointer items-center gap-3 rounded-2xl bg-card p-3.5 ring-1 ring-border transition-colors motion-reduce:transition-none',
                            on && 'bg-primary/5 ring-2 ring-primary',
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() =>
                              setChosen((c) => (on ? c.filter((x) => x !== a.id) : [...c, a.id]))
                            }
                            className="size-5 accent-[var(--primary)]"
                          />
                          <span className="flex-1 font-semibold">{a.name}</span>
                          <span className="text-sm font-bold text-muted-foreground">
                            {a.price > 0 ? `+${formatKs(a.price)}` : 'Free'}
                          </span>
                        </label>
                      )
                    })}
                  </div>
                </fieldset>
              ) : (
                <p className="rounded-2xl bg-muted p-3 text-sm text-muted-foreground">
                  No add-ons for this one. Pure and simple. ✨
                </p>
              )}
            </div>
            <SheetFooter className="flex-row items-center gap-3 border-t pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Stepper
                value={qty}
                onDec={() => setQty((q) => Math.max(1, q - 1))}
                onInc={() => setQty((q) => Math.min(50, q + 1))}
                label={item.name}
              />
              <Button size="lg" className="flex-1" onClick={() => onAdd(selected, qty)}>
                Add · {formatKs(unit * qty)}
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
