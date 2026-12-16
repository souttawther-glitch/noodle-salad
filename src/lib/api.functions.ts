import { createServerFn } from '@tanstack/react-start'
import { deleteCookie, getCookie, setCookie } from '@tanstack/react-start/server'
import { and, asc, desc, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '../../db/index.js'
import {
  addons,
  adminSessions,
  menuItemAddons,
  menuItems,
  orderItems,
  orders,
  people,
  plans,
  shops,
} from '../../db/schema.js'
import type { OrderAddon } from '../../db/schema.js'

/* ------------------------------------------------------------------ */
/* Shared types returned to the client                                 */
/* ------------------------------------------------------------------ */

export type PlanStatus = 'open' | 'confirmed' | 'cancelled'

export type MenuAddon = { id: number; name: string; price: number }
export type MenuItem = {
  id: number
  shopId: number
  name: string
  price: number
  addons: MenuAddon[]
}
export type Shop = { id: number; name: string; addons: MenuAddon[]; menu: MenuItem[] }
export type Person = { id: number; name: string; active: boolean }
export type PlanSummary = {
  id: number
  name: string
  planDate: string
  arrivalAt: string
  shopIds: number[]
  status: PlanStatus
  shareToken: string
  orderCount: number
  total: number
}
export type OrderLine = {
  id: number
  menuItemId: number | null
  shopName: string
  name: string
  unitPrice: number
  quantity: number
  addons: OrderAddon[]
  lineTotal: number
}
export type PlacedOrder = {
  id: number
  personId: number
  personName: string
  note: string
  total: number
  createdAt: string
  items: OrderLine[]
}

/* ------------------------------------------------------------------ */
/* Admin auth                                                          */
/* ------------------------------------------------------------------ */

const ADMIN_USERNAME = 'admin'
const ADMIN_PASSWORD = '1qaz23$'
const SESSION_COOKIE = 'kst_admin'
const SESSION_MAX_AGE = 60 * 60 * 24 * 30

function randomToken(bytes = 24) {
  const arr = new Uint8Array(bytes)
  crypto.getRandomValues(arr)
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('')
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

async function isAdmin() {
  const token = getCookie(SESSION_COOKIE)
  if (!token) return false
  const rows = await db
    .select({ token: adminSessions.token, createdAt: adminSessions.createdAt })
    .from(adminSessions)
    .where(eq(adminSessions.token, token))
    .limit(1)
  const row = rows[0]
  if (!row) return false
  return Date.now() - row.createdAt.getTime() < SESSION_MAX_AGE * 1000
}

async function requireAdmin() {
  if (!(await isAdmin())) throw new Error('Please log in as admin first.')
}

export const getAdminStatus = createServerFn({ method: 'GET' }).handler(
  async () => ({ isAdmin: await isAdmin() }),
)

export const adminLogin = createServerFn({ method: 'POST' })
  .validator(
    z.object({ username: z.string().max(100), password: z.string().max(200) }),
  )
  .handler(async ({ data }) => {
    const ok =
      safeEqual(data.username.trim().toLowerCase(), ADMIN_USERNAME) &&
      safeEqual(data.password, ADMIN_PASSWORD)
    if (!ok) throw new Error('Wrong username or password. Nice try, hungry one 🍜')
    const token = randomToken()
    await db.insert(adminSessions).values({ token })
    setCookie(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_MAX_AGE,
    })
    return { ok: true }
  })

export const adminLogout = createServerFn({ method: 'POST' }).handler(
  async () => {
    const token = getCookie(SESSION_COOKIE)
    if (token) await db.delete(adminSessions).where(eq(adminSessions.token, token))
    deleteCookie(SESSION_COOKIE, { path: '/' })
    return { ok: true }
  },
)

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

async function loadShops(shopIds?: number[]): Promise<Shop[]> {
  if (shopIds && shopIds.length === 0) return []
  const shopRows = shopIds
    ? await db.select().from(shops).where(inArray(shops.id, shopIds)).orderBy(asc(shops.name))
    : await db.select().from(shops).orderBy(asc(shops.name))
  if (shopRows.length === 0) return []
  const itemRows = await db
    .select()
    .from(menuItems)
    .where(inArray(menuItems.shopId, shopRows.map((s) => s.id)))
    .orderBy(asc(menuItems.name))
  const shopIdList = shopRows.map((s) => s.id)
  const addonRows = await db
    .select()
    .from(addons)
    .where(inArray(addons.shopId, shopIdList))
    .orderBy(asc(addons.name), asc(addons.id))
  const itemIds = itemRows.map((i) => i.id)
  const links = itemIds.length
    ? await db
        .select()
        .from(menuItemAddons)
        .where(inArray(menuItemAddons.menuItemId, itemIds))
    : []
  const addonById = new Map(addonRows.map((a) => [a.id, a]))
  return shopRows.map((s) => ({
    id: s.id,
    name: s.name,
    addons: addonRows
      .filter((a) => a.shopId === s.id)
      .map((a) => ({ id: a.id, name: a.name, price: a.price })),
    menu: itemRows
      .filter((i) => i.shopId === s.id)
      .map((i) => ({
        id: i.id,
        shopId: i.shopId,
        name: i.name,
        price: i.price,
        addons: links
          .filter((link) => link.menuItemId === i.id)
          .map((link) => addonById.get(link.addonId))
          .filter((a): a is (typeof addonRows)[number] => !!a)
          .map((a) => ({ id: a.id, name: a.name, price: a.price })),
      })),
  }))
}

async function loadOrders(planId: number): Promise<PlacedOrder[]> {
  const orderRows = await db
    .select({
      id: orders.id,
      personId: orders.personId,
      personName: people.name,
      note: orders.note,
      total: orders.total,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .innerJoin(people, eq(orders.personId, people.id))
    .where(eq(orders.planId, planId))
    .orderBy(asc(orders.createdAt))
  if (orderRows.length === 0) return []
  const itemRows = await db
    .select()
    .from(orderItems)
    .where(inArray(orderItems.orderId, orderRows.map((o) => o.id)))
    .orderBy(asc(orderItems.id))
  return orderRows.map((o) => ({
    ...o,
    createdAt: o.createdAt.toISOString(),
    items: itemRows
      .filter((i) => i.orderId === o.id)
      .map((i) => ({
        id: i.id,
        menuItemId: i.menuItemId,
        shopName: i.shopName,
        name: i.name,
        unitPrice: i.unitPrice,
        quantity: i.quantity,
        addons: i.addons,
        lineTotal: i.lineTotal,
      })),
  }))
}

function toPlanSummary(
  p: typeof plans.$inferSelect,
  orderCount = 0,
  total = 0,
): PlanSummary {
  return {
    id: p.id,
    name: p.name,
    planDate: p.planDate,
    arrivalAt: p.arrivalAt.toISOString(),
    shopIds: p.shopIds,
    status: p.status,
    shareToken: p.shareToken,
    orderCount,
    total,
  }
}

/* ------------------------------------------------------------------ */
/* Admin: dashboard data                                               */
/* ------------------------------------------------------------------ */

export const getAdminDashboard = createServerFn({ method: 'GET' }).handler(
  async () => {
    if (!(await isAdmin())) return { isAdmin: false as const }
    const [shopList, personRows, planRows, orderRows] = await Promise.all([
      loadShops(),
      db.select().from(people).orderBy(asc(people.name)),
      db.select().from(plans).orderBy(desc(plans.arrivalAt)),
      db.select({ planId: orders.planId, total: orders.total }).from(orders),
    ])
    const planList = planRows.map((p) => {
      const mine = orderRows.filter((o) => o.planId === p.id)
      return toPlanSummary(p, mine.length, mine.reduce((s, o) => s + o.total, 0))
    })
    return {
      isAdmin: true as const,
      shops: shopList,
      people: personRows.map((p) => ({ id: p.id, name: p.name, active: p.active })),
      plans: planList,
    }
  },
)

/* ------------------------------------------------------------------ */
/* Admin: shops & menu                                                 */
/* ------------------------------------------------------------------ */

const name = z.string().trim().min(1, 'Name is required').max(120)
const price = z.coerce.number().int().min(0).max(100_000_000)
const id = z.number().int().positive()

export const saveShop = createServerFn({ method: 'POST' })
  .validator(z.object({ id: id.optional(), name }))
  .handler(async ({ data }) => {
    await requireAdmin()
    if (data.id) {
      await db.update(shops).set({ name: data.name }).where(eq(shops.id, data.id))
    } else {
      await db.insert(shops).values({ name: data.name })
    }
    return { ok: true }
  })

export const deleteShop = createServerFn({ method: 'POST' })
  .validator(z.object({ id }))
  .handler(async ({ data }) => {
    await requireAdmin()
    await db.delete(shops).where(eq(shops.id, data.id))
    return { ok: true }
  })

export const saveAddon = createServerFn({ method: 'POST' })
  .validator(z.object({ id: id.optional(), shopId: id, name, price }))
  .handler(async ({ data }) => {
    await requireAdmin()
    if (data.id) {
      await db
        .update(addons)
        .set({ name: data.name, price: data.price })
        .where(and(eq(addons.id, data.id), eq(addons.shopId, data.shopId)))
    } else {
      await db.insert(addons).values({ shopId: data.shopId, name: data.name, price: data.price })
    }
    return { ok: true }
  })

export const deleteAddon = createServerFn({ method: 'POST' })
  .validator(z.object({ id }))
  .handler(async ({ data }) => {
    await requireAdmin()
    await db.delete(addons).where(eq(addons.id, data.id))
    return { ok: true }
  })

export const saveMenuItem = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      id: id.optional(),
      shopId: id,
      name,
      price,
      addonIds: z.array(id).max(50),
    }),
  )
  .handler(async ({ data }) => {
    await requireAdmin()
    const addonIds = [...new Set(data.addonIds)]
    if (addonIds.length) {
      const owned = await db
        .select({ id: addons.id })
        .from(addons)
        .where(and(eq(addons.shopId, data.shopId), inArray(addons.id, addonIds)))
      if (owned.length !== addonIds.length) {
        throw new Error('Choose add-ons from this shop’s list.')
      }
    }
    let itemId = data.id
    if (itemId) {
      const [existing] = await db
        .select({ id: menuItems.id })
        .from(menuItems)
        .where(and(eq(menuItems.id, itemId), eq(menuItems.shopId, data.shopId)))
        .limit(1)
      if (!existing) throw new Error('That dish is not on this shop’s menu.')
      await db
        .update(menuItems)
        .set({ name: data.name, price: data.price })
        .where(eq(menuItems.id, itemId))
      await db.delete(menuItemAddons).where(eq(menuItemAddons.menuItemId, itemId))
    } else {
      const [row] = await db
        .insert(menuItems)
        .values({ shopId: data.shopId, name: data.name, price: data.price })
        .returning({ id: menuItems.id })
      itemId = row.id
    }
    if (addonIds.length) {
      await db
        .insert(menuItemAddons)
        .values(addonIds.map((addonId) => ({ menuItemId: itemId, addonId })))
    }
    return { ok: true }
  })

