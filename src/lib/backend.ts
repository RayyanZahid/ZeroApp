/**
 * Server-side proxy helper for forwarding requests to FastAPI backend.
 * Only used in Next.js API routes (server-side). Never imported from client code.
 */

const BACKEND_URL = process.env.ENCLIVIA_BACKEND_URL || "http://localhost:8000";
const API_KEY = process.env.ENCLIVIA_API_KEY || "";

export async function backendFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${BACKEND_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": API_KEY,
      ...init?.headers,
    },
  });
}
