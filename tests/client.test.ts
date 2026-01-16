import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock,
} from "vitest";
import { WebhookClient } from "../src/client.js";
import { DiscordWebhookError } from "../src/errors.js";
import * as rateLimitModule from "../src/rate-limit.js";

vi.mock("../src/rate-limit.js", () => ({
  sendWithRateLimitHandling: vi.fn(),
}));

const VALID_WEBHOOK_URL =
  "https://discord.com/api/webhooks/1234567890/abcdefghijklmnopqrstuvwxyz";

const mockResponse = {
  id: "1234567890",
  type: 0,
  content: "Hello, World!",
  channel_id: "9876543210",
  author: {
    id: "1111111111",
    username: "Webhook",
    avatar: null,
    discriminator: "0000",
    bot: true,
  },
  attachments: [],
  embeds: [],
  mentions: [],
  mention_roles: [],
  pinned: false,
  mention_everyone: false,
  tts: false,
  timestamp: "2024-01-01T00:00:00.000Z",
  edited_timestamp: null,
  flags: 0,
  webhook_id: "1234567890",
};

describe("WebhookClient", () => {
  let sendMock: Mock;

  beforeEach(() => {
    sendMock = vi.mocked(rateLimitModule.sendWithRateLimitHandling);
    sendMock.mockResolvedValue({
      status: 200,
      body: mockResponse,
      headers: {},
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("constructor", () => {
    it("should create instance with valid webhook URL", () => {
      const client = new WebhookClient(VALID_WEBHOOK_URL);
      expect(client).toBeInstanceOf(WebhookClient);
    });

    it("should throw error for empty webhook URL", () => {
      expect(() => new WebhookClient("")).toThrow("Webhook URL is required");
    });

    it("should throw error for invalid webhook URL", () => {
      expect(() => new WebhookClient("https://example.com/webhook")).toThrow(
        "Invalid webhook URL"
      );
    });

    it("should accept canary discord URL", () => {
      const canaryUrl =
        "https://canary.discord.com/api/webhooks/1234567890/token";
      expect(() => new WebhookClient(canaryUrl)).not.toThrow();
    });

    it("should accept ptb discord URL", () => {
      const ptbUrl = "https://ptb.discord.com/api/webhooks/1234567890/token";
      expect(() => new WebhookClient(ptbUrl)).not.toThrow();
    });

    it("should accept discordapp.com URL", () => {
      const discordappUrl =
        "https://discordapp.com/api/webhooks/1234567890/token";
      expect(() => new WebhookClient(discordappUrl)).not.toThrow();
    });
  });

  describe("send", () => {
    it("should send string content", async () => {
      const client = new WebhookClient(VALID_WEBHOOK_URL);
      const result = await client.send("Hello, World!");
      expect(result).toEqual(mockResponse);
      expect(sendMock).toHaveBeenCalledWith(
        expect.stringContaining(VALID_WEBHOOK_URL),
        expect.objectContaining({
          content: "Hello, World!",
          allowed_mentions: { parse: [] },
        }),
        expect.any(Object)
      );
    });

    it("should send message object", async () => {
      const client = new WebhookClient(VALID_WEBHOOK_URL);
      const message = {
        content: "Hello!",
        username: "Test Bot",
      };
      await client.send(message);
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          content: "Hello!",
          username: "Test Bot",
        }),
        expect.any(Object)
      );
    });

    it("should apply default username from options", async () => {
      const client = new WebhookClient(VALID_WEBHOOK_URL, {
        username: "Default Bot",
      });
      await client.send("Hello!");
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          username: "Default Bot",
        }),
        expect.any(Object)
      );
    });

    it("should override default username with message username", async () => {
      const client = new WebhookClient(VALID_WEBHOOK_URL, {
        username: "Default Bot",
      });
      await client.send({ content: "Hello!", username: "Custom Bot" });
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          username: "Custom Bot",
        }),
        expect.any(Object)
      );
    });

    it("should apply default avatar URL from options", async () => {
      const client = new WebhookClient(VALID_WEBHOOK_URL, {
        avatarUrl: "https://example.com/avatar.png",
      });
      await client.send("Hello!");
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          avatar_url: "https://example.com/avatar.png",
        }),
        expect.any(Object)
      );
    });

    it("should include wait=true in URL by default", async () => {
      const client = new WebhookClient(VALID_WEBHOOK_URL);
      await client.send("Hello!");
      expect(sendMock).toHaveBeenCalledWith(
        expect.stringContaining("wait=true"),
        expect.any(Object),
        expect.any(Object)
      );
    });

    it("should include thread_id in URL when specified", async () => {
      const client = new WebhookClient(VALID_WEBHOOK_URL, {
        threadId: "1234567890",
      });
      await client.send("Hello!");
      expect(sendMock).toHaveBeenCalledWith(
        expect.stringContaining("thread_id=1234567890"),
        expect.any(Object),
        expect.any(Object)
      );
    });

    it("should throw error when content is empty and no embeds", async () => {
      const client = new WebhookClient(VALID_WEBHOOK_URL);
      await expect(client.send({ content: "" })).rejects.toThrow(
        "Message must have either content or embeds"
      );
    });

    it("should throw error when content exceeds 2000 characters", async () => {
      const client = new WebhookClient(VALID_WEBHOOK_URL);
      const longContent = "a".repeat(2001);
      await expect(client.send(longContent)).rejects.toThrow(
        "Content exceeds maximum length of 2000 characters"
      );
    });

    it("should throw error when more than 10 embeds", async () => {
      const client = new WebhookClient(VALID_WEBHOOK_URL);
      const embeds = Array(11).fill({ title: "Test" });
      await expect(client.send({ embeds })).rejects.toThrow(
        "Cannot send more than 10 embeds per message"
      );
    });

    it("should allow message with only embeds", async () => {
      const client = new WebhookClient(VALID_WEBHOOK_URL);
      await client.send({
        embeds: [{ title: "Test Embed", description: "Description" }],
      });
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          embeds: [{ title: "Test Embed", description: "Description" }],
        }),
        expect.any(Object)
      );
    });

    it("should pass rate limit options", async () => {
      const client = new WebhookClient(VALID_WEBHOOK_URL, {
        retryOnRateLimit: false,
        maxRetries: 5,
        timeout: 10000,
      });
      await client.send("Hello!");
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          retryOnRateLimit: false,
          maxRetries: 5,
          timeout: 10000,
        })
      );
    });
  });

  describe("getMaskedUrl", () => {
    it("should mask webhook URL for safe logging", () => {
      const client = new WebhookClient(VALID_WEBHOOK_URL);
      const masked = client.getMaskedUrl();
      expect(masked).toContain("/webhooks/1234567890/");
      expect(masked).not.toContain("abcdefghijklmnopqrstuvwxyz");
      expect(masked).toMatch(/abcd\.\.\.wxyz/);
    });
  });
});

describe("DiscordWebhookError", () => {
  it("should create error from response", () => {
    const error = DiscordWebhookError.fromResponse({
      status: 400,
      body: { message: "Bad Request", code: 50006 },
    });
    expect(error).toBeInstanceOf(DiscordWebhookError);
    expect(error.status).toBe(400);
    expect(error.message).toBe("Bad Request");
    expect(error.code).toBe(50006);
  });

  it("should identify rate limit error", () => {
    const error = new DiscordWebhookError({
      message: "Rate limited",
      status: 429,
      rawBody: { retry_after: 1.5 },
    });
    expect(error.isRateLimit()).toBe(true);
    expect(error.isClientError()).toBe(true);
    expect(error.isServerError()).toBe(false);
  });

  it("should identify server error", () => {
    const error = new DiscordWebhookError({
      message: "Internal Server Error",
      status: 500,
      rawBody: {},
    });
    expect(error.isRateLimit()).toBe(false);
    expect(error.isClientError()).toBe(false);
    expect(error.isServerError()).toBe(true);
  });
});
