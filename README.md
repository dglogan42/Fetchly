# Fetchly

**Student neighborhood delivery** for middle school and high school students.

Sign up with **email only**. Couriers deliver by **walk, bike, scooter, or skateboard**. **No driver’s license required.**

![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![Node](https://img.shields.io/badge/Express-SQLite-339933?logo=nodedotjs&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

---

## Who it’s for

| Role | What they do |
|------|----------------|
| **Customers** | Order light, student-safe products (snacks, lunch rescue, PE gear, books…) |
| **Couriers** | Claim open runs near school / neighborhood and deliver without a car |
| **Both** | Same account can order *and* deliver |

Authentication is **email + password only**. There is no ID upload, no license check, and no motor-vehicle mode.

---

## Features

- **Email-only accounts** — register / login with JWT sessions  
- **Product catalog** — light packages (≤ ~5 lb), student-safe categories  
- **Place orders** — pickup, dropoff, tip, and notes  
- **Courier job board** — claim → pick up → deliver  
- **My runs** — track orders you placed or are delivering  
- **Profile** — school, grade, neighborhood, transport (walk / bike / scooter / skateboard)  
- **Community policy** — banned goods and no-car rules exposed by the API  

---

## Quick start

### Requirements

- **Node.js** 20+ (22 recommended)  
- **npm** 10+  

### Install & run

```bash
cd fetchly
npm install
npm install --prefix client
npm run dev
```

| Service | URL |
|---------|-----|
| **Web app** | http://localhost:5175 |
| **API** | http://localhost:4100 |

### Demo accounts

Password for all: **`fetchly`**

| Email | Role |
|-------|------|
| `student@fetchly.local` | Order & deliver |
| `courier@fetchly.local` | Deliver only |
| `order@fetchly.local` | Order only |

---

## Safety & scope

Fetchly is a **demo / educational product**, not a regulated courier or marketplace.

- Designed for **light packages** and **non-car** transport only  
- **Not for** alcohol, tobacco, vapes, prescriptions, or anything that needs a vehicle  
- Schools and families should apply their own rules for minors earning money or leaving campus  
- No real payment processor is integrated  

Use at your own risk; authors accept no liability for real-world delivery decisions.

---

## Environment

Copy `.env.example` if needed:

| Variable | Default | Purpose |
|----------|---------|---------|
| `PORT` | `4100` | API port |
| `FETCHLY_JWT_SECRET` | dev secret | JWT signing key |
| `FETCHLY_DB` | `./data/fetchly.sqlite` | SQLite path |

Never commit real secrets. `.env` files are gitignored.

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | API + Vite client together |
| `npm run dev:server` | API only (`:4100`) |
| `npm run dev:client` | Client only (`:5175`, proxies `/api`) |
| `npm run build` | Production client build |
| `npm start` | API production start |
| `npm run install:all` | Install root + client deps |

---

## Project layout

```
fetchly/
├── client/                 # React + TypeScript + Vite SPA
│   └── src/
│       ├── App.tsx
│       ├── api.ts
│       └── types.ts
├── server/src/
│   ├── index.ts            # Express routes
│   ├── db.ts               # SQLite schema, seed, queries
│   └── auth.ts             # JWT helpers
├── data/                   # SQLite DB (created at runtime, gitignored)
├── .env.example
├── LICENSE
├── package.json
└── README.md
```

---

## API overview

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `GET` | `/api/health` | — | Health check |
| `POST` | `/api/auth/register` | — | Email signup |
| `POST` | `/api/auth/login` | — | Login |
| `GET` | `/api/auth/me` | ✓ | Current user |
| `PATCH` | `/api/auth/profile` | ✓ | School / transport / role |
| `GET` | `/api/products` | — | Catalog + policy |
| `POST` | `/api/orders` | ✓ | Create order |
| `GET` | `/api/orders/mine` | ✓ | My orders |
| `GET` | `/api/orders/open` | ✓ | Claimable jobs |
| `POST` | `/api/orders/:id/claim` | ✓ | Claim as courier |
| `POST` | `/api/orders/:id/picked-up` | ✓ | Mark picked up |
| `POST` | `/api/orders/:id/delivered` | ✓ | Mark delivered |
| `POST` | `/api/orders/:id/cancel` | ✓ | Cancel (customer) |

---

## Stack

| Layer | Tech |
|-------|------|
| Frontend | React 19, TypeScript, Vite, lucide-react |
| Backend | Express 5, better-sqlite3, bcryptjs, JWT |
| Auth | Email + password · `Authorization: Bearer <token>` |

SQLite data is stored in `data/fetchly.sqlite` (gitignored; seeded on first run).

---

## License

This project is licensed under the [MIT License](LICENSE).

---

## Contributing

1. Fork and create a feature branch.  
2. Keep secrets out of the repo (use `.env.example` only).  
3. Run `npm run build` before opening a PR.  
4. Do not commit real student data or production credentials.  
