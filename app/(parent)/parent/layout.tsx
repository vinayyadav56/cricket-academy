import { requireRole } from "@/lib/rbac";
import { PortalShell } from "@/components/portal/shell";

const NAV = [
  { label: "My Children", href: "/parent" },
  { label: "Fees", href: "/parent/fees" },
  { label: "Announcements", href: "/parent/announcements" },
];

export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("PARENT", "SUPER_ADMIN");
  const brand = process.env.NEXT_PUBLIC_SITE_NAME || "Academy";
  return (
    <PortalShell nav={NAV} user={{ name: user.name, role: user.role }} brand={brand} accent="#2563eb">
      {children}
    </PortalShell>
  );
}
