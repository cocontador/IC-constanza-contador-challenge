"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";

import { api, errorMessage } from "@/lib/api";
import background from "./fondo.png";

const inputClass =
    "mt-1 w-full rounded-md border border-slate-400 bg-white px-3 py-2 font-normal focus:border-brand-blue";

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const login = useMutation({
        mutationFn: () => api.login(email, password),
        onSuccess: () => router.replace("/"),
    });

    return (

        <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-brand-peach p-4">
            <Image src={background} alt="" fill unoptimized className="object-cover" />

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    login.mutate();
                }}
                className="relative w-full max-w-sm rounded-lg border-t-4 border-brand-orange bg-white p-8 shadow-2xl"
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

                <label htmlFor="password" className="mt-4 block text-sm font-semibold">
                    Contraseña
                </label>
                <div className="relative">
                    <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        className={`${inputClass} pr-24`}
                    />
                    <button
                        type="button"
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2 bottom-1 rounded px-2 py-1.5 text-sm font-bold text-brand-blue hover:underline"
                    >
                        {showPassword ? "Ocultar" : "Mostrar"}
                    </button>
                </div>

                {login.isError && (
                    <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">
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