export const deleteMenuItem = createServerFn({ method: 'POST' })
  .validator(z.object({ id }))
  .handler(async ({ data }) => {
    await requireAdmin()
    await db.delete(menuItems).where(eq(menuItems.id, data.id))
    return { ok: true }
  })

/* ------------------------------------------------------------------ */
/* Admin: people                                                       */
/* ------------------------------------------------------------------ */

export const addPeople = createServerFn({ method: 'POST' })
  .validator(z.object({ names: z.array(name).min(1).max(200) }))
  .handler(async ({ data }) => {
    await requireAdmin()
    const existing = await db.select({ name: people.name }).from(people)
    const taken = new Set(existing.map((p) => p.name.toLowerCase()))
    const fresh = [...new Set(data.names.map((n) => n.trim()))].filter(
      (n) => n && !taken.has(n.toLowerCase()),
    )
    if (fresh.length) await db.insert(people).values(fresh.map((n) => ({ name: n })))
    return { added: fresh.length, skipped: data.names.length - fresh.length }
  })

export const updatePerson = createServerFn({ method: 'POST' })
  .validator(z.object({ id, name: name.optional(), active: z.boolean().optional() }))
  .handler(async ({ data }) => {
    await requireAdmin()
    const patch: Partial<typeof people.$inferInsert> = {}
    if (data.name !== undefined) patch.name = data.name
    if (data.active !== undefined) patch.active = data.active
    if (Object.keys(patch).length)
      await db.update(people).set(patch).where(eq(people.id, data.id))
    return { ok: true }
  })

