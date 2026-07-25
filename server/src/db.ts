import Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import { v4 as uuid } from 'uuid'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.resolve(__dirname, '../../data')
fs.mkdirSync(dataDir, { recursive: true })

const dbPath = process.env.FETCHLY_DB || path.join(dataDir, 'fetchly.sqlite')
export const db = new Database(dbPath)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

export type Role = 'customer' | 'courier' | 'both'
export type Transport = 'walk' | 'bike' | 'scooter' | 'skateboard'
export type OrderStatus =
  | 'open'
  | 'claimed'
  | 'picked_up'
  | 'delivered'
  | 'cancelled'

export interface User {
  id: string
  email: string
  name: string
  role: Role
  school?: string
  grade?: string
  transport?: Transport
  neighborhood?: string
  createdAt: string
}

export interface Product {
  id: string
  name: string
  emoji: string
  category: string
  priceCents: number
  description: string
  maxWeightLbs: number
  studentSafe: boolean
}

export interface Order {
  id: string
  customerId: string
  courierId?: string
  productId: string
  quantity: number
  status: OrderStatus
  pickupAddress: string
  dropoffAddress: string
  notes: string
  tipCents: number
  totalCents: number
  createdAt: string
  updatedAt: string
}

export function initDb(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'both',
      school TEXT,
      grade TEXT,
      transport TEXT,
      neighborhood TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      emoji TEXT NOT NULL,
      category TEXT NOT NULL,
      price_cents INTEGER NOT NULL,
      description TEXT NOT NULL,
      max_weight_lbs REAL NOT NULL DEFAULT 5,
      student_safe INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL REFERENCES users(id),
      courier_id TEXT REFERENCES users(id),
      product_id TEXT NOT NULL REFERENCES products(id),
      quantity INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'open',
      pickup_address TEXT NOT NULL,
      dropoff_address TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      tip_cents INTEGER NOT NULL DEFAULT 0,
      total_cents INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `)

  const count = db.prepare('SELECT COUNT(*) AS c FROM products').get() as { c: number }
  if (count.c === 0) seed()
}

function seed(): void {
  const hash = bcrypt.hashSync('fetchly', 10)
  const now = new Date().toISOString()

  const users = [
    {
      id: 'u-demo',
      email: 'student@fetchly.local',
      name: 'Jamie Rivers',
      role: 'both',
      school: 'Lincoln High',
      grade: '10',
      transport: 'bike',
      neighborhood: 'Oak Grove',
    },
    {
      id: 'u-courier',
      email: 'courier@fetchly.local',
      name: 'Sam Park',
      role: 'courier',
      school: 'Lincoln High',
      grade: '11',
      transport: 'scooter',
      neighborhood: 'Oak Grove',
    },
    {
      id: 'u-customer',
      email: 'order@fetchly.local',
      name: 'Alex Chen',
      role: 'customer',
      school: 'Lincoln High',
      grade: '9',
      transport: null,
      neighborhood: 'Riverside',
    },
  ]

  const insUser = db.prepare(`
    INSERT INTO users (id, email, password_hash, name, role, school, grade, transport, neighborhood, created_at)
    VALUES (@id, @email, @password_hash, @name, @role, @school, @grade, @transport, @neighborhood, @created_at)
  `)

  for (const u of users) {
    insUser.run({
      ...u,
      password_hash: hash,
      created_at: now,
    })
  }

  const products: Array<Omit<Product, 'studentSafe'> & { studentSafe: number }> = [
    {
      id: 'p-snacks',
      name: 'Snack Run Pack',
      emoji: '🍿',
      category: 'Snacks',
      priceCents: 650,
      description: 'Chips, candy, and a drink from the corner store.',
      maxWeightLbs: 3,
      studentSafe: 1,
    },
    {
      id: 'p-drink',
      name: 'Boba / Smoothie Pickup',
      emoji: '🧋',
      category: 'Drinks',
      priceCents: 550,
      description: 'Cold drink pickup — sealed cups only, no alcohol.',
      maxWeightLbs: 2,
      studentSafe: 1,
    },
    {
      id: 'p-lunch',
      name: 'School Lunch Rescue',
      emoji: '🥪',
      category: 'Food',
      priceCents: 900,
      description: 'Forgot lunch? Local sandwich or salad pickup.',
      maxWeightLbs: 2,
      studentSafe: 1,
    },
    {
      id: 'p-stationery',
      name: 'Study Supply Drop',
      emoji: '📚',
      category: 'School',
      priceCents: 800,
      description: 'Notebooks, pens, charger cable, or printer paper.',
      maxWeightLbs: 5,
      studentSafe: 1,
    },
    {
      id: 'p-sports',
      name: 'Gym / PE Gear',
      emoji: '⚽',
      category: 'Sports',
      priceCents: 400,
      description: 'Left shoes or a jersey at home? Quick home fetch.',
      maxWeightLbs: 4,
      studentSafe: 1,
    },
    {
      id: 'p-care',
      name: 'Care Package Mini',
      emoji: '🩹',
      category: 'Essentials',
      priceCents: 700,
      description: 'Tissue, band-aids, water, granola bar — student-safe essentials.',
      maxWeightLbs: 2,
      studentSafe: 1,
    },
    {
      id: 'p-gift',
      name: 'Friend Gift Run',
      emoji: '🎁',
      category: 'Gifts',
      priceCents: 1200,
      description: 'Small gift, card, or party favor pickup under 5 lbs.',
      maxWeightLbs: 5,
      studentSafe: 1,
    },
    {
      id: 'p-library',
      name: 'Library Book Relay',
      emoji: '📖',
      category: 'School',
      priceCents: 300,
      description: 'Return or pick up a library book on the way.',
      maxWeightLbs: 3,
      studentSafe: 1,
    },
  ]

  const insP = db.prepare(`
    INSERT INTO products (id, name, emoji, category, price_cents, description, max_weight_lbs, student_safe)
    VALUES (@id, @name, @emoji, @category, @priceCents, @description, @maxWeightLbs, @studentSafe)
  `)
  for (const p of products) insP.run(p)

  // sample open order
  db.prepare(`
    INSERT INTO orders (
      id, customer_id, courier_id, product_id, quantity, status,
      pickup_address, dropoff_address, notes, tip_cents, total_cents, created_at, updated_at
    ) VALUES (?, ?, NULL, ?, 1, 'open', ?, ?, ?, 100, 750, ?, ?)
  `).run(
    'ord-sample-1',
    'u-customer',
    'p-snacks',
    'Oak Grove Corner Market · 12 Maple St',
    'Lincoln High · Front office drop box',
    'Leave with office staff if class is in session.',
    now,
    now,
  )

  console.log('Fetchly SQLite seeded · student@fetchly.local / fetchly')
}

function mapUser(row: Record<string, unknown>): User {
  return {
    id: row.id as string,
    email: row.email as string,
    name: row.name as string,
    role: row.role as Role,
    school: (row.school as string) || undefined,
    grade: (row.grade as string) || undefined,
    transport: (row.transport as Transport) || undefined,
    neighborhood: (row.neighborhood as string) || undefined,
    createdAt: row.created_at as string,
  }
}

export function createUser(input: {
  email: string
  password: string
  name: string
  role?: Role
  school?: string
  grade?: string
  transport?: Transport
  neighborhood?: string
}): User {
  const id = uuid()
  const password_hash = bcrypt.hashSync(input.password, 10)
  const created_at = new Date().toISOString()
  db.prepare(`
    INSERT INTO users (id, email, password_hash, name, role, school, grade, transport, neighborhood, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.email.toLowerCase().trim(),
    password_hash,
    input.name.trim(),
    input.role || 'both',
    input.school || null,
    input.grade || null,
    input.transport || null,
    input.neighborhood || null,
    created_at,
  )
  return getUserById(id)!
}

