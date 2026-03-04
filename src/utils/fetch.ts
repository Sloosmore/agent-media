import {
  ProxyAgent,
  fetch as undiciFetch,
  type RequestInfo,
  type RequestInit,
} from "undici";
import { REQUEST_TIMEOUT_MS, MAX_RESPONSE_SIZE } from "../config.js";

/**
 * Get a fetch function that respects proxy environment variables
 * and includes request timeouts (default 60s for media APIs)
 *
 * Node.js native fetch doesn't use HTTP_PROXY/HTTPS_PROXY,
 * so we need to use undici with a ProxyAgent when proxies are configured.
 */
export function getProxyFetch(
  timeoutMs: number = REQUEST_TIMEOUT_MS
): typeof fetch {
  const proxyUrl =
    process.env.HTTPS_PROXY ||
    process.env.https_proxy ||
    process.env.HTTP_PROXY ||
    process.env.http_proxy;

  if (proxyUrl) {
    const agent = new ProxyAgent(proxyUrl);
    return ((url: string | URL, init?: globalThis.RequestInit) => {
      const signal = init?.signal ?? AbortSignal.timeout(timeoutMs);
      return undiciFetch(url as RequestInfo, {
        ...(init as RequestInit),
        signal,
        dispatcher: agent,
      });
    }) as typeof fetch;
  }

  // Wrap native fetch with timeout
  return ((url: string | URL, init?: globalThis.RequestInit) => {
    const signal = init?.signal ?? AbortSignal.timeout(timeoutMs);
    return fetch(url, { ...init, signal });
  }) as typeof fetch;
}

/**
 * Safely parse JSON from a response with size limit enforcement
 *
 * Prevents memory exhaustion from large/malformed API responses.
 */
export async function safeJsonParse<T>(
  response: Response,
  maxSize: number = MAX_RESPONSE_SIZE
): Promise<T> {
  // Check Content-Length header first (if available)
  const contentLength = response.headers.get("content-length");
  if (contentLength && parseInt(contentLength, 10) > maxSize) {
    throw new Error(
      `Response size ${contentLength} bytes exceeds limit of ${maxSize} bytes`
    );
  }

  // Read response as text to check actual size
  const text = await response.text();
  if (text.length > maxSize) {
    throw new Error(
      `Response size ${text.length} bytes exceeds limit of ${maxSize} bytes`
    );
  }

  try {
    return JSON.parse(text) as T;
  } catch (error) {
    const preview = text.length > 100 ? text.slice(0, 100) + "..." : text;
    throw new Error(
      `Failed to parse API response as JSON: ${error instanceof Error ? error.message : error}. Response preview: ${preview}`
    );
  }
}
