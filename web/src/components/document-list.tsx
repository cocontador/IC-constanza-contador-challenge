"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api, errorMessage } from "@/lib/api";
import { readFilters } from "@/lib/filters";
import { formatDate, formatNumber, formatRut, formatType } from "@/lib/format";
import { DocumentFilters } from "./document-filters";
import { ReviewActions } from "./review-actions";
import { StatusBadge } from "./status-badge";

const pageButtonClass =
  "rounded-md border border-brand-blue bg-white px-4 py-2 font-bold text-brand-blue hover:bg-brand-blue hover:text-white disabled:pointer-events-none disabled:border-slate-300 disabled:text-slate-500";

export function DocumentList() {
  const router = useRouter();
  const params = useSearchParams();

  // Los filtros y la página viven en la URL: sobreviven al volver y al recargar.
  const filters = readFilters(params);
  const { page } = filters;

  function goToPage(target: number) {
    const next = new URLSearchParams(params);
    next.set("page", String(target));
    router.replace(`/?${next}`, { scroll: false });
  }

  const { data, error, isPlaceholderData } = useQuery({
    queryKey: ["documents", filters],
    queryFn: () => api.documents(filters),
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
    <section aria-label="Documentos" className="overflow-hidden rounded-lg bg-white shadow-sm">
      <div className="space-y-4 p-5">
        <h2 className="text-2xl font-black tracking-tight text-brand-blue">Documentos</h2>
        <DocumentFilters filters={filters} />
      </div>

      {error && (
        <p role="alert" className="p-5 text-red-800">
          {errorMessage(error)}
        </p>
      )}
      {!data && !error && <p className="p-5">Cargando documentos…</p>}
      {data?.total === 0 && (
        <p className="border-t border-slate-200 p-5">
          No hay documentos con estos filtros. Prueba con menos filtros o límpialos.
        </p>
      )}

      {data && data.total > 0 && (
        <>
          <div className={`overflow-x-auto ${isPlaceholderData ? "opacity-60" : ""}`}>
            <table className="w-full text-left text-sm">
              <thead className="border-y border-slate-300 text-slate-600">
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
                  <tr key={document.folio} className="border-b border-slate-200 hover:bg-blue-50/60">
                    <td className="px-5 py-3">
                      <Link
                        href={`/documents/${document.folio}?${params}`}
                        className="text-base font-extrabold text-brand-blue underline underline-offset-4"
                      >
                        {document.folio}
                      </Link>
                    </td>
                    <td className="px-3 py-3">{formatType(document.type)}</td>
                    <td className="px-3 py-3">
                      <p className="font-bold">{document.subcontractor.name}</p>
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
            className="flex flex-wrap items-center justify-between gap-4 p-5 text-sm"
          >
            <p>{formatNumber(data.total)} documentos</p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => goToPage(page - 1)}
                disabled={page <= 1}
                className={pageButtonClass}
              >
                Anterior
              </button>
              <span>
                Página {page} de {data.pages}
              </span>
              <button
                onClick={() => goToPage(page + 1)}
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
