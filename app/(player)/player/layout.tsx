import { requireRole } from "@/lib/rbac";
import { PortalShell } from "@/components/portal/shell";

const NAV = [
  { label: "Dashboard", href: "/player" },
  { label: "Stats", href: "/player/stats" },
  { label: "Matches", href: "/player/matches" },
  { label: "Attendance", href: "/player/attendance" },
  { label: "Feedback", href: "/player/feedback" },
  { label: "Fees", href: "/player/fees" },
  { label: "Achievements", href: "/player/achievements" },
];

export default async function PlayerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("PLAYER", "SUPER_ADMIN");
  const brand = process.env.NEXT_PUBLIC_SITE_NAME || "Academy";
  return (
    <PortalShell nav={NAV} user={{ name: user.name, role: user.role }} brand={brand} accent="#7c3aed">
      {children}
    </PortalShell>
  );
}
