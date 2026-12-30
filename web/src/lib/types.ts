export const STATUSES = ["pending", "approved", "rejected", "expired"] as const;

export const DOCUMENT_TYPES = [
  "F30",
  "F30-1",
  "employment_contract",
  "payslip",
  "mutual_certificate",
] as const;

export type Status = (typeof STATUSES)[number];
export type DocumentType = (typeof DOCUMENT_TYPES)[number];
export type ReviewStatus = "approved" | "rejected";

export interface User {
    email: string;
    name: string;
    role: string;
}

export interface Subcontractor {
    id: string;
    name: string;
    rut: string;
}

export interface ComplianceDocument {
    folio: number;
    type: string;
    due_date: string;
    status: Status;
    subcontractor: Subcontractor;
}

export interface DocumentPage {
    items: ComplianceDocument[];
    total: number;
    page: number;
    pages: number;
}

export interface Summary {
    total: number;
    pending: number;
  by_status: Record<Status, number>;
    top_subcontractors: (Subcontractor & { count: number })[];
}