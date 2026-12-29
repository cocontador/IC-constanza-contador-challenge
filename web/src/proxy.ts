import { NextResponse, type NextRequest } from "next/server";

//evita mostrar pantallas vacías a quien no inició sesión.
//La seguridad real está en la API, que valida la sesión en cada petición.
export function proxy(request: NextRequest) {
    if (request.cookies.has("session")) return NextResponse.next();
    return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  // Todo pasa por aquí, salvo el login, la API y los archivos estáticos.
    matcher: ["/((?!login|api|_next|favicon.ico).*)"],
};