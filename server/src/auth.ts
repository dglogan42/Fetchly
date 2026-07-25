import type { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import type { User } from './db.js'

const JWT_SECRET = process.env.FETCHLY_JWT_SECRET || 'fetchly-dev-secret-change-me'

export interface AuthPayload {
  sub: string
  email: string
  name: string
}

export interface AuthedRequest extends Request {
  user?: AuthPayload
}

export function signToken(user: User): string {
  return jwt.sign(
    { sub: user.id, email: user.email, name: user.name } satisfies AuthPayload,
    JWT_SECRET,
    { expiresIn: '14d' },
  )
}

export function verifyToken(token: string): AuthPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as AuthPayload
  } catch {
    return null
  }
}

export function authRequired(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization
  const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined
  if (!token) {
    res.status(401).json({ error: 'Sign in with your email to continue' })
    return
  }
  const payload = verifyToken(token)
  if (!payload) {
    res.status(401).json({ error: 'Session expired — sign in again' })
    return
  }
  req.user = payload
  next()
}
