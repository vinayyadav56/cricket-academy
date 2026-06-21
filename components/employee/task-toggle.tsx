"use client";

import { setTaskStatus } from "@/lib/actions/employees";

export function TaskStatusToggle({ taskId, status }: { taskId: string; status: string }) {
  return (
    <select
      value={status}
      onChange={(e) => setTaskStatus(taskId, e.target.value)}
      className="field w-auto py-1 text-xs"
    >
      <option value="TODO">To Do</option>
      <option value="IN_PROGRESS">In Progress</option>
      <option value="DONE">Done</option>
    </select>
  );
}