export function getUserByEmail(email: string): (User & { passwordHash: string }) | null {
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase()) as
    | Record<string, unknown>
    | undefined
  if (!row) return null
  return { ...mapUser(row), passwordHash: row.password_hash as string }
}

export function getUserById(id: string): User | null {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined
  return row ? mapUser(row) : null
}

export function updateCourierProfile(
  userId: string,
  patch: {
    school?: string
    grade?: string
    transport?: Transport
    neighborhood?: string
    role?: Role
    name?: string
  },
): User | null {
  const u = getUserById(userId)
  if (!u) return null
  db.prepare(`
    UPDATE users SET
      school = COALESCE(?, school),
      grade = COALESCE(?, grade),
      transport = COALESCE(?, transport),
      neighborhood = COALESCE(?, neighborhood),
      role = COALESCE(?, role),
      name = COALESCE(?, name)
    WHERE id = ?
  `).run(
    patch.school ?? null,
    patch.grade ?? null,
    patch.transport ?? null,
    patch.neighborhood ?? null,
    patch.role ?? null,
    patch.name ?? null,
    userId,
  )
  return getUserById(userId)
}

export function listProducts(): Product[] {
  return (db.prepare('SELECT * FROM products ORDER BY category, name').all() as Record<
    string,
    unknown
  >[]).map((p) => ({
    id: p.id as string,
    name: p.name as string,
    emoji: p.emoji as string,
    category: p.category as string,
    priceCents: p.price_cents as number,
    description: p.description as string,
    maxWeightLbs: p.max_weight_lbs as number,
    studentSafe: Boolean(p.student_safe),
  }))
}

