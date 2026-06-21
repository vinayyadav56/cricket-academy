import { notFound } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle } from "@/components/ui";
import { DeleteButton } from "@/components/delete-button";
import { ParentForm } from "@/components/staff/parent-form";
import { ChildLinker } from "@/components/parents/child-linker";
import { updateParent, deleteParent } from "@/lib/actions/parents";

export default async function ParentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("parents", "view");
  const academyId = await getAcademyId();
  const { id } = await params;

  const parent = await prisma.parent.findFirst({
    where: { id, academyId },
    include: {
      user: { select: { name: true, email: true } },
      children: { include: { player: { select: { firstName: true, lastName: true, photoUrl: true, registrationNo: true } } } },
    },
  });
  if (!parent) notFound();

  const linkedIds = new Set(parent.children.map((c) => c.playerId));
  const available = await prisma.player.findMany({
    where: { academyId, id: { notIn: [...linkedIds] } },
    select: { id: true, firstName: true, lastName: true, registrationNo: true },
    orderBy: { firstName: "asc" },
  });

  return (
    <div className="max-w-2xl">
      <PageHeader title={parent.user.name} subtitle="Parent profile" action={<DeleteButton action={deleteParent.bind(null, id)} />} />
      <Card>
        <ParentForm action={updateParent.bind(null, id)} parent={parent} submitLabel="Update Parent" />
      </Card>
      <div className="mt-6">
        <Card>
          <SectionTitle>Children</SectionTitle>
          <ChildLinker parentId={id} links={parent.children} available={available} />
        </Card>
      </div>
    </div>
  );
}
