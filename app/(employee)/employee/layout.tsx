import { requireRole } from "@/lib/rbac";
import { PortalShell } from "@/components/portal/shell";

const NAV = [
  { label: "Dashboard", href: "/employee" },
  { label: "Tasks", href: "/employee/tasks" },
  { label: "Leaves", href: "/employee/leaves" },
  { label: "Attendance", href: "/employee/attendance" },
];

export default async function EmployeeLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("EMPLOYEE", "SUPER_ADMIN");
  const brand = process.env.NEXT_PUBLIC_SITE_NAME || "Academy";
  return (
    <PortalShell nav={NAV} user={{ name: user.name, role: user.role }} brand={brand} accent="#d97706">
      {children}
    </PortalShell>
  );
}
