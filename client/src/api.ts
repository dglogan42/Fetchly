import type { OrderDetails, Policy, Product, Role, Transport, User } from './types'

const TOKEN_KEY = 'fetchly-token'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

async function json<T>(url: string, init?: RequestInit): Promise<T> {
  const token = getToken()
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as { error?: string }).error || res.statusText)
  }
  return res.json() as Promise<T>
}

export const api = {
  register: (body: {
    email: string
    password: string
    name: string
    role?: Role
    school?: string
    grade?: string
    transport?: Transport
    neighborhood?: string
  }) =>
    json<{ token: string; user: User; message?: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  login: (email: string, password: string) =>
    json<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => json<{ user: User }>('/api/auth/me'),
  updateProfile: (body: Partial<User>) =>
    json<{ user: User }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  products: () => json<{ products: Product[]; policy: Policy }>('/api/products'),
  createOrder: (body: {
    productId: string
    quantity: number
    pickupAddress: string
    dropoffAddress: string
    notes?: string
    tipCents?: number
  }) =>
    json<{ order: OrderDetails }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  myOrders: () => json<{ orders: OrderDetails[] }>('/api/orders/mine'),
  openOrders: () => json<{ orders: OrderDetails[] }>('/api/orders/open'),
  claim: (id: string) =>
    json<{ order: OrderDetails }>(`/api/orders/${id}/claim`, { method: 'POST' }),
  pickedUp: (id: string) =>
    json<{ order: OrderDetails }>(`/api/orders/${id}/picked-up`, { method: 'POST' }),
  delivered: (id: string) =>
    json<{ order: OrderDetails }>(`/api/orders/${id}/delivered`, { method: 'POST' }),
  cancel: (id: string) =>
    json<{ order: OrderDetails }>(`/api/orders/${id}/cancel`, { method: 'POST' }),
}

export function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}
