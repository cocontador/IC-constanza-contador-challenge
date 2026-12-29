"use client";

import { useMutation, useQuery } from "@tanstack/react-query";

import { api, errorMessage, goToLogin } from "@/lib/api";
import { formatRole } from "@/lib/format";

export function Header() {
    const { data: user } = useQuery({ queryKey: ["me"], queryFn: api.me });
    // Solo sale si el servidor confirmó que la sesión quedó cerrada.
    const logout = useMutation({ mutationFn: api.logout, onSuccess: goToLogin });

    return (
        <header className="border-t-4 border-brand-orange bg-white shadow-sm">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
                <p className="text-lg font-extrabold text-brand-blue">Control documental</p>
                <div className="flex items-center gap-4 text-sm">
                    {user && (
                        <div className="text-right">
                            <p className="font-bold">
                                {formatRole(user.role)}
                            </p>
                            <p className="text-slate-600">{user.email}</p>
                        </div>
                    )}
                    <button
                        onClick={() => logout.mutate()}
                        disabled={logout.isPending || logout.isSuccess}
                        className="rounded-md border border-slate-300 px-3 py-1.5 font-semibold hover:bg-slate-100 disabled:opacity-60"
                    >
                        Cerrar sesión
                    </button>
                </div>
                {logout.isError && (
                    <p role="alert" className="w-full text-right text-sm text-red-800">
                        {errorMessage(logout.error)}
                    </p>
                )}
            </div>
        </header>
    );
}