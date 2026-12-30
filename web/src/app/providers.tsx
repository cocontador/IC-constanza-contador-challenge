"use client";

import { useState } from "react";
import { isAxiosError } from "axios";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { ToastProvider } from "@/components/toast";

export function Providers({ children }: { children: React.ReactNode }) {
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        // Reintenta fallas de red o del servidor, no respuestas como 401 o 404.
                        retry: (count, error) =>
                            count < 2 && !(isAxiosError(error) && error.response && error.response.status < 500),
                    },
                },
            }),
    );

    return (
        <QueryClientProvider client={queryClient}>
            <ToastProvider>{children}</ToastProvider>
        </QueryClientProvider>
    );
}