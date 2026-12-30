# Control documental

App para llevar el control de los documentos de cumplimiento que los subcontratistas presentan a una empresa. Incluye autenticación y autorización construidas desde cero.

**Stack:** Next.js 16 y axios · FastAPI · MongoDB · Docker Compose

## Cómo levantarlo

Requisito: Docker con Compose. No hace falta crear un `.env`.

```bash
docker compose up --build
```

Cuando termine, abre http://localhost:3000. Necesita el puerto 3000 libre.

| Perfil | Correo | Contraseña | Qué ve |
| --- | --- | --- | --- |
| Admin | admin@challenge.ai | `MyChallenge2026$1` | Los 5.000 documentos |
| Revisor | revisor@challenge.ai | `MyChallenge2026$1` | Los documentos de 80 subcontratistas |

Para volver a los datos iniciales: `docker compose down -v` y levantar otra vez.

### Tests

```bash
docker compose --profile test run --rm --build api-tests
```

## Cómo está organizado

```text
api/                 FastAPI
  app/permissions.py   qué puede ver cada perfil
  app/search.py        filtros del listado
  app/security.py      contraseñas y JWT
  app/deps.py          valida la sesión en cada petición
  app/routes/          rutas por tema
  seed.py              datos de prueba
  tests/               tests de integración
web/                 Next.js
  src/app/             login, home y detalle
  src/components/      piezas de la interfaz
  src/lib/api.ts       llamadas a la API con axios
```

El navegador solo habla con Next, que reenvía `/api` a FastAPI. La API y MongoDB no se publican fuera de Docker.

## Decisiones técnicas

### Autenticación

- **Sesión en MongoDB además del JWT.** El token lleva el usuario y un identificador de sesión. Cada petición verifica la firma y también que la sesión siga activa. El logout la borra, así que el token deja de servir de inmediato aunque alguien lo haya copiado. El costo es una lectura indexada por petición.
- **Sin refresh token.** Como cada petición ya consulta la sesión, solo agregaría complejidad. La sesión dura 8 horas y MongoDB elimina las vencidas con un índice TTL.
- **Cookie `HttpOnly` y `SameSite=Lax`.** JavaScript no puede leer el token, a diferencia de `localStorage`, y otros sitios no pueden usarlo para enviar cambios.
- **Contraseñas con argon2.** Si el correo no existe, igual se verifica contra un hash falso, para no revelar qué cuentas existen por el tiempo de respuesta.

### Autorización

- **Un solo lugar decide el alcance:** `scope_filter`. Lo usan el listado, el detalle, el cambio de estado, el resumen y las opciones del filtro.
- **Los filtros se combinan con `$and`.** Así, un filtro por subcontratista nunca reemplaza al permiso.
- **Los filtros solo reducen lo visible.** Además de los dos pedidos, agregué búsqueda, tipo de documento y rango de vencimiento. El alcance del perfil va siempre primero, y un test compara lo que recibe cada perfil con distintas combinaciones.
- **El rol se lee de la base, no del token.** Un cambio de permisos se aplica en la petición siguiente.
- **Un documento ajeno responde 404, no 403.** No revela que existe.
- **Las rutas nacen protegidas.** La sesión se exige en el router, y un test recorre todas las rutas para comprobarlo.
- **Subconjunto del revisor:** los primeros 80 subcontratistas del seed, guardados en su usuario.

### Documentos

- **Vencido no se puede aprobar ni rechazar.** Es una interpretación mía: un documento vencido debe presentarse de nuevo. Aprobado y rechazado sí se pueden corregir entre sí.
- **Paginación en MongoDB**, ordenada por vencimiento y folio. El folio desempata, para que ninguna fila se repita entre páginas.
- **La fecha de vencimiento es texto `YYYY-MM-DD`.** Es un día, no un instante. Convertirla a `Date` mostraría el día anterior en Chile.

### Frontend

- **Filtros y página en la URL.** Se conservan al volver del detalle, al recargar y al compartir el enlace.
- **Al cambiar un estado se refrescan resumen, listado y detalle**, para que siempre coincidan.
- **`proxy.ts` solo mejora la navegación.** Redirige si no hay cookie, pero la seguridad está en la API.

## Qué decidí testear

Los tests corren contra una MongoDB real, en una base separada. Me concentré en sesiones y permisos, porque un error ahí deja entrar a quien no corresponde o muestra datos ajenos, y no se nota a simple vista.

- **Sesiones:** el logout revoca el token, no cierra otras sesiones, y se rechazan tokens alterados, vencidos o sin firma.
- **Permisos:** el revisor no ve ni modifica nada fuera de su alcance, con cualquier combinación de filtros.
- **Reglas:** aprobar actualiza el resumen, un vencido no cambia y las páginas no repiten filas.

No agregué tests de la interfaz: los errores visuales se detectan al usarla.

## Cómo trabajé con IA

Usé Claude durante todo el desarrollo, para avanzar más rápido y aprovechar mejor el plazo. Gran parte del código se generó con IA; mi trabajo fue definir qué se necesitaba, integrarlo, probarlo y decidir qué quedaba.

Mi forma de trabajar parte antes del código:

1. **Planificar.** Leer el problema completo y reconocer dónde es fácil equivocarse: la revocación de sesiones y los permisos en todas las consultas.
2. **Dividir en etapas.** Datos, sesiones, documentos y permisos, tests, interfaz y Docker.
3. **Definir criterios de aceptación.** Cada etapa tenía un resultado concreto que debía cumplirse antes de pasar a la siguiente.
4. **Convertir los criterios en tests.** Así la IA puede comprobar por sí misma si lo que hace es correcto, en vez de depender solo de mi revisión.
5. **Iterar y revisar.** Levantar cada etapa en mi equipo, comparar con el criterio y corregir.

Algunos criterios que usé:

| Etapa | Criterio de aceptación | Cómo se valida |
| --- | --- | --- |
| Datos | 5.000 documentos, 200 subcontratistas y 2 usuarios, sin duplicar al reiniciar | Salida del seed |
| Sesiones | Un token copiado antes del logout recibe 401 después | `test_sessions.py` |
| Permisos | El revisor nunca recibe un documento ajeno, ni en el total | `test_documents.py` |
| Interfaz | Al volver del detalle se conservan filtros y página | Prueba en el navegador |
| Entrega | Todo levanta con un solo comando | `docker compose up --build` |

En este proyecto validé primero cada etapa del backend a mano contra su criterio y luego dejé esos casos como tests. Desde ahí sirvieron de red de seguridad para lo que vino después, como los filtros adicionales.

`AGENTS.md` reúne las reglas que el código generado debía respetar. No todo salió bien a la primera: al integrar Docker, la imagen de la API quedó con la configuración del frontend. Lo detecté porque la construcción buscaba Node en vez de Python, y lo corregí separando ambos archivos.

## Qué dejé fuera y qué haría con más tiempo

- **Límite de intentos de login.** Es lo primero que agregaría antes de publicar la app.
- **Proceso diario que marque documentos como vencidos.** Hoy el estado viene del seed y no cambia solo cuando pasa la fecha.
- **Historial de cambios de estado.** Hoy se guarda solo quién hizo la última revisión y cuándo.
- **Tests de los flujos principales en el navegador** e integración continua en GitHub Actions.
- **HTTPS y secretos fuera del repositorio.** `compose.yaml` trae un secreto de desarrollo para que levante sin configuración; en producción se define con `JWT_SECRET` y `COOKIE_SECURE=true`.

## Créditos

Foto del login: Pexels, editada en Canva.
