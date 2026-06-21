import { requirePermission } from "@/lib/rbac";
import { PageHeader } from "@/components/ui";
import { PlayerForm } from "@/components/players/player-form";
import { createPlayer } from "@/lib/actions/players";

export const metadata = { title: "New Player" };

export default async function NewPlayerPage() {
  await requirePermission("players", "create");
  return (
    <div className="max-w-4xl">
      <PageHeader title="New Player" subtitle="Onboard a new player to the academy" />
      <PlayerForm action={createPlayer} submitLabel="Create Player" />
    </div>
  );
}
