import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, EmptyState, Badge } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { DeleteButton } from "@/components/delete-button";
import { createVideo, deleteVideo } from "@/lib/actions/marketing";

export const metadata = { title: "Featured Videos" };

export default async function VideosPage() {
  await requirePermission("videos", "view");
  const academyId = await getAcademyId();
  const items = await prisma.featuredVideo.findMany({ where: { academyId }, orderBy: { sortOrder: "asc" } });

  return (
    <div>
      <PageHeader title="Featured Videos" subtitle={`${items.length} videos`} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          {items.length === 0 ? <EmptyState title="No videos yet" hint="Add YouTube highlights, training clips and tips." /> : items.map((v) => (
            <Card key={v.id}>
              <div className="flex items-center justify-between gap-3">
                <div><p className="font-medium">{v.title}</p><p className="text-xs text-muted">{v.youtubeUrl}</p>{v.category && <Badge tone="blue">{v.category}</Badge>}</div>
                <DeleteButton action={deleteVideo.bind(null, v.id)} iconOnly />
              </div>
            </Card>
          ))}
        </div>
        <Card>
          <SectionTitle>New Video</SectionTitle>
          <form action={createVideo} className="space-y-3">
            <div><label className="lbl">Title</label><input name="title" required className="field" /></div>
            <div><label className="lbl">YouTube URL</label><input name="youtubeUrl" required className="field" placeholder="https://youtube.com/watch?v=…" /></div>
            <div><label className="lbl">Category</label><select name="category" className="field"><option value="">—</option><option>HIGHLIGHTS</option><option>TRAINING</option><option>TIPS</option></select></div>
            <SubmitButton>Add Video</SubmitButton>
          </form>
        </Card>
      </div>
    </div>
  );
}
