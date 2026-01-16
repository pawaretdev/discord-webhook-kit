import { request } from 'undici';
import { DiscordWebhookError } from './errors.js';

/**
 * HTTP request options
 */
export interface HttpRequestOptions {
  /** Request timeout in milliseconds */
  timeout?: number;
}

/**
 * HTTP response from Discord API
 */
export interface HttpResponse<T> {
  /** HTTP status code */
  status: number;
  /** Response body */
  body: T;
  /** Response headers */
  headers: Record<string, string | string[] | undefined>;
  /** Request ID from Discord */
  requestId?: string;
}

/**
 * Rate limit information from response headers
 */
export interface RateLimitInfo {
  /** Number of requests remaining */
  remaining: number;
  /** Time when rate limit resets (Unix timestamp) */
  resetAt: number;
  /** Seconds until rate limit resets */
  retryAfter: number;
  /** Whether this is a global rate limit */
  global: boolean;
}

/**
 * Extracts rate limit info from response headers
 */
export function extractRateLimitInfo(
  headers: Record<string, string | string[] | undefined>
): RateLimitInfo | null {
  const retryAfterHeader = headers['retry-after'];
  const remainingHeader = headers['x-ratelimit-remaining'];
  const resetHeader = headers['x-ratelimit-reset'];
  const globalHeader = headers['x-ratelimit-global'];
  if (!retryAfterHeader && !remainingHeader) {
    return null;
  }
  const retryAfter = retryAfterHeader
    ? parseFloat(String(retryAfterHeader))
    : 0;
  const remaining = remainingHeader ? parseInt(String(remainingHeader), 10) : 0;
  const resetAt = resetHeader ? parseFloat(String(resetHeader)) : 0;
  const global = globalHeader === 'true';
  return { remaining, resetAt, retryAfter, global };
}

/**
 * Sends an HTTP POST request to Discord webhook endpoint
 */
export async function httpPost<T>(
  url: string,
  body: unknown,
  options: HttpRequestOptions = {}
): Promise<HttpResponse<T>> {
  const { timeout = 30000 } = options;
  const response = await request(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'discord-webhook-kit/0.1.0',
    },
    body: JSON.stringify(body),
    bodyTimeout: timeout,
    headersTimeout: timeout,
  });
  const headers: Record<string, string | string[] | undefined> = {};
  for (const [key, value] of Object.entries(response.headers)) {
    headers[key.toLowerCase()] = value;
  }
  const requestId = headers['x-request-id'] as string | undefined;
  let responseBody: T;
  const contentType = headers['content-type'];
  if (contentType && String(contentType).includes('application/json')) {
    responseBody = (await response.body.json()) as T;
  } else {
    const text = await response.body.text();
    responseBody = text as unknown as T;
  }
  if (response.statusCode >= 400) {
    throw DiscordWebhookError.fromResponse({
      status: response.statusCode,
      body: responseBody,
      requestId,
    });
  }
  return {
    status: response.statusCode,
    body: responseBody,
    headers,
    requestId,
  };
}
