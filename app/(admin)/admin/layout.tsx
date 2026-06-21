import { requireRole } from "@/lib/rbac";
import { viewableModules } from "@/lib/permissions-store";
import { MODULE_GROUPS } from "@/lib/permissions";
import { AdminShell } from "@/components/admin/shell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Coaches may enter the admin panel too (their permission matrix limits what
  // they see); other roles are redirected to their own dashboards.
  const user = await requireRole("SUPER_ADMIN", "COACH");
  const modules = await viewableModules(user.academyId, user.role);
  const brand = process.env.NEXT_PUBLIC_SITE_NAME || "Academy";

  return (
    <AdminShell
      modules={modules}
      groups={MODULE_GROUPS}
      user={{ name: user.name, role: user.role }}
      brand={brand}
    >
      {children}
    </AdminShell>
  );
}
