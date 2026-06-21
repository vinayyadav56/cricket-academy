"use client";

import { Trash2 } from "lucide-react";

/** Confirm + submit a bound server action. Pass the action via the form's action. */
export function DeleteButton({
  action,
  label = "Delete",
  confirmText = "Are you sure? This cannot be undone.",
  iconOnly,
}: {
  action: () => Promise<void>;
  label?: string;
  confirmText?: string;
  iconOnly?: boolean;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(confirmText)) e.preventDefault();
      }}
    >
      <button
        type="submit"
        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50 dark:hover:bg-red-900/30"
        title={label}
      >
        <Trash2 size={15} />
        {!iconOnly && label}
      </button>
    </form>
  );
}
