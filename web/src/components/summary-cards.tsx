"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { api, errorMessage } from "@/lib/api";
import { formatNumber, formatRut } from "@/lib/format";

// Los pendientes van primero: son el trabajo por hacer.
const TILES = [
  { status: "pending", label: "Pendientes de revisión", mark: "bg-amber-500" },
  { status: "approved", label: "Aprobados", mark: "bg-green-600" },
  { status: "rejected", label: "Rechazados", mark: "bg-red-600" },
  { status: "expired", label: "Vencidos", mark: "bg-slate-500" },
] as const;

const tileClass =
  "block h-full rounded-lg border-2 bg-white px-4 py-3.5 shadow-sm hover:border-brand-blue";

export function SummaryCards() {
  const params = useSearchParams();
  const { data, error } = useQuery({ queryKey: ["summary"], queryFn: api.summary });

  if (error) {
    return (
      <p role="alert" className="font-semibold text-red-800">
        {errorMessage(error)}
      </p>
    );
  }

  const active = params.get("status");
  const top = data?.top_subcontractors ?? [];
  const highest = top[0]?.count ?? 1;

  return (
    <section aria-label="Resumen" className="space-y-5">
      {/* Cada tarjeta filtra el listado de abajo por ese estado. */}
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <li className="col-span-2 lg:col-span-1">
          <Link
            href="/"
            scroll={false}
            className="block rounded-lg border-2 border-brand-blue bg-brand-blue px-4 py-3.5 text-white shadow-sm hover:bg-brand-blue-dark"
          >
            <span className="block text-sm font-semibold">Total de documentos</span>
            <span className="block text-3xl font-black tracking-tight">
              {data ? formatNumber(data.total) : "…"}
            </span>
          </Link>
        </li>
        {TILES.map((tile) => (
          <li key={tile.status}>
            <Link
              href={`/?status=${tile.status}`}
              scroll={false}
              aria-current={active === tile.status ? "true" : undefined}
              className={`${tileClass} ${active === tile.status ? "border-brand-blue" : "border-transparent"}`}
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <span aria-hidden="true" className={`size-2 shrink-0 rotate-45 ${tile.mark}`} />
                {tile.label}
              </span>
              <span className="block text-3xl font-black tracking-tight">
                {data ? formatNumber(data.by_status[tile.status]) : "…"}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="rounded-lg bg-white p-5 shadow-sm">
        <h2 className="font-extrabold text-brand-blue">
          Subcontratistas con más documentos vencidos o rechazados
        </h2>
        <ol className="mt-4 grid gap-x-6 gap-y-4 text-sm lg:min-h-18 lg:grid-cols-5">
          {top.map((item) => (
            <li key={item.id} className="flex flex-col justify-between gap-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link
                    href={`/?subcontractor=${item.id}`}
                    scroll={false}
                    className="font-bold underline-offset-4 hover:text-brand-blue hover:underline"
                  >
                    {item.name}
                  </Link>
                  <p className="whitespace-nowrap text-slate-600">{formatRut(item.rut)}</p>
                </div>
                <strong className="text-lg leading-tight">{item.count}</strong>
              </div>
              <div className="h-1.5 bg-slate-100">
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
