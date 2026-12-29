"use client";

import { useQuery } from "@tanstack/react-query";

import { api, errorMessage } from "@/lib/api";
import { formatNumber, formatRut } from "@/lib/format";

const cardClass = "rounded-lg border border-slate-200 bg-white p-5";

export function SummaryCards() {
    const { data, error } = useQuery({ queryKey: ["summary"], queryFn: api.summary });

    if (error) {
        return (
            <p role="alert" className="text-red-800">
                {errorMessage(error)}
            </p>
        );
    }

    return (
        <section aria-label="Resumen" className="grid gap-4 md:grid-cols-4">
            <div className={cardClass}>
                <h2 className="text-sm font-semibold text-slate-600">Total de documentos</h2>
                <p className="mt-2 text-4xl font-extrabold text-brand-blue">
                    {data ? formatNumber(data.total) : "…"}
                </p>
            </div>
            <div className={cardClass}>
                <h2 className="text-sm font-semibold text-slate-600">Pendientes de revisión</h2>
                <p className="mt-2 text-4xl font-extrabold text-brand-blue">
                    {data ? formatNumber(data.pending) : "…"}
                </p>
            </div>
            <div className={`${cardClass} md:col-span-2`}>
                <h2 className="text-sm font-semibold text-slate-600">
                    Subcontratistas con más documentos vencidos o rechazados
                </h2>
                <ol className="mt-2 min-h-32 text-sm">
                    {data?.top_subcontractors.map((item) => (
                        <li key={item.id} className="flex justify-between gap-4 py-0.5">
                            <span>
                                {item.name} <span className="text-slate-600">{formatRut(item.rut)}</span>
                            </span>
                            <strong>{item.count}</strong>
                        </li>
                    ))}
                    {data?.top_subcontractors.length === 0 && <li>No hay documentos con problemas.</li>}
                </ol>
            </div>
        </section>
    );
}