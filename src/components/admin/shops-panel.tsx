import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Pencil, Plus, Store, Trash2, X } from 'lucide-react'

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
import { deleteMenuItem, deleteShop, saveMenuItem, saveShop } from '@/lib/api.functions'
import type { MenuItem, Shop } from '@/lib/api.functions'
import { dishEmoji, formatKs } from '@/lib/format'
import { ConfirmDialog } from './confirm-dialog'
import { useAction } from './use-action'

export function ShopsPanel({ shops }: { shops: Shop[] }) {
  const [newShop, setNewShop] = useState('')
  const { run, pending } = useAction()

  async function addShop(e: React.FormEvent) {
    e.preventDefault()
    if (!newShop.trim()) return
    try {
      await run(() => saveShop({ data: { name: newShop } }), `Shop “${newShop.trim()}” added 🏪`)
      setNewShop('')
    } catch {
      /* toasted */
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={addShop} className="flex gap-2 rounded-3xl bg-card p-3 shadow-sm ring-1 ring-border">
        <Input
          value={newShop}
          onChange={(e) => setNewShop(e.target.value)}
          placeholder="New shop name, e.g. Shwe Noodle House"
          aria-label="New shop name"
          enterKeyHint="done"
        />
        <Button type="submit" size="lg" disabled={pending || !newShop.trim()}>
          <Plus /> <span className="hidden sm:inline">Add shop</span>
        </Button>
      </form>

      {shops.length === 0 && (
        <div className="rounded-3xl border-2 border-dashed border-border p-8 text-center">
          <Store className="mx-auto mb-2 size-8 text-muted-foreground" />
          <p className="font-bold">No shops yet</p>
          <p className="text-sm text-muted-foreground">Add your favourite lunch spot above to start a menu.</p>
        </div>
      )}

      {shops.map((shop) => (
        <ShopCard key={shop.id} shop={shop} />
      ))}
    </div>
  )
}

function ShopCard({ shop }: { shop: Shop }) {
  const { run } = useAction()
  return (
    <section className="rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border sm:p-5">
      <header className="mb-3 flex items-center gap-2">
        <span className="text-2xl" aria-hidden>
          🏪
        </span>
        <h3 className="min-w-0 flex-1 truncate font-display text-xl font-extrabold">{shop.name}</h3>
        <RenameShop shop={shop} />
        <ConfirmDialog
          trigger={
            <Button variant="ghost" size="icon-sm" aria-label={`Delete ${shop.name}`} className="text-destructive">
              <Trash2 />
            </Button>
          }
          title={`Delete ${shop.name}?`}
          description="Its menu and add-ons go too. Orders already placed keep their dish names and prices."
          onConfirm={() => run(() => deleteShop({ data: { id: shop.id } }), 'Shop deleted')}
        />
      </header>

      {shop.menu.length === 0 ? (
        <p className="mb-3 rounded-2xl bg-muted p-3 text-sm text-muted-foreground">No dishes yet.</p>
      ) : (
        <ul className="mb-3 divide-y divide-border rounded-2xl ring-1 ring-border">
          {shop.menu.map((item) => (
            <li key={item.id} className="flex items-center gap-3 p-3">
              <span className="text-xl" aria-hidden>
                {dishEmoji(item.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{item.name}</p>
                {item.addons.length > 0 && (
                  <p className="truncate text-xs text-muted-foreground">
                    Add-ons: {item.addons.map((a) => `${a.name} (+${a.price})`).join(', ')}
                  </p>
                )}
              </div>
              <span className="text-sm font-bold whitespace-nowrap text-primary">{formatKs(item.price)}</span>
              <MenuItemDialog
                shopId={shop.id}
                item={item}
                trigger={
                  <Button variant="ghost" size="icon-sm" aria-label={`Edit ${item.name}`}>
                    <Pencil />
                  </Button>
                }
              />
              <ConfirmDialog
                trigger={
                  <Button variant="ghost" size="icon-sm" aria-label={`Delete ${item.name}`} className="text-destructive">
                    <Trash2 />
                  </Button>
                }
                title={`Remove ${item.name}?`}
                description="It disappears from the menu. Existing orders aren’t affected."
                onConfirm={() => run(() => deleteMenuItem({ data: { id: item.id } }), 'Dish removed')}
              />
            </li>
          ))}
        </ul>
      )}
      <MenuItemDialog
        shopId={shop.id}
        trigger={
          <Button variant="secondary" className="w-full">
            <Plus /> Add dish
          </Button>
        }
      />
    </section>
  )
}

function RenameShop({ shop }: { shop: Shop }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(shop.name)
  const { run, pending } = useAction()
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (o) setName(shop.name)
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Rename ${shop.name}`}>
          <Pencil />
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl">
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault()
            try {
              await run(() => saveShop({ data: { id: shop.id, name } }), 'Shop renamed')
              setOpen(false)
            } catch {
              /* toasted */
            }
          }}
        >
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-extrabold">Rename shop</DialogTitle>
            <DialogDescription>New name for {shop.name}.</DialogDescription>
          </DialogHeader>
          <Input value={name} onChange={(e) => setName(e.target.value)} aria-label="Shop name" />
          <DialogFooter>
            <Button type="submit" disabled={pending || !name.trim()}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

type AddonDraft = { key: number; name: string; price: string }

function MenuItemDialog({
  shopId,
  item,
  trigger,
}: {
  shopId: number
  item?: MenuItem
  trigger: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [addons, setAddons] = useState<AddonDraft[]>([])
  const [error, setError] = useState('')
  const [keepAdding, setKeepAdding] = useState(false)
  const { run, pending } = useAction()

  function reset() {
    setError('')
    setName(item?.name ?? '')
    setPrice(item ? String(item.price) : '')
    setAddons(
      item?.addons.map((a, i) => ({ key: i, name: a.name, price: String(a.price) })) ?? [],
    )
  }
  useEffect(() => {
    if (open) reset()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setError('Dish name is required.')
    const p = Number(price || 0)
    if (!Number.isFinite(p) || p < 0) return setError('Price must be a number.')
    const cleanAddons = addons
      .filter((a) => a.name.trim())
      .map((a) => ({ name: a.name.trim(), price: Math.max(0, Math.round(Number(a.price || 0))) }))
    try {
      await run(
        () =>
          saveMenuItem({
            data: { id: item?.id, shopId, name, price: Math.round(p), addons: cleanAddons },
          }),
        item ? 'Dish updated' : `${name.trim()} added to the menu 🍽️`,
      )
      if (!item && keepAdding) {
        setName('')
        setPrice('')
        setAddons([])
        document.getElementById(`dish-name-${shopId}`)?.focus()
      } else setOpen(false)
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
              {item ? 'Edit dish' : 'Add a dish'}
            </DialogTitle>
            <DialogDescription>Add-ons are optional — people can pick several.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-[1fr_8rem] gap-3">
            <div className="space-y-1.5">
              <Label htmlFor={`dish-name-${shopId}`}>Dish name</Label>
              <Input
                id={`dish-name-${shopId}`}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ခေါက်ဆွဲသုပ်"
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`dish-price-${shopId}`}>Price (Ks)</Label>
              <Input
                id={`dish-price-${shopId}`}
                value={price}
                onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ''))}
                inputMode="numeric"
                placeholder="3500"
              />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">Add-ons</p>
            {addons.map((a, idx) => (
              <div key={a.key} className="grid grid-cols-[1fr_6.5rem_auto] gap-2">
                <Input
                  value={a.name}
                  onChange={(e) =>
                    setAddons((list) => list.map((x) => (x.key === a.key ? { ...x, name: e.target.value } : x)))
                  }
                  placeholder={idx === 0 ? 'Fried egg' : 'Add-on name'}
                  aria-label={`Add-on ${idx + 1} name`}
                />
                <Input
                  value={a.price}
                  onChange={(e) =>
                    setAddons((list) =>
                      list.map((x) => (x.key === a.key ? { ...x, price: e.target.value.replace(/[^\d]/g, '') } : x)),
                    )
                  }
                  inputMode="numeric"
                  placeholder="+500"
                  aria-label={`Add-on ${idx + 1} price`}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  aria-label={`Remove add-on ${idx + 1}`}
                  onClick={() => setAddons((list) => list.filter((x) => x.key !== a.key))}
                >
                  <X />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              className="w-full border-dashed"
              onClick={() => setAddons((list) => [...list, { key: Date.now(), name: '', price: '' }])}
            >
              <Plus /> Add an add-on
            </Button>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
              {error}
            </p>
          )}
          <DialogFooter className="flex-col gap-3 sm:flex-row sm:items-center">
            {!item && (
              <label className="flex items-center gap-2 text-sm font-semibold sm:mr-auto">
                <input
                  type="checkbox"
                  checked={keepAdding}
                  onChange={(e) => setKeepAdding(e.target.checked)}
                  className="size-4 accent-[var(--primary)]"
                />
                Keep adding dishes
              </label>
            )}
            <Button type="submit" size="lg" disabled={pending}>
              {pending ? 'Saving…' : item ? 'Save dish' : 'Add dish'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
