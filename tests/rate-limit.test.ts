import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DiscordWebhookError } from "../src/errors.js";
import * as httpModule from "../src/http.js";
import { sendWithRateLimitHandling } from "../src/rate-limit.js";

vi.mock("../src/http.js", async () => {
  const actual = await vi.importActual("../src/http.js");
  return {
    ...actual,
    httpPost: vi.fn(),
  };
});

describe("sendWithRateLimitHandling", () => {
  const url = "https://discord.com/api/webhooks/123/token";
  const body = { content: "Hello" };
  let httpPostMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    httpPostMock = vi.mocked(httpModule.httpPost);
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  it("should return response on success", async () => {
    const mockResponse = {
      status: 200,
      body: { id: "123" },
      headers: {},
    };
    httpPostMock.mockResolvedValue(mockResponse);
    const result = await sendWithRateLimitHandling(url, body);
    expect(result).toEqual(mockResponse);
    expect(httpPostMock).toHaveBeenCalledTimes(1);
  });

  it("should throw non-rate-limit errors immediately", async () => {
    const error = new DiscordWebhookError({
      message: "Bad Request",
      status: 400,
      rawBody: {},
    });
    httpPostMock.mockRejectedValue(error);
    await expect(sendWithRateLimitHandling(url, body)).rejects.toThrow(error);
    expect(httpPostMock).toHaveBeenCalledTimes(1);
  });

  it("should retry on rate limit with retry_after from body", async () => {
    const rateLimitError = new DiscordWebhookError({
      message: "Rate limited",
      status: 429,
      rawBody: { retry_after: 0.5 },
    });
    const successResponse = {
      status: 200,
      body: { id: "123" },
      headers: {},
    };
    httpPostMock
      .mockRejectedValueOnce(rateLimitError)
      .mockResolvedValueOnce(successResponse);
    const resultPromise = sendWithRateLimitHandling(url, body);
    await vi.advanceTimersByTimeAsync(500);
    const result = await resultPromise;
    expect(result).toEqual(successResponse);
    expect(httpPostMock).toHaveBeenCalledTimes(2);
  });

  it("should not retry when retryOnRateLimit is false", async () => {
    const rateLimitError = new DiscordWebhookError({
      message: "Rate limited",
      status: 429,
      rawBody: { retry_after: 1 },
    });
    httpPostMock.mockRejectedValue(rateLimitError);
    await expect(
      sendWithRateLimitHandling(url, body, { retryOnRateLimit: false })
    ).rejects.toThrow(rateLimitError);
    expect(httpPostMock).toHaveBeenCalledTimes(1);
  });

  it("should throw after max retries exceeded", async () => {
    vi.useRealTimers();
    const rateLimitError = new DiscordWebhookError({
      message: "Rate limited",
      status: 429,
      rawBody: { retry_after: 0.001 },
    });
    httpPostMock.mockRejectedValue(rateLimitError);
    await expect(
      sendWithRateLimitHandling(url, body, { maxRetries: 2 })
    ).rejects.toThrow("Rate limited");
    expect(httpPostMock).toHaveBeenCalledTimes(3);
  });

  it("should use exponential backoff when retry_after is not available", async () => {
    const rateLimitError = new DiscordWebhookError({
      message: "Rate limited",
      status: 429,
      rawBody: {},
    });
    const successResponse = {
      status: 200,
      body: { id: "123" },
      headers: {},
    };
    httpPostMock
      .mockRejectedValueOnce(rateLimitError)
      .mockResolvedValueOnce(successResponse);
    const resultPromise = sendWithRateLimitHandling(url, body);
    await vi.advanceTimersByTimeAsync(1000);
    const result = await resultPromise;
    expect(result).toEqual(successResponse);
  });
});

describe("extractRateLimitInfo", () => {
  it("should extract rate limit info from headers", () => {
    const headers = {
      "x-ratelimit-remaining": "0",
      "x-ratelimit-reset": "1640000000.000",
      "retry-after": "1.5",
      "x-ratelimit-global": "false",
    };
    const info = httpModule.extractRateLimitInfo(headers);
    expect(info).toEqual({
      remaining: 0,
      resetAt: 1640000000,
      retryAfter: 1.5,
      global: false,
    });
  });

  it("should return null when no rate limit headers present", () => {
    const headers = {
      "content-type": "application/json",
    };
    const info = httpModule.extractRateLimitInfo(headers);
    expect(info).toBeNull();
  });

  it("should detect global rate limit", () => {
    const headers = {
      "x-ratelimit-remaining": "0",
      "x-ratelimit-global": "true",
      "retry-after": "60",
    };
    const info = httpModule.extractRateLimitInfo(headers);
    expect(info?.global).toBe(true);
  });
});
