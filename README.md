# 🏏 Cricket Academy Management Platform

A SaaS-grade platform to run a cricket academy end-to-end — players, coaching, digital scorecards, performance analytics, BCCI-style rankings, automatic monthly awards, attendance, fees, a public website/CMS, events, gallery and news — with role-based dashboards for **Super Admin, Coach, Parent, Player and Employee**.

Built as a single **Next.js 16** full-stack app (App Router + server actions), **Prisma 6 + PostgreSQL**, **NextAuth v5 (JWT)**, **Tailwind CSS 4**, Recharts, `@react-pdf/renderer` and `xlsx`. Deploys to **Vercel** with **Neon** Postgres.

## Features

- **5 roles, RBAC** — DB-backed permission matrix editable from the admin panel (`/admin/roles`).
- **Players** — full onboarding (personal/parent/cricket/physical), documents, career stats.
- **Coaches, Parents (multi-child), Teams (age groups + squads), Employees** (tasks, leaves, salary).
- **Matches & live scoring** — ball-by-ball console, digital scorecards, auto stats.
- **Analytics** (Recharts), **customizable ranking engine**, **automatic monthly awards**.
- **Attendance** (per-team grid), **Fees** (packages, invoices, PDF receipts, online/mock payments).
- **Public website + CMS** — home, about, programs, teams, rankings, awards, events (+registration), gallery, news, contact (inquiry form), custom pages.
- **Reports** — Excel/CSV exports + PDF invoices & certificates.
- **Notifications** — in-app bell; swappable email/SMS/WhatsApp drivers (log stubs by default).
- **Audit log** on every mutation.

## Tech stack

Next.js 16 · React 19 · TypeScript · Tailwind 4 · Prisma 6 · PostgreSQL · NextAuth v5 · Zod · Recharts · @react-pdf/renderer · xlsx.

## Local development

```bash
npm install
cp .env.example .env          # set DATABASE_URL / DIRECT_URL to a local Postgres
npm run db:migrate            # apply migrations
npm run db:seed               # seed a demo academy + all 5 logins + matches/fees/CMS
npm run dev                   # http://localhost:3000
```

### Demo logins (password `Demo@1234`)

| Role | Email |
|------|-------|
| Super Admin | `superadmin@academy.test` |
| Coach | `coach@academy.test` |
| Parent | `parent@academy.test` |
| Player | `player@academy.test` |
| Employee | `employee@academy.test` |

## Deployment (Vercel + Neon)

1. Create a **Neon** Postgres project; copy the **pooled** connection string to `DATABASE_URL` and the **direct** string to `DIRECT_URL`.
2. Import the GitHub repo into **Vercel**. The build runs `prisma migrate deploy && next build` (see `vercel-build`).
3. Set env vars (Production + Preview): `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET` (`openssl rand -base64 32`), `AUTH_URL`, `AUTH_TRUST_HOST=true`, `ALLOW_PASSWORD_LOGIN=true`, `NEXT_PUBLIC_SITE_NAME`, `CRON_SECRET`, plus the driver vars (`STORAGE_DRIVER`, `EMAIL_DRIVER`, `SMS_DRIVER`, `WHATSAPP_DRIVER`, `PAYMENTS_DRIVER`).
4. After first deploy, seed Neon once: `DATABASE_URL=… DIRECT_URL=… npm run db:seed`.
5. A daily Vercel Cron (`/api/cron/daily`) sends fee reminders and, on the 1st, generates invoices + monthly awards.

### Swappable drivers

Storage (`mock`/`local`/`cloudinary`), notifications (`log`/`resend`/`twilio`/`meta`) and payments (`mock`/`razorpay`) are selected via env vars — plug in real keys later with no code changes.