export const deletePerson = createServerFn({ method: 'POST' })
  .validator(z.object({ id }))
  .handler(async ({ data }) => {
    await requireAdmin()
    await db.delete(people).where(eq(people.id, data.id))
    return { ok: true }
  })

/* ------------------------------------------------------------------ */
/* Admin: plans                                                        */
/* ------------------------------------------------------------------ */

const planInput = z.object({
  id: id.optional(),
  name,
  planDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a date'),
  arrivalAt: z.string().datetime({ offset: true }),
  shopIds: z.array(id).min(1, 'Pick at least one shop'),
})

export const savePlan = createServerFn({ method: 'POST' })
  .validator(planInput)
  .handler(async ({ data }) => {
    await requireAdmin()
    const values = {
      name: data.name,
      planDate: data.planDate,
      arrivalAt: new Date(data.arrivalAt),
      shopIds: data.shopIds,
    }
    if (data.id) {
      await db.update(plans).set(values).where(eq(plans.id, data.id))
      return { id: data.id }
    }
    const [row] = await db
      .insert(plans)
      .values({ ...values, shareToken: randomToken(9) })
      .returning({ id: plans.id })
    return { id: row.id }
  })

export const setPlanStatus = createServerFn({ method: 'POST' })
  .validator(z.object({ id, status: z.enum(['open', 'confirmed', 'cancelled']) }))
  .handler(async ({ data }) => {
    await requireAdmin()
    await db.update(plans).set({ status: data.status }).where(eq(plans.id, data.id))
    return { ok: true }
  })

