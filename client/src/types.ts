export type Role = 'customer' | 'courier' | 'both'
export type Transport = 'walk' | 'bike' | 'scooter' | 'skateboard'
export type OrderStatus = 'open' | 'claimed' | 'picked_up' | 'delivered' | 'cancelled'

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

export interface OrderDetails {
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
  product: Product | null
  customer: { id: string; name: string; neighborhood?: string } | null
  courier: {
    id: string
    name: string
    transport?: Transport
    school?: string
  } | null
}

export interface Policy {
  noDriversLicense: boolean
  allowedTransport: string[]
  maxPackageLbs: number
  ageBand: string
  banned: string[]
}
