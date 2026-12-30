"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api, errorMessage } from "@/lib/api";
import type { ComplianceDocument, ReviewStatus } from "@/lib/types";
import { useToast } from "./toast";

const ACTIONS: { status: ReviewStatus; label: string; className: string }[] = [
  {
    status: "approved",
    label: "Aprobar",
    className: "border-green-700 text-green-800 hover:bg-green-700 hover:text-white",
  },
  {
    status: "rejected",
    label: "Rechazar",
    className: "border-red-700 text-red-800 hover:bg-red-700 hover:text-white",
  },
];

/** Se usa igual en el listado y en el detalle. */
export function ReviewActions({ document }: { document: ComplianceDocument }) {
  const queryClient = useQueryClient();
  const showToast = useToast();
  const review = useMutation({
    mutationFn: (status: ReviewStatus) => api.review(document.folio, status),
    // Al devolver la promesa, los botones siguen bloqueados hasta que todo se actualiza:
    // resumen, listado y detalle.
        // Confirma con lo que respondió el servidor, no con lo que se pidió.
    onSuccess: ({ folio, status }) =>
      status === "approved"
        ? showToast(`El documento ${folio} fue aprobado.`, "success")
        : showToast(`El documento ${folio} fue rechazado.`, "danger"),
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
            className={`rounded-md border bg-white px-3 py-1.5 text-sm font-bold disabled:pointer-events-none disabled:opacity-50 ${action.className}`}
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