export const deletePlan = createServerFn({ method: 'POST' })
  .validator(z.object({ id }))
  .handler(async ({ data }) => {
    await requireAdmin()
    await db.delete(plans).where(eq(plans.id, data.id))
    return { ok: true }
  })

export const getAdminPlan = createServerFn({ method: 'GET' })
  .validator(z.object({ id: z.coerce.number().int().positive() }))
  .handler(async ({ data }) => {
    if (!(await isAdmin())) return { isAdmin: false as const }
    const [plan] = await db.select().from(plans).where(eq(plans.id, data.id)).limit(1)
    if (!plan) return { isAdmin: true as const, plan: null }
    const [orderList, shopList, personRows] = await Promise.all([
      loadOrders(plan.id),
      loadShops(),
      db.select().from(people).where(eq(people.active, true)).orderBy(asc(people.name)),
    ])
    const ordered = new Set(orderList.map((o) => o.personId))
    return {
      isAdmin: true as const,
      plan: toPlanSummary(
        plan,
        orderList.length,
        orderList.reduce((s, o) => s + o.total, 0),
      ),
      orders: orderList,
      shops: shopList,
      waiting: personRows
        .filter((p) => !ordered.has(p.id))
        .map((p) => ({ id: p.id, name: p.name })),
    }
  })

export const deleteOrder = createServerFn({ method: 'POST' })
  .validator(z.object({ id }))
  .handler(async ({ data }) => {
    await requireAdmin()
    await db.delete(orders).where(eq(orders.id, data.id))
    return { ok: true }
  })

/* ------------------------------------------------------------------ */
/* Public share link                                                   */
/* ------------------------------------------------------------------ */

const tokenSchema = z.string().trim().min(4).max(64)

export const getSharePlan = createServerFn({ method: 'GET' })
  .validator(z.object({ token: tokenSchema }))
  .handler(async ({ data }) => {
    const [plan] = await db
      .select()
      .from(plans)
      .where(eq(plans.shareToken, data.token))
      .limit(1)
    if (!plan) return null
    const [orderList, shopList, personRows] = await Promise.all([
      loadOrders(plan.id),
      loadShops(plan.shopIds),
      db.select().from(people).where(eq(people.active, true)).orderBy(asc(people.name)),
    ])
    const ordered = new Set(orderList.map((o) => o.personId))
    return {
      plan: {
        id: plan.id,
        name: plan.name,
        planDate: plan.planDate,
        arrivalAt: plan.arrivalAt.toISOString(),
        status: plan.status,
      },
      shops: shopList,
      orders: orderList,
      available: personRows
        .filter((p) => !ordered.has(p.id))
        .map((p) => ({ id: p.id, name: p.name })),
    }
  })

