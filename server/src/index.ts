import express from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import {
  initDb,
  createUser,
  getUserByEmail,
  getUserById,
  updateCourierProfile,
  listProducts,
  createOrder,
  listOrdersForUser,
  listOpenOrders,
  claimOrder,
  advanceOrder,
  cancelOrder,
  getOrder,
  orderWithDetails,
  type Transport,
  type Role,
} from './db.js'
import { authRequired, signToken, type AuthedRequest } from './auth.js'

initDb()

const PORT = Number(process.env.PORT) || 4100
const app = express()
app.use(cors())
app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    app: 'fetchly',
    tagline: 'Student delivery · email only · no license required',
    time: new Date().toISOString(),
  })
})

// ── Auth (email only — no driver's license) ───────────

app.post('/api/auth/register', (req, res) => {
  const { email, password, name, role, school, grade, transport, neighborhood } = req.body as {
    email?: string
    password?: string
    name?: string
    role?: Role
    school?: string
    grade?: string
    transport?: Transport
    neighborhood?: string
  }

  if (!email?.includes('@') || !password || password.length < 6 || !name?.trim()) {
    res.status(400).json({
      error: 'Valid school/personal email, name, and password (min 6) required. No ID or license needed.',
    })
    return
  }

  if (getUserByEmail(email)) {
    res.status(409).json({ error: 'That email is already registered' })
    return
  }

  const user = createUser({
    email,
    password,
    name,
    role: role || 'both',
    school,
    grade,
    transport,
    neighborhood,
  })
  const token = signToken(user)
  res.status(201).json({
    token,
    user,
    message: 'Welcome to Fetchly — no driver\'s license required. Walk, bike, or scooter only.',
  })
})

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string }
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password required' })
    return
  }
  const row = getUserByEmail(email)
  if (!row || !bcrypt.compareSync(password, row.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password' })
    return
  }
  const user = getUserById(row.id)!
  res.json({ token: signToken(user), user })
})

app.get('/api/auth/me', authRequired, (req: AuthedRequest, res) => {
  const user = getUserById(req.user!.sub)
  if (!user) {
    res.status(404).json({ error: 'User not found' })
    return
  }
  res.json({ user })
})

app.patch('/api/auth/profile', authRequired, (req: AuthedRequest, res) => {
  const user = updateCourierProfile(req.user!.sub, req.body || {})
  if (!user) {
    res.status(404).json({ error: 'User not found' })
    return
  }
  res.json({ user })
})

// ── Catalog ───────────────────────────────────────────

app.get('/api/products', (_req, res) => {
  res.json({
    products: listProducts(),
    policy: {
      noDriversLicense: true,
      allowedTransport: ['walk', 'bike', 'scooter', 'skateboard'],
      maxPackageLbs: 5,
      ageBand: 'Middle school & high school (with guardian awareness recommended)',
      banned: ['Alcohol', 'Tobacco', 'Vapes', 'Prescriptions', 'Anything requiring a car'],
    },
  })
})

// ── Orders ────────────────────────────────────────────

app.post('/api/orders', authRequired, (req: AuthedRequest, res) => {
  try {
    const { productId, quantity, pickupAddress, dropoffAddress, notes, tipCents } = req.body as {
      productId?: string
      quantity?: number
      pickupAddress?: string
      dropoffAddress?: string
      notes?: string
      tipCents?: number
    }
    if (!productId || !pickupAddress?.trim() || !dropoffAddress?.trim()) {
      res.status(400).json({ error: 'productId, pickupAddress, and dropoffAddress required' })
      return
    }
    const order = createOrder({
      customerId: req.user!.sub,
      productId,
      quantity: quantity || 1,
      pickupAddress,
      dropoffAddress,
      notes,
      tipCents,
    })
    res.status(201).json({ order: orderWithDetails(order) })
  } catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : 'Could not create order' })
  }
})

app.get('/api/orders/mine', authRequired, (req: AuthedRequest, res) => {
  const orders = listOrdersForUser(req.user!.sub).map(orderWithDetails)
  res.json({ orders })
})

app.get('/api/orders/open', authRequired, (_req, res) => {
  res.json({ orders: listOpenOrders().map(orderWithDetails) })
})

app.get('/api/orders/:id', authRequired, (req: AuthedRequest, res) => {
  const order = getOrder(req.params.id as string)
  if (!order) {
    res.status(404).json({ error: 'Order not found' })
    return
  }
  if (order.customerId !== req.user!.sub && order.courierId !== req.user!.sub) {
    res.status(403).json({ error: 'Not your order' })
    return
  }
  res.json({ order: orderWithDetails(order) })
})

app.post('/api/orders/:id/claim', authRequired, (req: AuthedRequest, res) => {
  const user = getUserById(req.user!.sub)
  if (!user || (user.role !== 'courier' && user.role !== 'both')) {
    res.status(403).json({ error: 'Courier profile required to claim deliveries' })
    return
  }
  const order = claimOrder(req.params.id as string, user.id)
  if (!order) {
    res.status(400).json({ error: 'Order not available to claim' })
    return
  }
  res.json({ order: orderWithDetails(order) })
})

app.post('/api/orders/:id/picked-up', authRequired, (req: AuthedRequest, res) => {
  const order = advanceOrder(req.params.id as string, req.user!.sub, 'picked_up')
  if (!order) {
    res.status(400).json({ error: 'Cannot mark picked up' })
    return
  }
  res.json({ order: orderWithDetails(order) })
})

app.post('/api/orders/:id/delivered', authRequired, (req: AuthedRequest, res) => {
  const order = advanceOrder(req.params.id as string, req.user!.sub, 'delivered')
  if (!order) {
    res.status(400).json({ error: 'Cannot mark delivered' })
    return
  }
  res.json({ order: orderWithDetails(order) })
})

app.post('/api/orders/:id/cancel', authRequired, (req: AuthedRequest, res) => {
  const order = cancelOrder(req.params.id as string, req.user!.sub)
  if (!order) {
    res.status(400).json({ error: 'Cannot cancel this order' })
    return
  }
  res.json({ order: orderWithDetails(order) })
})

app.listen(PORT, () => {
  console.log(`🐾 Fetchly API on http://localhost:${PORT}`)
  console.log(`   Email-only signup · walk / bike / scooter · no driver's license`)
})
