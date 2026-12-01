# Servicios Docker

La aplicación queda dividida en cinco contenedores:

- `frontend`: web React/Vite en el puerto 5173.
- `api`: cursos, pagos, inscripciones, quizzes y certificados en el puerto 3000.
- `autenticacion`: registro e inicio de sesión.
- `favoritos`: lista persistente de cursos guardados.
- `qr`: genera imágenes QR mediante el proveedor QuickChart que ya utilizaba la web.

PostgreSQL sigue siendo externo y compartido por los servicios que lo necesitan. El microservicio de favoritos crea `course_favorites` e índice al iniciar si todavía no existen.

## Arranque

1. Conserva la conexión actual a PostgreSQL en `backend/.env` (`DATABASE_URL`). No es necesario copiar ese archivo a las imágenes.
2. Desde la carpeta del proyecto ejecuta:

   ```sh
   docker compose up --build
   ```

3. Abre `http://localhost:5173`.

La web conserva una sola base `/api`. El proxy de Vite y la API principal distribuyen las peticiones a cada microservicio dentro de la red Docker. Para desarrollo sin Docker, el frontend conserva como valor por defecto `http://localhost:3000/api`; los endpoints de autenticación, favoritos y QR requieren que también estén levantados sus procesos (`npm run start:auth`, `npm run start:favorites` y `npm run start:qr`, desde `backend`).

Si la web se publica en otro dominio o puerto, define `FRONTEND_PUBLIC_URL` al ejecutar Compose para que los QR de los certificados apunten a esa dirección.

Si `DATABASE_URL` usa `localhost` o `127.0.0.1`, los contenedores cambian ese host automáticamente a `host.docker.internal`; una base alojada externamente conserva su host. En Debian, si PostgreSQL está instalado directamente en la computadora y después aparece un rechazo de conexión, comprueba que acepte conexiones desde la red Docker (por ejemplo, `listen_addresses` y las reglas de `pg_hba.conf`).
