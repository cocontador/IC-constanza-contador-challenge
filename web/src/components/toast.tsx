"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

const VISIBLE_MS = 5000;

type Tone = "success" | "danger";
type Toast = { id: number; message: string; tone: Tone };

const ToastContext = createContext<(message: string, tone: Tone) => void>(() => { });

export const useToast = () => useContext(ToastContext);

/**
 * Vive fuera del listado a propósito: al aprobar un documento, su fila puede
 * desaparecer por el filtro activo y el mensaje se perdería con ella.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toast, setToast] = useState<Toast | null>(null);

    const show = useCallback(
        (message: string, tone: Tone) =>
            setToast((current) => ({ id: (current?.id ?? 0) + 1, message, tone })),
        [],
    );

    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => setToast(null), VISIBLE_MS);
        return () => clearTimeout(timer);
    }, [toast]);

    return (
        <ToastContext.Provider value={show}>
            {children}
            {/* role="status": los lectores de pantalla anuncian el mensaje. */}
            <div role="status" className="fixed inset-x-4 bottom-4 z-50 sm:left-auto sm:w-96">
                {toast && (
                    <div
                        key={toast.id}
                        className={`flex items-center justify-between gap-4 rounded-lg px-4 py-3.5 font-bold text-white shadow-xl ${toast.tone === "success" ? "bg-green-800" : "bg-red-800"
                            }`}
                    >
                        <p>{toast.message}</p>
                        <button
                            onClick={() => setToast(null)}
                            className="rounded px-2 py-1 text-sm underline underline-offset-4"
                        >
                            Cerrar
                        </button>
                    </div>
                )}
            </div>
        </ToastContext.Provider>
    );
}