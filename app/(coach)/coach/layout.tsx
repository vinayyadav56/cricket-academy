import { requireRole } from "@/lib/rbac";
import { PortalShell } from "@/components/portal/shell";

// Self-contained coach portal — coaching tasks only, no admin chrome.
const NAV = [
  { label: "Dashboard", href: "/coach" },
  { label: "Teams", href: "/coach/teams" },
  { label: "Attendance", href: "/coach/attendance" },
  { label: "Matches", href: "/coach/matches" },
  { label: "Players", href: "/coach/players" },
  { label: "Rankings", href: "/coach/rankings" },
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
