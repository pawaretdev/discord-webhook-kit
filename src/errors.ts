/**
 * Discord API error response structure
 */
export interface DiscordErrorResponse {
  /** Error code from Discord */
  code?: number;
  /** Error message */
  message?: string;
  /** Detailed errors for specific fields */
  errors?: Record<string, unknown>;
}

/**
 * Custom error class for Discord webhook errors
 */
export class DiscordWebhookError extends Error {
  /** HTTP status code */
  public readonly status: number;
  /** Raw response body from Discord */
  public readonly rawBody: unknown;
  /** Request ID from Discord (if available) */
  public readonly requestId?: string;
  /** Discord error code (if available) */
  public readonly code?: number;

  constructor(params: {
    message: string;
    status: number;
    rawBody: unknown;
    requestId?: string;
    code?: number;
  }) {
    super(params.message);
    this.name = "DiscordWebhookError";
    this.status = params.status;
    this.rawBody = params.rawBody;
    this.requestId = params.requestId;
    this.code = params.code;
    Object.setPrototypeOf(this, DiscordWebhookError.prototype);
  }

  /**
   * Creates a DiscordWebhookError from an HTTP response
   */
  static fromResponse(params: {
    status: number;
    body: unknown;
    requestId?: string;
  }): DiscordWebhookError {
    const { status, body, requestId } = params;
    let message = `Discord API error: ${status}`;
    let code: number | undefined;
    if (body && typeof body === "object" && "message" in body) {
      const errorBody = body as DiscordErrorResponse;
      message = errorBody.message ?? message;
      code = errorBody.code;
    }
    return new DiscordWebhookError({
      message,
      status,
      rawBody: body,
      requestId,
      code,
    });
  }

  /**
   * Check if this error is a rate limit error
   */
  isRateLimit(): boolean {
    return this.status === 429;
  }

  /**
   * Check if this error is a client error (4xx)
   */
  isClientError(): boolean {
    return this.status >= 400 && this.status < 500;
  }

  /**
   * Check if this error is a server error (5xx)
   */
  isServerError(): boolean {
    return this.status >= 500;
  }
}
