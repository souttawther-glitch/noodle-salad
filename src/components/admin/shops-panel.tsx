import { useEffect, useMemo, useState } from 'react'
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
import { deleteAddon, deleteMenuItem, deleteShop, saveAddon, saveMenuItem, saveShop } from '@/lib/api.functions'
import type { MenuAddon, MenuItem, Shop } from '@/lib/api.functions'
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
          description="Its menu and add-on list go too. Orders already placed keep their dish names and prices."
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
                shop={shop}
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
        shop={shop}
        trigger={
          <Button variant="secondary" className="w-full">
            <Plus /> Add dish
          </Button>
        }
      />
      <AddonSection shop={shop} />
    </section>
  )
}

function AddonSection({ shop }: { shop: Shop }) {
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const { run, pending } = useAction()

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    const p = Number(price || 0)
    try {
      await run(
        () => saveAddon({ data: { shopId: shop.id, name, price: Math.max(0, Math.round(p)) } }),
        `${name.trim()} added to add-ons`,
      )
      setName('')
      setPrice('')
    } catch {
      /* toasted */
    }
  }

  return (
    <div className="mt-5 border-t border-border pt-4">
      <h4 className="font-display text-lg font-extrabold">Add-ons</h4>
      <p className="mb-3 text-sm text-muted-foreground">
        Create them once for this shop, then assign them when you add or edit a dish.
      </p>
      {shop.addons.length === 0 ? (
        <p className="mb-3 rounded-2xl bg-muted p-3 text-sm text-muted-foreground">No add-ons yet.</p>
      ) : (
        <ul className="mb-3 divide-y divide-border rounded-2xl ring-1 ring-border">
          {shop.addons.map((addon) => {
            const usedOn = shop.menu.filter((item) => item.addons.some((a) => a.id === addon.id)).length
            return (
              <li key={addon.id} className="flex items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{addon.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {usedOn === 0 ? 'Not assigned to a dish yet' : `On ${usedOn} dish${usedOn === 1 ? '' : 'es'}`}
                  </p>
                </div>
                <span className="text-sm font-bold whitespace-nowrap text-primary">+{formatKs(addon.price)}</span>
                <AddonDialog
                  shopId={shop.id}
                  addon={addon}
                  trigger={
                    <Button variant="ghost" size="icon-sm" aria-label={`Edit ${addon.name}`}>
                      <Pencil />
                    </Button>
                  }
                />
                <ConfirmDialog
                  trigger={
                    <Button variant="ghost" size="icon-sm" aria-label={`Delete ${addon.name}`} className="text-destructive">
                      <Trash2 />
                    </Button>
                  }
                  title={`Remove ${addon.name}?`}
                  description="It comes off every dish that offers it. Orders already placed keep the add-on they chose."
                  onConfirm={() => run(() => deleteAddon({ data: { id: addon.id } }), 'Add-on removed')}
                />
              </li>
            )
          })}
        </ul>
      )}
      <form onSubmit={add} className="grid grid-cols-[1fr_6.5rem_auto] gap-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Fried egg"
          aria-label={`New add-on for ${shop.name}`}
        />
        <Input
          value={price}
          onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ''))}
          inputMode="numeric"
          placeholder="+500"
          aria-label="New add-on price"
        />
        <Button type="submit" disabled={pending || !name.trim()} aria-label="Add add-on">
          <Plus />
        </Button>
      </form>
    </div>
  )
}

function AddonDialog({
  shopId,
  addon,
  trigger,
}: {
  shopId: number
  addon: MenuAddon
  trigger: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(addon.name)
  const [price, setPrice] = useState(String(addon.price))
  const { run, pending } = useAction()
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (o) {
          setName(addon.name)
          setPrice(String(addon.price))
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="rounded-3xl">
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!name.trim()) return
            try {
              await run(
                () =>
                  saveAddon({
                    data: { id: addon.id, shopId, name, price: Math.max(0, Math.round(Number(price || 0))) },
                  }),
                'Add-on updated',
              )
              setOpen(false)
            } catch {
              /* toasted */
            }
          }}
        >
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-extrabold">Edit add-on</DialogTitle>
            <DialogDescription>Price changes apply the next time someone orders.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-[1fr_8rem] gap-3">
            <Input value={name} onChange={(e) => setName(e.target.value)} aria-label="Add-on name" />
            <Input
              value={price}
              onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ''))}
              inputMode="numeric"
              aria-label="Add-on price"
            />
          </div>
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

