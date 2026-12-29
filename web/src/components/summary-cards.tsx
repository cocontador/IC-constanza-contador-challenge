"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";

import { api, errorMessage } from "@/lib/api";
import { formatNumber, formatRut } from "@/lib/format";

export function SummaryCards() {
  const { data, error } = useQuery({ queryKey: ["summary"], queryFn: api.summary });

  if (error) {
    return (
      <p role="alert" className="font-semibold text-red-800">
        {errorMessage(error)}
      </p>
    );
  }

  const top = data?.top_subcontractors ?? [];
  const highest = top[0]?.count ?? 1;

  return (
    <section
      aria-label="Resumen"
      className="grid gap-x-12 gap-y-8 bg-white p-6 shadow-sm lg:grid-cols-[1fr_1.5fr] lg:p-8"
    >
      <div className="flex flex-col justify-between gap-6">
        <div>
          <h2 className="font-bold">Pendientes de revisión</h2>
          <p className="mt-1 text-7xl leading-none font-black tracking-tighter text-brand-blue">
            {data ? formatNumber(data.pending) : "…"}
          </p>
          <Link
            href="/?status=pending"
            scroll={false}
            className="mt-4 inline-block bg-brand-blue px-4 py-2.5 font-extrabold text-white hover:bg-brand-blue-dark"
          >
            Revisar pendientes
          </Link>
        </div>
        <div className="flex items-baseline justify-between gap-4 border-t border-slate-200 pt-4">
          <h2 className="font-bold">Total de documentos</h2>
          <p className="text-2xl font-black text-brand-blue">
            {data ? formatNumber(data.total) : "…"}
          </p>
        </div>
      </div>

      <div>
        <h2 className="font-bold">Subcontratistas con más documentos vencidos o rechazados</h2>
        <ol className="mt-4 min-h-56 space-y-3 text-sm">
          {top.map((item) => (
            <li key={item.id}>
              <div className="flex items-baseline justify-between gap-4">
                <span>
                  <strong>{item.name}</strong>{" "}
                  <span className="whitespace-nowrap text-slate-600">{formatRut(item.rut)}</span>
                </span>
                <strong className="text-base">{item.count}</strong>
              </div>
              <div className="mt-1.5 h-1.5 bg-slate-100">
                <div
                  className="h-full bg-brand-orange"
                  style={{ width: `${(item.count / highest) * 100}%` }}
                />
              </div>
            </li>
          ))}
          {data && top.length === 0 && <li>No hay documentos con problemas.</li>}
        </ol>
      </div>
    </section>
  );
}
