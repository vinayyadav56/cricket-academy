import { requireRole } from "@/lib/rbac";
import { viewableModules } from "@/lib/permissions-store";
import { MODULE_GROUPS } from "@/lib/permissions";
import { AdminShell } from "@/components/admin/shell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Admin panel is Super Admin only — coaches use their dedicated /coach portal.
  const user = await requireRole("SUPER_ADMIN");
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