export const placeOrder = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      token: tokenSchema,
      personId: id,
      note: z.string().trim().max(500).default(''),
      items: z
        .array(
          z.object({
            menuItemId: id,
            quantity: z.number().int().min(1).max(50),
            addonIds: z.array(id).max(50),
          }),
        )
        .min(1, 'Your plate is empty!')
        .max(50),
    }),
  )
  .handler(async ({ data }) => {
    const [plan] = await db
      .select()
      .from(plans)
      .where(eq(plans.shareToken, data.token))
      .limit(1)
    if (!plan) throw new Error('This plan no longer exists.')
    if (plan.status !== 'open')
      throw new Error(
        plan.status === 'cancelled'
          ? 'This plan was cancelled. 😢'
          : 'Orders are closed — the admin already confirmed this plan.',
      )

    const [person] = await db
      .select()
      .from(people)
      .where(and(eq(people.id, data.personId), eq(people.active, true)))
      .limit(1)
    if (!person) throw new Error('Pick your name from the list first.')

    const shopList = await loadShops(plan.shopIds)
    const menuById = new Map<number, { item: MenuItem; shopName: string }>()
    for (const s of shopList) for (const m of s.menu) menuById.set(m.id, { item: m, shopName: s.name })

    const lines = data.items.map((line) => {
      const found = menuById.get(line.menuItemId)
      if (!found) throw new Error('One of the dishes is no longer on the menu. Please refresh.')
      const chosen: OrderAddon[] = [...new Set(line.addonIds)].map((aid) => {
        const a = found.item.addons.find((x) => x.id === aid)
        if (!a) throw new Error(`An add-on for ${found.item.name} is no longer available.`)
        return { id: a.id, name: a.name, price: a.price }
      })
      const unit = found.item.price + chosen.reduce((s, a) => s + a.price, 0)
      return {
        menuItemId: found.item.id,
        shopName: found.shopName,
        name: found.item.name,
        unitPrice: unit,
        quantity: line.quantity,
        addons: chosen,
        lineTotal: unit * line.quantity,
      }
    })
    const total = lines.reduce((s, l) => s + l.lineTotal, 0)

    const updated = await db.transaction(async (tx) => {
      const [already] = await tx
        .select({ id: orders.id })
        .from(orders)
        .where(and(eq(orders.planId, plan.id), eq(orders.personId, person.id)))
        .limit(1)
      let orderId: number
      if (already) {
        await tx
          .update(orders)
          .set({ note: data.note, total })
          .where(eq(orders.id, already.id))
        await tx.delete(orderItems).where(eq(orderItems.orderId, already.id))
        orderId = already.id
      } else {
        const [row] = await tx
          .insert(orders)
          .values({ planId: plan.id, personId: person.id, note: data.note, total })
          .returning({ id: orders.id })
        orderId = row.id
      }
      await tx.insert(orderItems).values(lines.map((l) => ({ ...l, orderId })))
      return !!already
    })
    return { ok: true, total, name: person.name, updated }
  })

export const deleteShareOrder = createServerFn({ method: 'POST' })
  .validator(z.object({ token: tokenSchema, orderId: id }))
  .handler(async ({ data }) => {
    const [plan] = await db
      .select()
      .from(plans)
      .where(eq(plans.shareToken, data.token))
      .limit(1)
    if (!plan) throw new Error('This plan no longer exists.')
    if (plan.status !== 'open')
      throw new Error(
        plan.status === 'cancelled'
          ? 'This plan was cancelled. 😢'
          : 'Orders are closed — the admin already confirmed this plan.',
      )
    const [order] = await db
      .select({ id: orders.id })
      .from(orders)
      .where(and(eq(orders.id, data.orderId), eq(orders.planId, plan.id)))
      .limit(1)
    if (!order) throw new Error('That order is already gone.')
    await db.delete(orders).where(eq(orders.id, order.id))
    return { ok: true }
  })
