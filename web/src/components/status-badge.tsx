import { STATUS_LABELS } from "@/lib/format";
import type { Status } from "@/lib/types";

const COLORS: Record<Status, { text: string; mark: string }> = {
  pending: { text: "bg-amber-100 text-amber-900", mark: "bg-amber-500" },
  approved: { text: "bg-green-100 text-green-900", mark: "bg-green-600" },
  rejected: { text: "bg-red-100 text-red-900", mark: "bg-red-600" },
  expired: { text: "bg-slate-200 text-slate-800", mark: "bg-slate-500" },
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-md px-2.5 py-1 text-xs font-extrabold ${COLORS[status].text}`}
    >
      <span aria-hidden="true" className={`size-2 rotate-45 ${COLORS[status].mark}`} />
      {STATUS_LABELS[status]}
    </span>
  );
}
