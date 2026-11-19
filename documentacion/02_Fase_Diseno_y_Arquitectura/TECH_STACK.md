# TECH_STACK.md — Pila Tecnológica Congelada (Fase 02)

> **Fase del SDLC:** Fase 02 · Diseño y Arquitectura  
> **Detalle completo:** Ver [`../03_Stack_Tecnologico/README.md`](../03_Stack_Tecnologico/README.md).

---

## Pila Tecnológica Oficial (3 Capas — Desarrollo Local y Despliegue Web)

| Capa | Tecnología | Desarrollo Local (`dev`) | Despliegue Web (`prod`) |
| :--- | :--- | :--- | :--- |
| **Frontend SPA** | React `19.2`, TypeScript `~6.0`, Vite `8.3`, Tailwind CSS `4.3` | `npm run dev` (`:5173`, proxy `/api/v1`) | Build estático (`npm run build`) en hosting/CDN HTTPS con `VITE_API_BASE_URL` |
| **Backend Core (Java)** | Java `17/21 LTS` + Spring Boot (Web, Data JPA, Validation, **Spring AI**) + Flyway | `./mvnw spring-boot:run` (`:8080`, `SandboxPaymentAdapter`) | Contenedor Docker detrás de HTTPS, conectado a PostgreSQL, Python ML y API Key de Spring AI en secretos |
| **Base de Datos** | PostgreSQL `16` (y H2 modo PostgreSQL en `dev`) | H2 embebido o PostgreSQL local | PostgreSQL administrado con respaldos verificados (`pg_dump`/`pg_restore`) |
| **Backend ML (Python)** | Python `3.12`, FastAPI `0.139`, Uvicorn `0.50`, `scikit-learn 1.9`, `pandas 3.0`, `numpy 2.5`, `matplotlib 3.11` | `uvicorn app.main:app --host 127.0.0.1 --port 8000` | Contenedor Docker interno en red privada (consumido solo por Backend Java) |
