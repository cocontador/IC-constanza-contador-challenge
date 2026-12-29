"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api, errorMessage } from "@/lib/api";
import { formatDate, formatNumber, formatRut, formatType, STATUS_LABELS } from "@/lib/format";
import { STATUSES } from "@/lib/types";
import { ReviewActions } from "./review-actions";
import { StatusBadge } from "./status-badge";

const selectClass = "mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2";
const pageButtonClass =
    "rounded-md border border-slate-300 bg-white px-3 py-1.5 font-semibold hover:bg-slate-100 disabled:opacity-50";

export function DocumentList() {
    const router = useRouter();
    const params = useSearchParams();

    // Los filtros y la página viven en la URL: sobreviven al volver y al recargar.
    const status = STATUSES.find((value) => value === params.get("status"));
    const subcontractor = params.get("subcontractor") ?? undefined;
    const pageParam = Number(params.get("page"));
    const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;

    function updateUrl(changes: Record<string, string>) {
        const next = new URLSearchParams(params);
        for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value);
            else next.delete(key);
        }
        router.replace(`/?${next}`, { scroll: false });
    }

    // Cambiar un filtro vuelve a la página 1: la actual podría ya no existir.
    const changeFilter = (key: string, value: string) => updateUrl({ [key]: value, page: "" });

    const { data: subcontractors } = useQuery({
        queryKey: ["subcontractors"],
        queryFn: api.subcontractors,
    });
    const { data, error, isPlaceholderData } = useQuery({
        queryKey: ["documents", { status, subcontractor, page }],
        queryFn: () => api.documents({ status, subcontractor, page }),
        // Mantiene la tabla visible mientras llega la página siguiente.
        placeholderData: keepPreviousData,
    });

    // Si al aprobar se vacía la última página, retrocede a la última que existe.
    const lastPage = data && !isPlaceholderData ? data.pages : undefined;
    useEffect(() => {
        if (lastPage && page > lastPage) {
            const next = new URLSearchParams(params);
            next.set("page", String(lastPage));
            router.replace(`/?${next}`, { scroll: false });
        }
    }, [lastPage, page, params, router]);

    return (
        <section aria-label="Documentos" className="rounded-lg border border-slate-200 bg-white">
            <div className="flex flex-wrap items-end gap-4 border-b border-slate-200 p-5">
                <h2 className="mr-auto text-xl font-extrabold text-brand-blue">Documentos</h2>
                <label className="text-sm font-semibold">
                    Estado
                    <select
                        value={status ?? ""}
                        onChange={(event) => changeFilter("status", event.target.value)}
                        className={selectClass}
                    >
                        <option value="">Todos</option>
                        {STATUSES.map((value) => (
                            <option key={value} value={value}>
                                {STATUS_LABELS[value]}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="text-sm font-semibold">
                    Subcontratista
                    <select
                        value={subcontractor ?? ""}
                        onChange={(event) => changeFilter("subcontractor", event.target.value)}
                        className={selectClass}
                    >
                        <option value="">Todos</option>
                        {subcontractors?.map((item) => (
                            <option key={item.id} value={item.id}>
                                {item.name}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            {error && (
                <p role="alert" className="p-5 text-red-800">
                    {errorMessage(error)}
                </p>
            )}
            {!data && !error && <p className="p-5">Cargando documentos…</p>}
            {data?.total === 0 && <p className="p-5">No hay documentos con estos filtros.</p>}

            {data && data.total > 0 && (
                <>
                    <div className={`overflow-x-auto ${isPlaceholderData ? "opacity-60" : ""}`}>
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-100">
                                <tr>
                                    <th className="px-5 py-3">Folio</th>
                                    <th className="px-3 py-3">Tipo</th>
                                    <th className="px-3 py-3">Subcontratista</th>
                                    <th className="px-3 py-3">Vencimiento</th>
                                    <th className="px-3 py-3">Estado</th>
                                    <th className="px-5 py-3">Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.items.map((document) => (
                                    <tr key={document.folio} className="border-t border-slate-200">
                                        <td className="px-5 py-3">
                                            <Link
                                                href={`/documents/${document.folio}?${params}`}
                                                className="font-bold text-brand-blue underline"
                                            >
                                                {document.folio}
                                            </Link>
                                        </td>
                                        <td className="px-3 py-3">{formatType(document.type)}</td>
                                        <td className="px-3 py-3">
                                            <p className="font-semibold">{document.subcontractor.name}</p>
                                            <p className="whitespace-nowrap text-slate-600">
                                                {formatRut(document.subcontractor.rut)}
                                            </p>
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-3">{formatDate(document.due_date)}</td>
                                        <td className="px-3 py-3">
                                            <StatusBadge status={document.status} />
                                        </td>
                                        <td className="px-5 py-3">
                                            <ReviewActions document={document} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <nav
                        aria-label="Paginación"
                        className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 p-5 text-sm"
                    >
                        <p>{formatNumber(data.total)} documentos</p>
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => updateUrl({ page: String(page - 1) })}
                                disabled={page <= 1}
                                className={pageButtonClass}
                            >
                                Anterior
                            </button>
                            <span>
                                Página {page} de {data.pages}
                            </span>
                            <button
                                onClick={() => updateUrl({ page: String(page + 1) })}
                                disabled={isPlaceholderData || page >= data.pages}
                                className={pageButtonClass}
                            >
                                Siguiente
                            </button>
                        </div>
                    </nav>
                </>
            )}
        </section>
    );
}