export function getProduct(id: string): Product | null {
  return listProducts().find((p) => p.id === id) || null
}

function mapOrder(row: Record<string, unknown>): Order {
  return {
    id: row.id as string,
    customerId: row.customer_id as string,
    courierId: (row.courier_id as string) || undefined,
    productId: row.product_id as string,
    quantity: row.quantity as number,
    status: row.status as OrderStatus,
    pickupAddress: row.pickup_address as string,
    dropoffAddress: row.dropoff_address as string,
    notes: row.notes as string,
    tipCents: row.tip_cents as number,
    totalCents: row.total_cents as number,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  }
}

export function createOrder(input: {
  customerId: string
  productId: string
  quantity: number
  pickupAddress: string
  dropoffAddress: string
  notes?: string
  tipCents?: number
}): Order {
  const product = getProduct(input.productId)
  if (!product) throw new Error('Product not found')
  const qty = Math.max(1, Math.min(10, input.quantity || 1))
  const tip = Math.max(0, input.tipCents || 0)
  const total = product.priceCents * qty + tip
  const now = new Date().toISOString()
  const id = uuid()
  db.prepare(`
    INSERT INTO orders (
      id, customer_id, product_id, quantity, status,
      pickup_address, dropoff_address, notes, tip_cents, total_cents, created_at, updated_at
    ) VALUES (?, ?, ?, ?, 'open', ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.customerId,
    input.productId,
    qty,
    input.pickupAddress.trim(),
    input.dropoffAddress.trim(),
    (input.notes || '').trim(),
    tip,
    total,
    now,
    now,
  )
  return getOrder(id)!
}

export function getOrder(id: string): Order | null {
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined
  return row ? mapOrder(row) : null
}

export function listOrdersForUser(userId: string): Order[] {
  return (
    db
      .prepare(
        `SELECT * FROM orders WHERE customer_id = ? OR courier_id = ? ORDER BY created_at DESC`,
      )
      .all(userId, userId) as Record<string, unknown>[]
  ).map(mapOrder)
}

export function listOpenOrders(): Order[] {
  return (
    db
      .prepare(`SELECT * FROM orders WHERE status = 'open' ORDER BY created_at ASC`)
      .all() as Record<string, unknown>[]
  ).map(mapOrder)
}

export function claimOrder(orderId: string, courierId: string): Order | null {
  const order = getOrder(orderId)
  if (!order || order.status !== 'open') return null
  const now = new Date().toISOString()
  db.prepare(
    `UPDATE orders SET status = 'claimed', courier_id = ?, updated_at = ? WHERE id = ? AND status = 'open'`,
  ).run(courierId, now, orderId)
  return getOrder(orderId)
}

export function advanceOrder(
  orderId: string,
  courierId: string,
  next: 'picked_up' | 'delivered',
): Order | null {
  const order = getOrder(orderId)
  if (!order || order.courierId !== courierId) return null
  if (next === 'picked_up' && order.status !== 'claimed') return null
  if (next === 'delivered' && order.status !== 'picked_up') return null
  const now = new Date().toISOString()
  db.prepare(`UPDATE orders SET status = ?, updated_at = ? WHERE id = ?`).run(
    next,
    now,
    orderId,
  )
  return getOrder(orderId)
}

export function cancelOrder(orderId: string, userId: string): Order | null {
  const order = getOrder(orderId)
  if (!order) return null
  if (order.customerId !== userId) return null
  if (order.status === 'delivered' || order.status === 'cancelled') return null
  const now = new Date().toISOString()
  db.prepare(`UPDATE orders SET status = 'cancelled', updated_at = ? WHERE id = ?`).run(
    now,
    orderId,
  )
  return getOrder(orderId)
}

export function orderWithDetails(order: Order) {
  const product = getProduct(order.productId)
  const customer = getUserById(order.customerId)
  const courier = order.courierId ? getUserById(order.courierId) : null
  return {
    ...order,
    product,
    customer: customer
      ? { id: customer.id, name: customer.name, neighborhood: customer.neighborhood }
      : null,
    courier: courier
      ? {
          id: courier.id,
          name: courier.name,
          transport: courier.transport,
          school: courier.school,
        }
      : null,
  }
}
