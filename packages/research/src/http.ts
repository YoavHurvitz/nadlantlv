import { userAgentHeaders } from "./ua.ts";

export type FetchLike = (
  url: string,
  init?: { headers?: Record<string, string>; method?: string; body?: string },
) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
  text?: () => Promise<string>;
}>;

export type HttpOptions = {
  fetch?: FetchLike;
  sleep?: (ms: number) => Promise<void>;
  retries?: number;
};

const sleepDefault = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function fetchJson(url: string, options: HttpOptions = {}): Promise<unknown> {
  const fetchImpl = options.fetch ?? (globalThis.fetch as FetchLike);
  const sleep = options.sleep ?? sleepDefault;
  const retries = options.retries ?? 2;
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) await sleep(attempt === 1 ? 50 : 150);
    try {
      const response = await fetchImpl(url, { headers: userAgentHeaders() });
      if (response.status === 429 || response.status >= 500) {
        lastError = new Error(`HTTP ${response.status} for ${url}`);
        continue;
      }
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
      return await response.json();
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`request failed: ${url}`);
}

export async function postJson(
  url: string,
  body: unknown,
  headers: Record<string, string>,
  options: HttpOptions = {},
): Promise<unknown> {
  const fetchImpl = options.fetch ?? (globalThis.fetch as FetchLike);
  const response = await fetchImpl(url, {
    method: "POST",
    headers: { ...userAgentHeaders(), "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.json();
}
