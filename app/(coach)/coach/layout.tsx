import { requireRole } from "@/lib/rbac";
import { PortalShell } from "@/components/portal/shell";

// Coaches work inside the admin panel (their permission matrix limits what they
// see). The dashboard is their landing page; the rest deep-link into /admin.
const NAV = [
  { label: "Dashboard", href: "/coach" },
  { label: "Teams", href: "/admin/teams" },
  { label: "Attendance", href: "/admin/attendance" },
  { label: "Matches", href: "/admin/matches" },
  { label: "Players", href: "/admin/players" },
  { label: "Rankings", href: "/admin/rankings" },
];

export default async function CoachLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("COACH", "SUPER_ADMIN");
  const brand = process.env.NEXT_PUBLIC_SITE_NAME || "Academy";
  return (
    <PortalShell nav={NAV} user={{ name: user.name, role: user.role }} brand={brand} accent="#0d9488">
      {children}
    </PortalShell>
  );
}
