import axios, { isAxiosError } from "axios";

import type { DocumentFilters } from "./filters";
import type {
    ComplianceDocument,
    DocumentPage,
    ReviewStatus,
    Subcontractor,
    Summary,
    User,
} from "./types";

const http = axios.create({ baseURL: "/api" });

/** Recarga completa a propósito: borra de la memoria los datos del usuario anterior. */
export function goToLogin() {
    window.location.replace("/login");
}

http.interceptors.response.use(undefined, (error) => {
    const isLogin = error.config?.url === "/auth/login";
    if (error.response?.status === 401 && !isLogin) goToLogin();
    return Promise.reject(error);
});

export const api = {
    login: (email: string, password: string) =>
        http.post<User>("/auth/login", { email, password }).then((r) => r.data),
    logout: () => http.post("/auth/logout"),
    me: () => http.get<User>("/auth/me").then((r) => r.data),
    summary: () => http.get<Summary>("/summary").then((r) => r.data),
    subcontractors: () => http.get<Subcontractor[]>("/subcontractors").then((r) => r.data),
    documents: ({ q, status, type, subcontractor, from, to, page }: DocumentFilters) =>
    http
      .get<DocumentPage>("/documents", {
        // axios omite los que vienen sin valor.
        params: {
          q,
          status,
          type,
          subcontractor_id: subcontractor,
          due_from: from,
          due_to: to,
          page,
        },
      })
      .then((r) => r.data),
  document: (folio: string) =>
        http.get<ComplianceDocument>(`/documents/${encodeURIComponent(folio)}`).then((r) => r.data),
    review: (folio: number, status: ReviewStatus) =>
        http
            .patch<ComplianceDocument>(`/documents/${folio}/status`, { status })
            .then((r) => r.data),
};

/** Mensaje para mostrar: el de la API si lo hay, o uno general. */
export function errorMessage(error: unknown) {
    if (isAxiosError(error)) {
        const detail: unknown = error.response?.data?.detail;
        if (typeof detail === "string") return detail;
        if (error.response?.status === 422) return "Los datos enviados no son válidos.";
    }
    return "No pudimos conectar con el servidor. Intenta de nuevo.";
}