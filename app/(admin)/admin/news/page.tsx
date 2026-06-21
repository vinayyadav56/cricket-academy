import Link from "next/link";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, LinkButton, StatusBadge } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "News" };

export default async function AdminNewsPage() {
  await requirePermission("news", "view");
  const academyId = await getAcademyId();
  const posts = await prisma.newsPost.findMany({ where: { academyId }, orderBy: { createdAt: "desc" } });

  return (
    <div>
      <PageHeader title="News & Highlights" subtitle={`${posts.length} posts`} action={<LinkButton href="/admin/news/new">+ New Post</LinkButton>} />
      {posts.length === 0 ? (
        <EmptyState title="No posts yet" action={<LinkButton href="/admin/news/new" size="sm">+ New Post</LinkButton>} />
      ) : (
        <Table>
          <THead><TR><TH>Title</TH><TH>Category</TH><TH>Status</TH><TH>Published</TH></TR></THead>
          <tbody>
            {posts.map((p) => (
              <TR key={p.id}>
                <TD><Link href={`/admin/news/${p.id}`} className="font-medium hover:text-primary">{p.title}</Link></TD>
                <TD>{p.category}</TD>
                <TD><StatusBadge status={p.status} /></TD>
                <TD>{p.publishedAt ? formatDate(p.publishedAt) : "—"}</TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
