import "server-only";
import { prisma } from "@/lib/db";

/** Append an immutable audit row. Never throws into the caller. */
export async function audit(opts: {
  academyId: string;
  actorId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  detail?: string | null;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        academyId: opts.academyId,
        actorId: opts.actorId ?? null,
        action: opts.action,
        entity: opts.entity,
        entityId: opts.entityId ?? null,
        detail: opts.detail ?? null,
      },
    });
  } catch (err) {
    console.error("[audit] failed", err);
  }
}
