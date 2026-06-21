import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionUser, homeForRole } from "@/lib/rbac";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata = { title: "Create a Parent Account" };

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user) redirect(homeForRole(user.role));
  const siteName = process.env.NEXT_PUBLIC_SITE_NAME || "Nextgen Cricket Academy";

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-brand-700 p-12 text-white lg:flex">
        <Link href="/" className="text-lg font-bold">🏏 {siteName}</Link>
        <div>
          <h1 className="text-4xl font-bold leading-tight">Follow your child&rsquo;s cricket journey.</h1>
          <p className="mt-4 max-w-md text-brand-100">
            Create a free parent account to track performance, attendance, rankings, coach feedback and fees — all in one place.
          </p>
        </div>
        <p className="text-sm text-brand-200">Secure child linking via OTP verification.</p>
      </div>

      <div className="flex flex-col items-center justify-center bg-page p-8">
        <h2 className="mb-1 text-2xl font-bold">Create your account</h2>
        <p className="mb-6 text-sm text-muted">Parents &amp; guardians</p>
        <RegisterForm />
        <Link href="/" className="mt-8 text-sm text-muted hover:text-primary">← Back to website</Link>
      </div>
    </div>
  );
}
