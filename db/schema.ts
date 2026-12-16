import {
  boolean,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

export const shops = pgTable('shops', {
  id: serial().primaryKey(),
  name: text().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const menuItems = pgTable('menu_items', {
  id: serial().primaryKey(),
  shopId: integer('shop_id')
    .notNull()
    .references(() => shops.id, { onDelete: 'cascade' }),
  name: text().notNull(),
  price: integer().notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const addons = pgTable('addons', {
  id: serial().primaryKey(),
  shopId: integer('shop_id')
    .notNull()
    .references(() => shops.id, { onDelete: 'cascade' }),
  name: text().notNull(),
  price: integer().notNull().default(0),
})

/** Which shop add-ons a dish offers. */
export const menuItemAddons = pgTable(
  'menu_item_addons',
  {
    menuItemId: integer('menu_item_id')
      .notNull()
      .references(() => menuItems.id, { onDelete: 'cascade' }),
    addonId: integer('addon_id')
      .notNull()
      .references(() => addons.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.menuItemId, t.addonId] })],
)

export const people = pgTable('people', {
  id: serial().primaryKey(),
  name: text().notNull(),
  active: boolean().notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const plans = pgTable('plans', {
  id: serial().primaryKey(),
  name: text().notNull(),
  planDate: text('plan_date').notNull(),
  arrivalAt: timestamp('arrival_at', { withTimezone: true }).notNull(),
  shopIds: jsonb('shop_ids').$type<number[]>().notNull().default([]),
  status: text().$type<'open' | 'confirmed' | 'cancelled'>().notNull().default('open'),
  shareToken: text('share_token').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export type OrderAddon = { id: number; name: string; price: number }

export const orders = pgTable(
  'orders',
  {
    id: serial().primaryKey(),
    planId: integer('plan_id')
      .notNull()
      .references(() => plans.id, { onDelete: 'cascade' }),
    personId: integer('person_id')
      .notNull()
      .references(() => people.id, { onDelete: 'cascade' }),
    note: text().notNull().default(''),
    total: integer().notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex('orders_plan_person_idx').on(t.planId, t.personId)],
)

export const orderItems = pgTable('order_items', {
  id: serial().primaryKey(),
  orderId: integer('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  menuItemId: integer('menu_item_id'),
  shopName: text('shop_name').notNull().default(''),
  name: text().notNull(),
  unitPrice: integer('unit_price').notNull(),
  quantity: integer().notNull().default(1),
  addons: jsonb().$type<OrderAddon[]>().notNull().default([]),
  lineTotal: integer('line_total').notNull(),
})

export const adminSessions = pgTable('admin_sessions', {
  token: text().primaryKey(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})
