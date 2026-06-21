# This is NOT the Next.js you know

This project uses **Next.js 16.2.7** and **React 19**. These have breaking changes vs. older training data — APIs, conventions, and file structure may differ. Read the relevant guide in `node_modules/next/dist/docs/` before writing code, and heed deprecation notices.

## Key conventions in this repo

- **Single Next.js full-stack app** (App Router + server actions). No separate backend.
- **Prisma 6** (pinned). Postgres only. `lib/db.ts` exports the singleton `prisma`.
- **Auth:** NextAuth v5 (JWT, Credentials + bcrypt). Guards in `lib/rbac.ts`.
- **RBAC:** static defaults in `lib/permissions.ts`, DB-backed overrides via `RolePermission` (`lib/permissions-store.ts`). Never persist permissions to the filesystem (Vercel FS is ephemeral).
- **Money** is stored as integer **paise**; format with helpers in `lib/utils.ts`.
- **Drivers** (storage / notify / payments) are env-swappable; code calls the abstraction, never a provider directly.
- Every mutating server action: **guard → Zod-validate → mutate → auditLog → revalidatePath**.
- `@react-pdf/renderer` and `xlsx` routes must set `export const runtime = "nodejs"`.
