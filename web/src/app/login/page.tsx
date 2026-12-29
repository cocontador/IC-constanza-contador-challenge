"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";

import { api, errorMessage } from "@/lib/api";

const inputClass =
    "mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 focus:border-brand-blue";

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const login = useMutation({
        mutationFn: () => api.login(email, password),
        onSuccess: () => router.replace("/"),
    });

    return (
        <main className="grid min-h-dvh place-items-center bg-brand-peach p-4">
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    login.mutate();
                }}
                className="w-full max-w-sm rounded-lg border-t-4 border-brand-orange bg-white p-8 shadow-sm"
            >
                <h1 className="text-2xl font-extrabold text-brand-blue">Control documental</h1>
                <p className="mt-1 text-sm text-slate-600">
                    Documentos de cumplimiento de subcontratistas
                </p>

                <label className="mt-6 block text-sm font-semibold">
                    Correo
                    <input
                        type="email"
                        autoComplete="username"
                        required
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        className={inputClass}
                    />
                </label>

                <label className="mt-4 block text-sm font-semibold">
                    Contraseña
                    <input
                        type="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        className={inputClass}
                    />
                </label>

                {login.isError && (
                    <p role="alert" className="mt-4 text-sm font-semibold text-red-800">
                        {errorMessage(login.error)}
                    </p>
                )}

                <button
                    type="submit"
                    disabled={login.isPending || login.isSuccess}
                    className="mt-6 w-full rounded-md bg-brand-blue px-4 py-2.5 font-bold text-white hover:bg-brand-blue-dark disabled:opacity-60"
                >
                    {login.isPending || login.isSuccess ? "Ingresando…" : "Iniciar sesión"}
                </button>
            </form>
        </main>
    );
}