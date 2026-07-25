import { useEffect, useMemo, useState } from 'react'
import {
  Bike,
  Package,
  MapPin,
  LogOut,
  Plus,
  ShoppingBag,
  Truck,
  ShieldCheck,
  Mail,
  Footprints,
} from 'lucide-react'
import { api, getToken, setToken, money } from './api'
import type { OrderDetails, Policy, Product, Role, Transport, User } from './types'

type Tab = 'shop' | 'deliver' | 'orders' | 'profile'

const TRANSPORT: { id: Transport; label: string; icon: string }[] = [
  { id: 'walk', label: 'Walk', icon: '🚶' },
  { id: 'bike', label: 'Bike', icon: '🚲' },
  { id: 'scooter', label: 'Scooter', icon: '🛴' },
  { id: 'skateboard', label: 'Skateboard', icon: '🛹' },
]

function statusLabel(s: string) {
  return s.replace('_', ' ')
}

export default function App() {
  const [me, setMe] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('shop')
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [authError, setAuthError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const [email, setEmail] = useState('student@fetchly.local')
  const [password, setPassword] = useState('fetchly')
  const [name, setName] = useState('')
  const [school, setSchool] = useState('Lincoln High')
  const [grade, setGrade] = useState('10')
  const [transport, setTransport] = useState<Transport>('bike')
  const [neighborhood, setNeighborhood] = useState('Oak Grove')
  const [role, setRole] = useState<Role>('both')

  const [products, setProducts] = useState<Product[]>([])
  const [policy, setPolicy] = useState<Policy | null>(null)
  const [myOrders, setMyOrders] = useState<OrderDetails[]>([])
  const [openOrders, setOpenOrders] = useState<OrderDetails[]>([])
  const [orderProduct, setOrderProduct] = useState<Product | null>(null)
  const [form, setForm] = useState({
    quantity: '1',
    pickupAddress: '',
    dropoffAddress: '',
    notes: '',
    tipCents: '100',
  })
  const [toast, setToast] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 2800)
  }

  const refresh = async () => {
    const [p, mine, open] = await Promise.all([
      api.products(),
      api.myOrders(),
      api.openOrders(),
    ])
    setProducts(p.products)
    setPolicy(p.policy)
    setMyOrders(mine.orders)
    setOpenOrders(open.orders)
  }

  useEffect(() => {
    const token = getToken()
    if (!token) {
      setLoading(false)
      return
    }
    api
      .me()
      .then(({ user }) => setMe(user))
      .catch(() => setToken(null))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!me) return
    refresh().catch(console.error)
  }, [me?.id])

  const login = async () => {
    setBusy(true)
    setAuthError(null)
    try {
      const res = await api.login(email.trim(), password)
      setToken(res.token)
      setMe(res.user)
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : 'Login failed')
    } finally {
      setBusy(false)
    }
  }

  const register = async () => {
    setBusy(true)
    setAuthError(null)
    try {
      const res = await api.register({
        email: email.trim(),
        password,
        name: name.trim() || email.split('@')[0],
        role,
        school,
        grade,
        transport: role === 'customer' ? undefined : transport,
        neighborhood,
      })
      setToken(res.token)
      setMe(res.user)
      showToast(res.message || 'Welcome to Fetchly!')
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : 'Register failed')
    } finally {
      setBusy(false)
    }
  }

  const logout = () => {
    setToken(null)
    setMe(null)
  }

  const placeOrder = async () => {
    if (!orderProduct) return
    setBusy(true)
    try {
      await api.createOrder({
        productId: orderProduct.id,
        quantity: Number(form.quantity) || 1,
        pickupAddress: form.pickupAddress,
        dropoffAddress: form.dropoffAddress,
        notes: form.notes,
        tipCents: Number(form.tipCents) || 0,
      })
      setOrderProduct(null)
      await refresh()
      setTab('orders')
      showToast('Order posted — a student courier can claim it!')
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Order failed')
    } finally {
      setBusy(false)
    }
  }

  const canCourier = me?.role === 'courier' || me?.role === 'both'

  const openForMe = useMemo(
    () => openOrders.filter((o) => o.customerId !== me?.id),
    [openOrders, me?.id],
  )

  if (loading) return <div className="loading">Loading Fetchly…</div>

  if (!me) {
    return (
      <div className="gate">
        <div className="gate-card">
          <div className="brand" style={{ marginBottom: 12 }}>
            <div className="brand-mark">🐾</div>
            <div>
              <h1>Fetchly</h1>
              <p>Student delivery · email only</p>
            </div>
          </div>
          <p className="sub">
            Middle & high school students deliver light packages by walk, bike, scooter, or
            skateboard. <strong>No driver&apos;s license</strong> — just an email.
          </p>

          <div className="tabs">
            <button
              type="button"
              className={`btn sm ${authMode === 'login' ? 'primary' : ''}`}
              onClick={() => setAuthMode('login')}
            >
              Log in
            </button>
            <button
              type="button"
              className={`btn sm ${authMode === 'register' ? 'primary' : ''}`}
              onClick={() => setAuthMode('register')}
            >
              Sign up
            </button>
          </div>

          {authMode === 'register' && (
            <>
              <label>Display name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Jamie" />
              <label>I want to</label>
              <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
                <option value="both">Order & deliver</option>
                <option value="customer">Order only</option>
                <option value="courier">Deliver only</option>
              </select>
              <label>School</label>
              <input value={school} onChange={(e) => setSchool(e.target.value)} />
              <label>Grade</label>
              <input value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="9–12 or 6–8" />
              <label>Neighborhood</label>
              <input value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} />
              {role !== 'customer' && (
                <>
                  <label>How I deliver (no cars)</label>
                  <select
                    value={transport}
                    onChange={(e) => setTransport(e.target.value as Transport)}
                  >
                    {TRANSPORT.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.icon} {t.label}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </>
          )}

          <label>
            <Mail size={12} style={{ verticalAlign: -1 }} /> Email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
          />
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void (authMode === 'login' ? login() : register())
            }}
          />

          {authError && <div className="error">{authError}</div>}

          <button
            type="button"
            className="btn primary block"
            disabled={busy}
            onClick={() => void (authMode === 'login' ? login() : register())}
          >
            {busy ? '…' : authMode === 'login' ? 'Enter Fetchly' : 'Create free account'}
          </button>

          <p className="sub" style={{ marginTop: 14, marginBottom: 0, fontSize: 13 }}>
            Demo: <code>student@fetchly.local</code> / <code>fetchly</code>
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">🐾</div>
          <div>
            <h1>Fetchly</h1>
            <p>No license · walk / bike / scooter</p>
          </div>
        </div>
        <nav className="nav-pills">
          {(
            [
              { id: 'shop' as const, label: 'Shop', icon: ShoppingBag },
              { id: 'deliver' as const, label: 'Deliver', icon: Bike },
              { id: 'orders' as const, label: 'My runs', icon: Package },
              { id: 'profile' as const, label: 'Profile', icon: ShieldCheck },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              className={tab === t.id ? 'active' : ''}
              onClick={() => setTab(t.id)}
            >
              <t.icon size={14} style={{ verticalAlign: -2, marginRight: 4 }} />
              {t.label}
            </button>
          ))}
        </nav>
        <div className="user-chip">
          <strong>{me.name}</strong>
          {me.school || me.email}
          <button type="button" className="btn sm ghost" onClick={logout} title="Sign out">
            <LogOut size={14} />
          </button>
        </div>
      </header>

      {tab === 'shop' && (
        <>
          <section className="hero">
            <h2>Need something fetched?</h2>
            <p>
              Order student-safe packages under 5 lbs. A classmate nearby can pick up and drop off —
              on foot, bike, scooter, or skateboard. Cars and licenses not required.
            </p>
            <div className="badge-row">
              <span className="badge ok">
                <Mail size={12} /> Email signup only
              </span>
              <span className="badge">
                <Footprints size={12} /> No driver&apos;s license
              </span>
              <span className="badge warn">
                <ShieldCheck size={12} /> Light packages only
              </span>
            </div>
          </section>

          <h3 className="section-title">
            <ShoppingBag size={18} /> Catalog
          </h3>
          <div className="grid">
            {products.map((p) => (
              <article key={p.id} className="card">
                <div className="emoji">{p.emoji}</div>
                <h3>{p.name}</h3>
                <div className="meta">
                  {p.category} · max {p.maxWeightLbs} lb
                </div>
                <p className="desc">{p.description}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="price">{money(p.priceCents)}</span>
                  <button
                    type="button"
                    className="btn primary sm"
                    onClick={() => {
                      setOrderProduct(p)
                      setForm((f) => ({
                        ...f,
                        pickupAddress: f.pickupAddress || 'Local shop near campus',
                        dropoffAddress:
                          f.dropoffAddress || `${me.school || 'School'} · main entrance`,
                      }))
                    }}
                  >
                    <Plus size={14} /> Order
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {tab === 'deliver' && (
        <>
          <section className="hero">
            <h2>Open deliveries near you</h2>
            <p>
              Claim a job, pick it up, deliver it, earn tips. Only non-motor-vehicle transport —
              walk, bike, scooter, skateboard.
            </p>
            {!canCourier && (
              <p className="error" style={{ marginTop: 12 }}>
                Your account is order-only. Switch role to “Order & deliver” on Profile.
              </p>
            )}
          </section>

          <h3 className="section-title">
            <Truck size={18} /> Available jobs ({openForMe.length})
          </h3>
          {openForMe.length === 0 && (
            <div className="empty">No open deliveries right now. Check back soon!</div>
          )}
          {openForMe.map((o) => (
            <article key={o.id} className="order-card">
              <header>
                <strong className="product">
                  {o.product?.emoji} {o.product?.name} × {o.quantity}
                </strong>
                <span className={`status ${o.status}`}>{statusLabel(o.status)}</span>
              </header>
              <p className="line">
                <MapPin size={13} /> Pickup: {o.pickupAddress}
              </p>
              <p className="line">
                <MapPin size={13} /> Dropoff: {o.dropoffAddress}
              </p>
              {o.notes && <p className="line">Note: {o.notes}</p>}
              <p className="line">
                Pay: {money(o.totalCents)} (incl. tip {money(o.tipCents)}) · from{' '}
                {o.customer?.name}
              </p>
              <div className="row-actions">
                <button
                  type="button"
                  className="btn primary sm"
                  disabled={!canCourier || busy}
                  onClick={async () => {
                    setBusy(true)
                    try {
                      await api.claim(o.id)
                      await refresh()
                      setTab('orders')
                      showToast('Job claimed — go fetch it!')
                    } catch (e) {
                      alert(e instanceof Error ? e.message : 'Claim failed')
                    } finally {
                      setBusy(false)
                    }
                  }}
                >
                  Claim this run
                </button>
              </div>
            </article>
          ))}
        </>
      )}

      {tab === 'orders' && (
        <>
          <h3 className="section-title">
            <Package size={18} /> My orders & deliveries
          </h3>
          {myOrders.length === 0 && <div className="empty">Nothing yet — order or claim a run.</div>}
          {myOrders.map((o) => {
            const isCustomer = o.customerId === me.id
            const isCourier = o.courierId === me.id
            return (
              <article key={o.id} className="order-card">
                <header>
                  <strong className="product">
                    {o.product?.emoji} {o.product?.name} × {o.quantity}
                  </strong>
                  <span className={`status ${o.status}`}>{statusLabel(o.status)}</span>
                </header>
                <p className="line">
                  {isCustomer ? 'You ordered' : 'You are delivering'} · {money(o.totalCents)}
                </p>
                <p className="line">Pickup: {o.pickupAddress}</p>
                <p className="line">Dropoff: {o.dropoffAddress}</p>
                {o.courier && (
                  <p className="line">
                    Courier: {o.courier.name}
                    {o.courier.transport ? ` · ${o.courier.transport}` : ''}
                  </p>
                )}
                <div className="row-actions">
                  {isCustomer && (o.status === 'open' || o.status === 'claimed') && (
                    <button
                      type="button"
                      className="btn danger sm"
                      onClick={async () => {
                        await api.cancel(o.id)
                        await refresh()
                      }}
                    >
                      Cancel
                    </button>
                  )}
                  {isCourier && o.status === 'claimed' && (
                    <button
                      type="button"
                      className="btn primary sm"
                      onClick={async () => {
                        await api.pickedUp(o.id)
                        await refresh()
                        showToast('Marked picked up')
                      }}
                    >
                      Mark picked up
                    </button>
                  )}
                  {isCourier && o.status === 'picked_up' && (
                    <button
                      type="button"
                      className="btn primary sm"
                      onClick={async () => {
                        await api.delivered(o.id)
                        await refresh()
                        showToast('Delivered — nice run!')
                      }}
                    >
                      Mark delivered
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </>
      )}

      {tab === 'profile' && (
        <>
          <section className="hero">
            <h2>Your Fetchly profile</h2>
            <p>
              Couriers never need a driver&apos;s license. Update how you get around and where you
              usually run.
            </p>
          </section>

          <div className="card" style={{ maxWidth: 480, marginBottom: 16 }}>
            <label>Name</label>
            <input
              defaultValue={me.name}
              id="prof-name"
              onBlur={async (e) => {
                const user = (await api.updateProfile({ name: e.target.value })).user
                setMe(user)
              }}
            />
            <label>School</label>
            <input
              defaultValue={me.school || ''}
              onBlur={async (e) => {
                setMe((await api.updateProfile({ school: e.target.value })).user)
              }}
            />
            <label>Grade</label>
            <input
              defaultValue={me.grade || ''}
              onBlur={async (e) => {
                setMe((await api.updateProfile({ grade: e.target.value })).user)
              }}
            />
            <label>Neighborhood</label>
            <input
              defaultValue={me.neighborhood || ''}
              onBlur={async (e) => {
                setMe((await api.updateProfile({ neighborhood: e.target.value })).user)
              }}
            />
            <label>Role</label>
            <select
              defaultValue={me.role}
              onChange={async (e) => {
                setMe((await api.updateProfile({ role: e.target.value as Role })).user)
              }}
            >
              <option value="both">Order & deliver</option>
              <option value="customer">Order only</option>
              <option value="courier">Deliver only</option>
            </select>
            <label>Transport</label>
            <select
              defaultValue={me.transport || 'bike'}
              onChange={async (e) => {
                setMe((await api.updateProfile({ transport: e.target.value as Transport })).user)
              }}
            >
              {TRANSPORT.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.icon} {t.label}
                </option>
              ))}
            </select>
            <p className="meta" style={{ color: 'var(--dim)', fontSize: 13 }}>
              Signed in as {me.email}
            </p>
          </div>

          {policy && (
            <div className="policy-box">
              <strong style={{ color: 'var(--text)' }}>Community rules</strong>
              <ul>
                <li>No driver&apos;s license required — {policy.allowedTransport.join(', ')} only</li>
                <li>Max package weight ~{policy.maxPackageLbs} lbs</li>
                <li>Age band: {policy.ageBand}</li>
                <li>Not allowed: {policy.banned.join(', ')}</li>
              </ul>
            </div>
          )}
        </>
      )}

      {orderProduct && (
        <div className="modal-backdrop" onClick={() => setOrderProduct(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>
              {orderProduct.emoji} {orderProduct.name}
            </h2>
            <label>Quantity</label>
            <input
              type="number"
              min={1}
              max={5}
              value={form.quantity}
              onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
            />
            <label>Pickup address / store</label>
            <input
              value={form.pickupAddress}
              onChange={(e) => setForm((f) => ({ ...f, pickupAddress: e.target.value }))}
            />
            <label>Dropoff (school / home / friend)</label>
            <input
              value={form.dropoffAddress}
              onChange={(e) => setForm((f) => ({ ...f, dropoffAddress: e.target.value }))}
            />
            <label>Tip for courier (cents)</label>
            <input
              type="number"
              min={0}
              value={form.tipCents}
              onChange={(e) => setForm((f) => ({ ...f, tipCents: e.target.value }))}
            />
            <label>Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Ring bell / leave with front office / text when here"
            />
            <p className="line" style={{ marginBottom: 12, color: 'var(--muted)' }}>
              Est. total:{' '}
              <strong style={{ color: 'var(--accent)' }}>
                {money(
                  orderProduct.priceCents * (Number(form.quantity) || 1) +
                    (Number(form.tipCents) || 0),
                )}
              </strong>
            </p>
            <div className="modal-actions">
              <button type="button" className="btn sm" onClick={() => setOrderProduct(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn primary sm"
                disabled={busy || !form.pickupAddress || !form.dropoffAddress}
                onClick={() => void placeOrder()}
              >
                Post order
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 20,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'var(--bg-elev)',
            border: '1px solid var(--border)',
            padding: '0.75rem 1.2rem',
            borderRadius: 12,
            zIndex: 50,
            boxShadow: '0 12px 40px rgba(0,0,0,0.4)',
          }}
        >
          {toast}
        </div>
      )}
    </div>
  )
}
