import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card } from "@/components/ui";
import { NewsForm } from "@/components/content/news-form";
import { createNews } from "@/lib/actions/content";

export const metadata = { title: "New Post" };

export default async function NewNewsPage() {
  await requirePermission("news", "create");
  return (
    <div className="max-w-2xl">
      <PageHeader title="New Post" />
      <Card><NewsForm action={createNews} submitLabel="Create Post" /></Card>
    </div>
  );
}
