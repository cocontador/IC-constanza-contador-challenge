"use client";

import { useMutation, useQuery } from "@tanstack/react-query";

import { api, errorMessage, goToLogin } from "@/lib/api";
import { formatRole } from "@/lib/format";
import { Brand } from "./brand";

export function Header() {
  const { data: user } = useQuery({ queryKey: ["me"], queryFn: api.me });
  // Solo sale si el servidor confirmó que la sesión quedó cerrada.
  const logout = useMutation({ mutationFn: api.logout, onSuccess: goToLogin });

  return (
    <header className="bg-blueprint text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4">
        <Brand />
        <div className="flex items-center gap-5 text-sm">
          {user && (
            <div className="sm:text-right">
              <p className="font-extrabold">{formatRole(user.role)}</p>
              <p className="text-blue-100">{user.email}</p>
            </div>
          )}
          <button
            onClick={() => logout.mutate()}
            disabled={logout.isPending || logout.isSuccess}
            className="rounded-md border border-white/50 px-3.5 py-2 font-bold hover:bg-white hover:text-brand-blue disabled:opacity-60"
          >
            Cerrar sesión
          </button>
        </div>
        {logout.isError && (
          <p role="alert" className="w-full text-sm font-bold sm:text-right">
            {errorMessage(logout.error)}
          </p>
        )}
      </div>
    </header>
  );
}
