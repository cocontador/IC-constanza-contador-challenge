# Reglas del proyecto
- Backend: FastAPI, AsyncMongoClient de PyMongo, PyJWT, argon2-cffi. Prohibidas las librerías de autenticación.
- Frontend: Next.js 16 App Router, axios, TanStack Query, Tailwind.
- Toda consulta de documentos o subcontratistas usa scope_filter(user), combinado con $and.
- Todas las rutas de la API exigen sesión, salvo POST /api/auth/login y GET /api/health.
- Las fechas de vencimiento son texto YYYY-MM-DD. No usar new Date() sobre ellas.
- Código en inglés, interfaz en español de Chile.
- Sin scripts .sh de arranque. Archivos con fin de línea LF.