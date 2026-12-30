import { DOCUMENT_TYPES, STATUSES, type DocumentType, type Status } from "./types";

export interface DocumentFilters {
  q?: string;
  status?: Status;
  type?: DocumentType;
  subcontractor?: string;
  from?: string;
  to?: string;
  page: number;
}

const isDate = (value: string | null) => (value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined);

/** Lee los filtros desde la URL e ignora los valores que no son válidos. */
export function readFilters(params: URLSearchParams): DocumentFilters {
  const page = Number(params.get("page"));
  return {
    q: params.get("q") || undefined,
    status: STATUSES.find((value) => value === params.get("status")),
    type: DOCUMENT_TYPES.find((value) => value === params.get("type")),
    subcontractor: params.get("subcontractor") || undefined,
    from: isDate(params.get("from")),
    to: isDate(params.get("to")),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}
