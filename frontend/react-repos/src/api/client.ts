import { z } from "zod";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8080";
const TOKEN_KEY = "classroom_jwt";

let unauthorizedHandler: (() => void) | null = null;

function clearTokenOnly() {
  localStorage.removeItem(TOKEN_KEY);
}

function triggerUnauthorized() {
  clearTokenOnly();
  unauthorizedHandler?.();
}

export const authStorage = {
  getToken: () => localStorage.getItem(TOKEN_KEY),
  setToken: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: clearTokenOnly,
  clearToken: clearTokenOnly,
  setUnauthorizedHandler: (handler: () => void) => {
    unauthorizedHandler = handler;
  },
};

function buildHeaders(options: RequestInit, includeJsonContentType: boolean): Headers {
  const headers = new Headers(options.headers);
  if (includeJsonContentType && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const token = authStorage.getToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return headers;
}

async function extractErrorMessage(res: Response, fallbackStatus: number): Promise<string> {
  const text = await res.text().catch(() => "");
  if (!text) return `Request failed (${fallbackStatus})`;
  try {
    const parsed = JSON.parse(text) as { message?: unknown; error?: unknown };
    if (typeof parsed.message === "string" && parsed.message) return parsed.message;
    if (typeof parsed.error === "string" && parsed.error) return parsed.error;
  } catch {
    // Plain text response body
  }
  return text;
}

export async function apiFetch<T>(
  path: string,
  schema: z.ZodType<T>,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: buildHeaders(options, true),
  });

  if (res.status === 401) {
    triggerUnauthorized();
    throw new Error("Session expired. Please sign in again.");
  }

  const raw = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      (raw && typeof raw.message === "string" && raw.message) ||
      `Request failed (${res.status})`;
    throw new Error(message);
  }

  return schema.parse(raw);
}

export async function downloadReportPdf(
  path: string,
  fallbackFilename: string,
  options: RequestInit = {}
): Promise<void> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    method: options.method ?? "GET",
    headers: buildHeaders(options, false),
  });

  if (res.status === 401) {
    triggerUnauthorized();
    throw new Error("Session expired. Please sign in again.");
  }

  if (!res.ok) {
    const message = await extractErrorMessage(res, res.status);
    throw new Error(message);
  }

  const disposition = res.headers.get("Content-Disposition") ?? "";
  const match = /filename\*?=(?:UTF-8''|")?([^";\r\n]+)/i.exec(disposition);
  const filename = match?.[1] ? decodeURIComponent(match[1].trim()) : fallbackFilename;

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}