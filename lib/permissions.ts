// Static RBAC defaults (pure module, importable on client & server).
// Editable overrides live in the RolePermission table (see permissions-store.ts).

export const ROLES = ["SUPER_ADMIN", "COACH", "PARENT", "PLAYER", "EMPLOYEE"] as const;
export type RoleKey = (typeof ROLES)[number];

export const ACTIONS = ["view", "create", "edit", "delete", "export", "import", "score"] as const;
export type Action = (typeof ACTIONS)[number];

export type ModuleKey =
  | "dashboard"
  | "players"
  | "coaches"
  | "parents"
  | "teams"
  | "employees"
  | "matches"
  | "analytics"
  | "rankings"
  | "awards"
  | "attendance"
  | "packages"
  | "fees"
  | "payments"
  | "scholarships"
  | "evaluations"
  | "cms"
  | "banners"
  | "events"
  | "inquiries"
  | "gallery"
  | "news"
  | "announcements"
  | "testimonials"
  | "sponsors"
  | "videos"
  | "facilities"
  | "achievements"
  | "media"
  | "users"
  | "roles"
  | "settings"
  | "audit"
  | "reports";

export type ModuleDef = { key: ModuleKey; label: string; href: string; group: string };

/** Admin-panel modules, grouped for the sidebar. Order matters for display. */
export const MODULES: ModuleDef[] = [
  { key: "dashboard", label: "Dashboard", href: "/admin", group: "Overview" },
  { key: "players", label: "Players", href: "/admin/players", group: "People" },
  { key: "coaches", label: "Coaches", href: "/admin/coaches", group: "People" },
  { key: "parents", label: "Parents", href: "/admin/parents", group: "People" },
  { key: "teams", label: "Teams", href: "/admin/teams", group: "People" },
  { key: "employees", label: "Employees", href: "/admin/employees", group: "People" },
  { key: "matches", label: "Matches", href: "/admin/matches", group: "Cricket" },
  { key: "analytics", label: "Analytics", href: "/admin/analytics", group: "Cricket" },
  { key: "rankings", label: "Rankings", href: "/admin/rankings", group: "Cricket" },
  { key: "awards", label: "Awards", href: "/admin/awards", group: "Cricket" },
  { key: "attendance", label: "Attendance", href: "/admin/attendance", group: "Operations" },
  { key: "packages", label: "Packages", href: "/admin/packages", group: "Finance" },
  { key: "fees", label: "Fees & Invoices", href: "/admin/fees", group: "Finance" },
  { key: "payments", label: "Payments & Ledger", href: "/admin/payments", group: "Finance" },
  { key: "scholarships", label: "Discounts & Scholarships", href: "/admin/scholarships", group: "Finance" },
  { key: "cms", label: "Pages", href: "/admin/cms", group: "Website" },
  { key: "banners", label: "Banners", href: "/admin/banners", group: "Website" },
  { key: "events", label: "Events", href: "/admin/events", group: "Website" },
  { key: "inquiries", label: "Inquiries", href: "/admin/inquiries", group: "Website" },
  { key: "gallery", label: "Gallery", href: "/admin/gallery", group: "Website" },
  { key: "news", label: "News & Blog", href: "/admin/news", group: "Website" },
  { key: "announcements", label: "Announcements", href: "/admin/announcements", group: "Website" },
  { key: "testimonials", label: "Testimonials", href: "/admin/testimonials", group: "Website" },
  { key: "sponsors", label: "Sponsors", href: "/admin/sponsors", group: "Website" },
  { key: "videos", label: "Videos", href: "/admin/videos", group: "Website" },
  { key: "facilities", label: "Facilities", href: "/admin/facilities", group: "Website" },
  { key: "achievements", label: "Achievements", href: "/admin/achievements", group: "Website" },
  { key: "media", label: "Media", href: "/admin/media", group: "Website" },
  { key: "reports", label: "Reports", href: "/admin/reports", group: "System" },
  { key: "users", label: "Users", href: "/admin/users", group: "System" },
  { key: "roles", label: "Roles & Permissions", href: "/admin/roles", group: "System" },
  { key: "settings", label: "Settings", href: "/admin/settings", group: "System" },
  { key: "audit", label: "Audit Log", href: "/admin/audit", group: "System" },
];

export const MODULE_GROUPS = ["Overview", "People", "Cricket", "Operations", "Finance", "Website", "System"];

type Grant = "*" | Action[];
export type PermissionMatrix = Partial<Record<ModuleKey, Grant>>;

/** Fixed default grants per role. SUPER_ADMIN is handled as a wildcard in can(). */
export const DEFAULT_PERMISSIONS: Record<RoleKey, PermissionMatrix> = {
  SUPER_ADMIN: {}, // wildcard — see can()
  COACH: {
    dashboard: ["view"],
    players: ["view", "edit", "export"],
    teams: ["view", "create", "edit", "delete"],
    matches: ["view", "create", "edit", "score"],
    analytics: ["view"],
    rankings: ["view", "create", "edit"],
    awards: ["view", "create"],
    evaluations: ["view", "create", "edit"],
    attendance: ["view", "create", "edit"],
    events: ["view"],
  },
  PARENT: {
    dashboard: ["view"],
    fees: ["view"],
    payments: ["view", "create"],
    announcements: ["view"],
    news: ["view"],
    events: ["view"],
  },
  PLAYER: {
    dashboard: ["view"],
    analytics: ["view"],
    rankings: ["view"],
    awards: ["view"],
    attendance: ["view"],
    fees: ["view"],
    news: ["view"],
    events: ["view"],
  },
  EMPLOYEE: {
    dashboard: ["view"],
    attendance: ["view"],
  },
};

/** Pure check against the static defaults (no DB). */
export function can(role: string, module: ModuleKey, action: Action, matrix?: PermissionMatrix): boolean {
  if (role === "SUPER_ADMIN") return true;
  const grants = matrix ?? DEFAULT_PERMISSIONS[role as RoleKey];
  if (!grants) return false;
  const grant = grants[module];
  if (!grant) return false;
  return grant === "*" || grant.includes(action);
}
