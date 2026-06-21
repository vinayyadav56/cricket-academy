"use client";

import { useState, useTransition } from "react";
import { savePermission, resetRolePerms } from "@/lib/actions/roles";
import { ACTIONS, MODULES, type Action, type ModuleKey, type PermissionMatrix, type RoleKey } from "@/lib/permissions";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";

const EDITABLE_ROLES: RoleKey[] = ["COACH", "PARENT", "PLAYER", "EMPLOYEE"];

export function RolesEditor({ matrix }: { matrix: Record<string, PermissionMatrix> }) {
  const [role, setRole] = useState<RoleKey>("COACH");
  const [, start] = useTransition();
  const grants = matrix[role] ?? {};

  function has(module: ModuleKey, action: Action) {
    const g = grants[module];
    return g === "*" || (Array.isArray(g) && g.includes(action));
  }

  function toggle(module: ModuleKey, action: Action) {
    const current = grants[module];
    const set = new Set<Action>(current === "*" ? [...ACTIONS] : Array.isArray(current) ? current : []);
    if (set.has(action)) set.delete(action);
    else set.add(action);
    start(() => { savePermission(role, module, [...set]); });
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {EDITABLE_ROLES.map((r) => (
          <button key={r} onClick={() => setRole(r)} className={cn("rounded-lg px-3 py-1.5 text-sm font-medium", role === r ? "bg-primary text-primary-fg" : "bg-surface-2")}>
            {r.replace(/_/g, " ")}
          </button>
        ))}
        <div className="ml-auto">
          <Button variant="outline" size="sm" onClick={() => start(() => { resetRolePerms(role); })}>Reset to defaults</Button>
        </div>
      </div>

      <p className="mb-3 text-xs text-muted">SUPER_ADMIN always has full access. Changes save instantly.</p>

      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full text-sm">
          <thead className="border-b border-line bg-surface-2 text-xs uppercase text-muted">
            <tr>
              <th className="px-4 py-2 text-left">Module</th>
              {ACTIONS.map((a) => <th key={a} className="px-2 py-2 text-center">{a}</th>)}
            </tr>
          </thead>
          <tbody>
            {MODULES.map((m) => (
              <tr key={m.key} className="border-b border-line last:border-0">
                <td className="px-4 py-2 font-medium">{m.label}</td>
                {ACTIONS.map((a) => (
                  <td key={a} className="px-2 py-2 text-center">
                    <input type="checkbox" checked={has(m.key, a)} onChange={() => toggle(m.key, a)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
