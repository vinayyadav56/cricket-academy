import { notFound } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card } from "@/components/ui";
import { DeleteButton } from "@/components/delete-button";
import { NewsForm } from "@/components/content/news-form";
import { updateNews, deleteNews } from "@/lib/actions/content";

export default async function EditNewsPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("news", "view");
  const academyId = await getAcademyId();
  const { id } = await params;
  const post = await prisma.newsPost.findFirst({ where: { id, academyId } });
  if (!post) notFound();

  return (
    <div className="max-w-2xl">
      <PageHeader title="Edit Post" action={<DeleteButton action={deleteNews.bind(null, id)} />} />
      <Card><NewsForm action={updateNews.bind(null, id)} post={post} submitLabel="Update Post" /></Card>
    </div>
  );
}