function MenuItemDialog({
  shop,
  item,
  trigger,
}: {
  shop: Shop
  item?: MenuItem
  trigger: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [addonIds, setAddonIds] = useState<number[]>([])
  const [error, setError] = useState('')
  const [keepAdding, setKeepAdding] = useState(false)
  const { run, pending } = useAction()

  function reset() {
    setError('')
    setName(item?.name ?? '')
    setPrice(item ? String(item.price) : '')
    setAddonIds(item?.addons.map((a) => a.id) ?? [])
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
    try {
      await run(
        () =>
          saveMenuItem({
            data: { id: item?.id, shopId: shop.id, name, price: Math.round(p), addonIds },
          }),
        item ? 'Dish updated' : `${name.trim()} added to the menu 🍽️`,
      )
      if (!item && keepAdding) {
        setName('')
        setPrice('')
        setAddonIds([])
        document.getElementById(`dish-name-${shop.id}`)?.focus()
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
              <Label htmlFor={`dish-name-${shop.id}`}>Dish name</Label>
              <Input
                id={`dish-name-${shop.id}`}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ခေါက်ဆွဲသုပ်"
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`dish-price-${shop.id}`}>Price (Ks)</Label>
              <Input
                id={`dish-price-${shop.id}`}
                value={price}
                onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ''))}
                inputMode="numeric"
                placeholder="3500"
              />
            </div>
          </div>

          <AddonPicker
            inputId={`addon-search-${shop.id}-${item?.id ?? 'new'}`}
            catalog={shop.addons}
            selectedIds={addonIds}
            onChange={setAddonIds}
          />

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

function AddonPicker({
  inputId,
  catalog,
  selectedIds,
  onChange,
}: {
  inputId: string
  catalog: MenuAddon[]
  selectedIds: number[]
  onChange: (ids: number[]) => void
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const selected = catalog.filter((addon) => selectedIds.includes(addon.id))
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    return catalog.filter(
      (addon) => !selectedIds.includes(addon.id) && (!q || addon.name.toLowerCase().includes(q)),
    )
  }, [catalog, query, selectedIds])

  function assign(id: number) {
    onChange([...selectedIds, id])
    setQuery('')
    setOpen(true)
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={inputId}>Assign add-ons</Label>
      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {selected.map((addon) => (
            <li key={addon.id}>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-sm font-semibold"
                onClick={() => onChange(selectedIds.filter((id) => id !== addon.id))}
              >
                {addon.name}
                <span className="text-muted-foreground">+{addon.price}</span>
                <X className="size-3.5" />
                <span className="sr-only">Remove {addon.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="relative">
        <Input
          id={inputId}
          value={query}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${inputId}-list`}
          autoComplete="off"
          placeholder={catalog.length === 0 ? 'Create add-ons in the shop list first' : 'Search add-ons'}
          disabled={catalog.length === 0}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && matches[0]) {
              e.preventDefault()
              assign(matches[0].id)
            }
            if (e.key === 'Escape') setOpen(false)
          }}
        />
        {open && catalog.length > 0 && (
          <ul
            id={`${inputId}-list`}
            role="listbox"
            className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-2xl bg-popover p-1 shadow-lg ring-1 ring-border"
          >
            {matches.length === 0 ? (
              <li className="px-3 py-2 text-sm text-muted-foreground">No matching add-ons.</li>
            ) : (
              matches.map((addon) => (
                <li key={addon.id} role="option" aria-selected={false}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold hover:bg-secondary"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => assign(addon.id)}
                  >
                    <span>{addon.name}</span>
                    <span className="text-muted-foreground">+{formatKs(addon.price)}</span>
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>
    </div>
  )
}
