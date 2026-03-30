/**
 * Server-side proxy helper for forwarding requests to FastAPI backend.
 * Only used in Next.js API routes (server-side). Never imported from client code.
 */

import { getBackendConfig } from "./env";

export async function backendFetch(path: string, init?: RequestInit): Promise<Response> {
  const { url, apiKey } = getBackendConfig();
  try {
    return await fetch(`${url}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": apiKey,
        ...init?.headers,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return Response.json(
      { detail: `Backend unavailable: ${message}` },
      { status: 502 },
    );
  }
}
