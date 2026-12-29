import type { Status } from "./types";

export const STATUS_LABELS: Record<Status, string> = {
    pending: "Pendiente",
    approved: "Aprobado",
    rejected: "Rechazado",
    expired: "Vencido",
};

const TYPE_LABELS: Record<string, string> = {
    employment_contract: "Contrato de trabajo",
    payslip: "Liquidación de sueldo",
    mutual_certificate: "Certificado de mutual",
};

const ROLE_LABELS: Record<string, string> = {
    admin: "Administrador",
    reviewer: "Revisor",
};

export const formatType = (type: string) => TYPE_LABELS[type] ?? type;
export const formatRole = (role: string) => ROLE_LABELS[role] ?? role;
export const formatNumber = (value: number) => value.toLocaleString("es-CL");

// Separa el texto en vez de usar new Date(): en Chile mostraría el día anterior.
export const formatDate = (date: string) => date.split("-").reverse().join("-");

// 76123456-0 -> 76.123.456-0
export function formatRut(rut: string) {
    const [number, digit] = rut.split("-");
    return `${number.replace(/\B(?=(\d{3})+$)/g, ".")}-${digit}`;
}