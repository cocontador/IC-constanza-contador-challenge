import { STATUS_LABELS } from "@/lib/format";
import type { Status } from "@/lib/types";

const COLORS: Record<Status, string> = {
    pending: "bg-amber-100 text-amber-800",
    approved: "bg-green-100 text-green-800",
    rejected: "bg-red-100 text-red-800",
    expired: "bg-slate-200 text-slate-700",
};

export function StatusBadge({ status }: { status: Status }) {
    return (
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${COLORS[status]}`}>
            {STATUS_LABELS[status]}
        </span>
    );
}