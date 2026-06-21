import { Card, Badge, EmptyState } from "@/components/ui";
import { DeleteButton } from "@/components/delete-button";
import { deleteEvaluation } from "@/lib/actions/evaluations";
import { formatDate } from "@/lib/utils";

export type EvalItem = {
  id: string;
  kind: string;
  battingRating: number | null;
  bowlingRating: number | null;
  fieldingRating: number | null;
  fitnessRating: number | null;
  notes: string | null;
  visibleToParent?: boolean;
  createdAt: Date;
  coach?: { user: { name: string } } | null;
};

function Rating({ label, value }: { label: string; value: number | null }) {
  if (value == null) return null;
  return <span className="rounded bg-surface-2 px-2 py-0.5 text-xs">{label} {value}/10</span>;
}

export function EvaluationList({ items, playerId }: { items: EvalItem[]; playerId?: string }) {
  if (items.length === 0) return <EmptyState title="No coach feedback yet" hint="Feedback from coaches will appear here." />;
  return (
    <div className="space-y-3">
      {items.map((e) => (
        <Card key={e.id}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <Badge tone="purple">{e.kind}</Badge>
              {e.visibleToParent === false && <Badge tone="gray">Private</Badge>}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted">{formatDate(e.createdAt)}</span>
              {playerId && <DeleteButton action={deleteEvaluation.bind(null, e.id, playerId)} iconOnly confirmText="Delete this feedback?" />}
            </div>
          </div>
          {e.notes && <p className="mt-2 text-sm">{e.notes}</p>}
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Rating label="Bat" value={e.battingRating} />
            <Rating label="Bowl" value={e.bowlingRating} />
            <Rating label="Field" value={e.fieldingRating} />
            <Rating label="Fit" value={e.fitnessRating} />
          </div>
          {e.coach && <p className="mt-2 text-xs text-muted">— {e.coach.user.name}</p>}
        </Card>
      ))}
    </div>
  );
}
