"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import type { DocumentFilters as Filters } from "@/lib/filters";
import { formatType, STATUS_LABELS } from "@/lib/format";
import { DOCUMENT_TYPES, STATUSES } from "@/lib/types";

const labelClass = "block text-sm font-bold";
const fieldClass =
  "mt-1.5 block h-11 w-full rounded-md border border-slate-400 bg-white px-3 font-normal focus:border-brand-blue";

const toDraft = (filters: Filters) => ({
  q: filters.q ?? "",
  status: filters.status ?? "",
  type: filters.type ?? "",
  subcontractor: filters.subcontractor ?? "",
  from: filters.from ?? "",
  to: filters.to ?? "",
});

export function DocumentFilters({ filters }: { filters: Filters }) {
  const router = useRouter();
  const { data: subcontractors } = useQuery({
    queryKey: ["subcontractors"],
    queryFn: api.subcontractors,
  });

  const applied = toDraft(filters);
  const appliedKey = JSON.stringify(applied);
  const [draft, setDraft] = useState(applied);
  const [lastKey, setLastKey] = useState(appliedKey);

  // Si la URL cambia por fuera (una tarjeta del resumen, "atrás"), el formulario la sigue.
  if (appliedKey !== lastKey) {
    setLastKey(appliedKey);
    setDraft(applied);
  }

  const update = (key: keyof typeof draft) => (event: { target: { value: string } }) =>
    setDraft({ ...draft, [key]: event.target.value });

  function apply() {
    // No incluye la página: un filtro nuevo siempre parte desde la primera.
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(draft)) {
      if (value.trim()) next.set(key, value.trim());
    }
    router.replace(`/?${next}`, { scroll: false });
  }

  const isEmpty = [...Object.values(draft), ...Object.values(applied)].every((value) => !value);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        apply();
      }}
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12"
    >
      <label className={`${labelClass} sm:col-span-2 lg:col-span-6`}>
        Buscar
        <input
          type="search"
          maxLength={100}
          placeholder="Folio, subcontratista o RUT"
          value={draft.q}
          onChange={update("q")}
          className={`${fieldClass} placeholder:text-slate-500`}
        />
      </label>

      <label className={`${labelClass} lg:col-span-3`}>
        Estado
        <select value={draft.status} onChange={update("status")} className={fieldClass}>
          <option value="">Todos</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {STATUS_LABELS[value]}
            </option>
          ))}
        </select>
      </label>

      <label className={`${labelClass} lg:col-span-3`}>
        Tipo de documento
        <select value={draft.type} onChange={update("type")} className={fieldClass}>
          <option value="">Todos</option>
          {DOCUMENT_TYPES.map((value) => (
            <option key={value} value={value}>
              {formatType(value)}
            </option>
          ))}
        </select>
      </label>

      <label className={`${labelClass} sm:col-span-2 lg:col-span-4`}>
        Subcontratista
        <select value={draft.subcontractor} onChange={update("subcontractor")} className={fieldClass}>
          <option value="">Todos</option>
          {subcontractors?.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>

      <label className={`${labelClass} lg:col-span-2`}>
        Vence desde
        <input
          type="date"
          max={draft.to || "9999-12-31"}
          value={draft.from}
          onChange={update("from")}
          className={fieldClass}
        />
      </label>

      <label className={`${labelClass} lg:col-span-2`}>
        Vence hasta
        <input
          type="date"
          min={draft.from || undefined}
          max="9999-12-31"
          value={draft.to}
          onChange={update("to")}
          className={fieldClass}
        />
      </label>

      <div className="flex items-end gap-3 sm:col-span-2 lg:col-span-4 lg:justify-end">
        <button
          type="submit"
          className="h-11 rounded-md bg-brand-blue px-6 font-extrabold text-white hover:bg-brand-blue-dark"
        >
          Aplicar
        </button>
        <button
          type="button"
          onClick={() => {
            setDraft(toDraft({ page: 1 }));
            router.replace("/", { scroll: false });
          }}
          disabled={isEmpty}
          className="h-11 rounded-md border border-brand-blue bg-white px-4 font-bold text-brand-blue hover:bg-brand-blue hover:text-white disabled:pointer-events-none disabled:border-slate-300 disabled:text-slate-500"
        >
          Limpiar filtros
        </button>
      </div>
    </form>
  );
}
