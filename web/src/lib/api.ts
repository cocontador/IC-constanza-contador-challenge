import axios, { isAxiosError } from "axios";

import type {
    ComplianceDocument,
    DocumentPage,
    ReviewStatus,
    Status,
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

export interface DocumentFilters {
    status?: Status;
    subcontractor?: string;
    page: number;
}

export const api = {
    login: (email: string, password: string) =>
        http.post<User>("/auth/login", { email, password }).then((r) => r.data),
    logout: () => http.post("/auth/logout"),
    me: () => http.get<User>("/auth/me").then((r) => r.data),
    summary: () => http.get<Summary>("/summary").then((r) => r.data),
    subcontractors: () => http.get<Subcontractor[]>("/subcontractors").then((r) => r.data),
    documents: ({ status, subcontractor, page }: DocumentFilters) =>
        http
            .get<DocumentPage>("/documents", {
                params: { status, subcontractor_id: subcontractor, page },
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