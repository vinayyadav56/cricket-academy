import { notFound } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, Badge, EmptyState } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { updateLeadFields, addLeadNote } from "@/lib/actions/leads";
import { formatDateTime } from "@/lib/utils";

const SOURCE_LABELS: Record<string, string> = { WEBSITE_CONTACT: "Contact Form", JOIN_ACADEMY: "Join Academy", FREE_TRIAL: "Free Trial", EVENT: "Event", REFERRAL: "Referral", WALK_IN: "Walk-in", OTHER: "Other" };
const STATUSES = ["NEW", "CONTACTED", "INTERESTED", "JOINED", "REJECTED"];

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("inquiries", "view");
  const academyId = await getAcademyId();
  const { id } = await params;

  const [lead, users] = await Promise.all([
    prisma.inquiry.findFirst({ where: { id, academyId }, include: { leadNotes: { orderBy: { createdAt: "desc" } } } }),
    prisma.user.findMany({ where: { academyId, role: { in: ["SUPER_ADMIN", "EMPLOYEE", "COACH"] } }, select: { id: true, name: true } }),
  ]);
  if (!lead) notFound();
  const authorName = (aid: string | null) => (aid ? users.find((u) => u.id === aid)?.name ?? "Staff" : "Staff");

  return (
    <div className="max-w-3xl">
      <PageHeader title={lead.name} subtitle={`${lead.phone}${lead.email ? ` · ${lead.email}` : ""}`} action={<Badge tone="blue">{SOURCE_LABELS[lead.source] ?? lead.source}</Badge>} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle>Message</SectionTitle>
          <p className="text-sm text-muted">{lead.subject ? <strong className="text-[var(--text)]">{lead.subject}: </strong> : ""}{lead.message}</p>
          <p className="mt-3 text-xs text-muted">Received {formatDateTime(lead.createdAt)}</p>

          <SectionTitle><span className="mt-6 block">Manage</span></SectionTitle>
          <form action={updateLeadFields.bind(null, id)} className="space-y-3">
            <div><label className="lbl">Status</label><select name="status" defaultValue={STATUSES.includes(lead.status) ? lead.status : "NEW"} className="field">{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
            <div><label className="lbl">Interested Program</label><input name="interestedProgram" defaultValue={lead.interestedProgram ?? ""} className="field" /></div>
            <div><label className="lbl">Assign To</label><select name="assignedToId" defaultValue={lead.assignedToId ?? ""} className="field"><option value="">Unassigned</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
            <SubmitButton>Save</SubmitButton>
          </form>
        </Card>

        <Card>
          <SectionTitle>Notes</SectionTitle>
          <form action={addLeadNote.bind(null, id)} className="space-y-2">
            <textarea name="body" rows={2} className="field" placeholder="Add an internal note…" required />
            <SubmitButton>Add Note</SubmitButton>
          </form>
          <div className="mt-4 space-y-2">
            {lead.leadNotes.length === 0 ? <EmptyState title="No notes yet" /> : lead.leadNotes.map((n) => (
              <div key={n.id} className="rounded-lg border border-line p-2 text-sm">
                <p>{n.body}</p>
                <p className="mt-1 text-xs text-muted">{authorName(n.authorId)} · {formatDateTime(n.createdAt)}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
