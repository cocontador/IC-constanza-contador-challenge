"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api, errorMessage } from "@/lib/api";
import type { ComplianceDocument, ReviewStatus } from "@/lib/types";

const ACTIONS: { status: ReviewStatus; label: string; className: string }[] = [
    {
        status: "approved",
        label: "Aprobar",
        className: "border-green-700 text-green-800 hover:bg-green-50",
    },
    {
        status: "rejected",
        label: "Rechazar",
        className: "border-red-700 text-red-800 hover:bg-red-50",
    },
];

/** Se usa igual en el listado y en el detalle. */
export function ReviewActions({ document }: { document: ComplianceDocument }) {
    const queryClient = useQueryClient();
    const review = useMutation({
        mutationFn: (status: ReviewStatus) => api.review(document.folio, status),
        // Al devolver la promesa, los botones siguen bloqueados hasta que todo se actualiza:
        // resumen, listado y detalle.
        onSettled: () => queryClient.invalidateQueries(),
    });

    if (document.status === "expired") {
        return <span className="text-sm text-slate-600">Sin acciones</span>;
    }

    return (
        <div>
            <div className="flex gap-2">
                {ACTIONS.filter((action) => action.status !== document.status).map((action) => (
                    <button
                        key={action.status}
                        onClick={() => review.mutate(action.status)}
                        disabled={review.isPending}
                        aria-label={`${action.label} documento ${document.folio}`}
                        className={`rounded-md border px-3 py-1 text-sm font-semibold disabled:opacity-50 ${action.className}`}
                    >
                        {action.label}
                    </button>
                ))}
            </div>
            {review.isError && (
                <p role="alert" className="mt-1 text-sm text-red-800">
                    {errorMessage(review.error)}
                </p>
            )}
        </div>
    );
}