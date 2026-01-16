import { DiscordWebhookError } from "./errors.js";
import { extractRateLimitInfo, httpPost, type HttpResponse } from "./http.js";

/**
 * Rate limit handler configuration
 */
export interface RateLimitOptions {
  /** Whether to automatically retry on rate limit */
  retryOnRateLimit: boolean;
  /** Maximum number of retries */
  maxRetries: number;
  /** Request timeout in milliseconds */
  timeout: number;
}

const DEFAULT_OPTIONS: RateLimitOptions = {
  retryOnRateLimit: true,
  maxRetries: 3,
  timeout: 30000,
};

/**
 * Delays execution for specified milliseconds
 */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Sends an HTTP request with rate limit handling
 */
export async function sendWithRateLimitHandling<T>(
  url: string,
  body: unknown,
  options: Partial<RateLimitOptions> = {}
): Promise<HttpResponse<T>> {
  const opts: RateLimitOptions = { ...DEFAULT_OPTIONS, ...options };
  let lastError: DiscordWebhookError | null = null;
  for (let attempt = 0; attempt <= opts.maxRetries; attempt++) {
    try {
      const response = await httpPost<T>(url, body, { timeout: opts.timeout });
      return response;
    } catch (error) {
      if (!(error instanceof DiscordWebhookError)) {
        throw error;
      }
      lastError = error;
      if (!error.isRateLimit()) {
        throw error;
      }
      if (!opts.retryOnRateLimit) {
        throw error;
      }
      if (attempt >= opts.maxRetries) {
        throw error;
      }
      const rateLimitInfo = extractRateLimitInfo(
        (
          error.rawBody as {
            headers?: Record<string, string | string[] | undefined>;
          }
        )?.headers ?? {}
      );
      let waitTime: number;
      if (rateLimitInfo?.retryAfter) {
        waitTime = rateLimitInfo.retryAfter * 1000;
      } else if (
        error.rawBody &&
        typeof error.rawBody === "object" &&
        "retry_after" in error.rawBody
      ) {
        const retryAfter = (error.rawBody as { retry_after: number })
          .retry_after;
        waitTime = retryAfter * 1000;
      } else {
        waitTime = Math.pow(2, attempt) * 1000;
      }
      await delay(waitTime);
    }
  }
  throw lastError ?? new Error("Rate limit handling failed unexpectedly");
}
