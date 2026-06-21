import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionUser, homeForRole } from "@/lib/rbac";
import { LoginForm } from "@/components/auth/login-form";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect(homeForRole(user.role));

  const siteName = process.env.NEXT_PUBLIC_SITE_NAME || "Nextgen Cricket Academy";

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="hidden flex-col justify-between bg-brand-700 p-12 text-white lg:flex">
        <Link href="/" className="text-lg font-bold">
          🏏 {siteName}
        </Link>
        <div>
          <h1 className="text-4xl font-bold leading-tight">
            Run your cricket academy like a pro.
          </h1>
          <p className="mt-4 max-w-md text-brand-100">
            Players, coaching, digital scorecards, performance analytics, BCCI-style rankings,
            attendance, fees and your public website — all in one platform.
          </p>
        </div>
        <p className="text-sm text-brand-200">Players · Coaches · Parents · Employees</p>
      </div>

      {/* Form panel */}
      <div className="flex flex-col items-center justify-center bg-page p-8">
        <div className="mb-8 text-center lg:hidden">
          <Link href="/" className="text-xl font-bold text-brand-700">
            🏏 {siteName}
          </Link>
        </div>
        <h2 className="mb-1 text-2xl font-bold">Welcome back</h2>
        <p className="mb-6 text-sm text-muted">Sign in to your dashboard</p>
        <LoginForm />
        <Link href="/" className="mt-8 text-sm text-muted hover:text-primary">
          ← Back to website
        </Link>
      </div>
    </div>
  );
}
