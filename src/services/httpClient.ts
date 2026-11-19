/**
 * Cliente HTTP reutilizable para comunicación con el Backend Java Core (/api/v1/*).
 * Implementa timeouts con AbortController, soporte de Idempotency-Key y parseo RFC 9457.
 */
import type { ProblemDetails } from "../types/product";

const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "";
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, "");

export const MOCK_FALLBACK_ENABLED =
  ((import.meta.env.VITE_ENABLE_MOCK_FALLBACK as string | undefined) ?? "true") !== "false";

export class ApiProblemError extends Error {
  readonly problem: ProblemDetails;
  readonly isTransportFailure: boolean;

  constructor(problem: ProblemDetails, isTransportFailure = false) {
    super(problem.detail || problem.title);
    this.name = "ApiProblemError";
    this.problem = problem;
    this.isTransportFailure = isTransportFailure;
  }
}

export function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface HttpRequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  timeoutMs?: number;
  idempotencyKey?: string;
}

function isProblemDetails(value: unknown): value is ProblemDetails {
  return (
    typeof value === "object" &&
    value !== null &&
    "title" in value &&
    "status" in value &&
    "detail" in value
  );
}

/**
 * Ejecuta una petición JSON hacia /api/v1/* con timeout estricto.
 * Distingue fallos de red/gateway (isTransportFailure = true, elegibles para fallback)
 * de errores de negocio reales (400/402/404/409, que deben mostrarse al usuario).
 */
export async function requestJson<T>(
  path: string,
  options: HttpRequestOptions = {}
): Promise<T> {
  const { method = "GET", body, timeoutMs = 1500, idempotencyKey } = options;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  const headers: Record<string, string> = {
    Accept: "application/json, application/problem+json",
  };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const contentType = response.headers.get("content-type") ?? "";
    const isJson =
      contentType.includes("application/json") ||
      contentType.includes("application/problem+json");

    if (!response.ok) {
      let parsed: unknown = null;
      if (isJson) {
        try {
          parsed = await response.json();
        } catch {
          parsed = null;
        }
      }

      // En Vite dev, cuando Backend Java (:8080) está apagado el proxy devuelve 500/502/503/504 sin JSON RFC 9457
      const transportStatus =
        response.status === 502 ||
        response.status === 503 ||
        response.status === 504 ||
        (response.status === 500 && !isProblemDetails(parsed));

      if (isProblemDetails(parsed)) {
        throw new ApiProblemError(parsed, transportStatus);
      }

      throw new ApiProblemError(
        {
          type: "https://kottonkids.pe/errors/http-error",
          title: `Error HTTP ${response.status}`,
          status: response.status,
          detail: "El servidor no pudo completar la solicitud en este momento.",
          instance: path,
        },
        transportStatus
      );
    }

    if (!isJson) {
      throw new ApiProblemError(
        {
          type: "https://kottonkids.pe/errors/invalid-content-type",
          title: "Respuesta no JSON",
          status: 502,
          detail: "El servicio remoto devolvió un formato inesperado.",
          instance: path,
        },
        true
      );
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiProblemError) {
      throw err;
    }

    const isAbort = err instanceof DOMException && err.name === "AbortError";
    throw new ApiProblemError(
      {
        type: "https://kottonkids.pe/errors/backend-unreachable",
        title: isAbort ? "Tiempo de espera agotado" : "Backend no disponible",
        status: 503,
        detail: isAbort
          ? "El servidor tardó demasiado en responder."
          : "No se pudo conectar con el servidor de Kotton Kids.",
        instance: path,
      },
      true
    );
  } finally {
    window.clearTimeout(timer);
  }
}
