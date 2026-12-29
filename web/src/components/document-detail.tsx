"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { api, errorMessage } from "@/lib/api";
import { formatDate, formatRut, formatType } from "@/lib/format";
import { ReviewActions } from "./review-actions";
import { StatusBadge } from "./status-badge";

export function DocumentDetail() {
    const { folio } = useParams<{ folio: string }>();
    // Son los mismos filtros del listado: "Volver" los devuelve tal como estaban.
    const params = useSearchParams();

    const { data: document, error } = useQuery({
        queryKey: ["document", folio],
        queryFn: () => api.document(folio),
    });

    return (
        <>
            <Link href={`/?${params}`} className="font-semibold text-brand-blue underline">
                ← Volver al listado
            </Link>

            <section className="mt-4 rounded-lg border border-slate-200 bg-white p-6">
                {error && (
                    <p role="alert" className="text-red-800">
                        {errorMessage(error)}
                    </p>
                )}
                {!document && !error && <p>Cargando documento…</p>}
                {document && (
                    <>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h1 className="text-2xl font-extrabold text-brand-blue">
                                Documento {document.folio}
                            </h1>
                            <StatusBadge status={document.status} />
                        </div>

                        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
                            <Field label="Tipo" value={formatType(document.type)} />
                            <Field label="Vencimiento" value={formatDate(document.due_date)} />
                            <Field label="Subcontratista" value={document.subcontractor.name} />
                            <Field label="RUT" value={formatRut(document.subcontractor.rut)} />
                        </dl>

                        <div className="mt-6 border-t border-slate-200 pt-5">
                            <ReviewActions document={document} />
                            {document.status === "expired" && (
                                <p className="mt-1 text-sm text-slate-600">
                                    Un documento vencido debe presentarse de nuevo.
                                </p>
                            )}
                        </div>
                    </>
                )}
            </section>
        </>
    );
}

function Field({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <dt className="text-sm text-slate-600">{label}</dt>
            <dd className="font-semibold">{value}</dd>
        </div>
    );
}