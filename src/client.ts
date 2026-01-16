import { sendWithRateLimitHandling } from "./rate-limit.js";
import type {
  AllowedMentionType,
  EmbedResolvable,
  WebhookClientOptions,
  WebhookEmbed,
  WebhookMessage,
  WebhookResponse,
} from "./types/index.js";

/**
 * Default allowed mentions configuration (safe by default - no @everyone)
 */
const SAFE_ALLOWED_MENTIONS = {
  parse: [] as AllowedMentionType[],
};

/**
 * Resolves an EmbedResolvable to a plain WebhookEmbed object
 */
function resolveEmbed(embed: EmbedResolvable): WebhookEmbed {
  if ("toJSON" in embed && typeof embed.toJSON === "function") {
    return embed.toJSON();
  }
  return embed as WebhookEmbed;
}

/**
 * Masks a webhook URL for safe logging
 */
function maskWebhookUrl(url: string): string {
  const match = url.match(/\/webhooks\/(\d+)\/(.+)/);
  if (!match) {
    return '[invalid-webhook-url]';
  }
  const [, id, token] = match;
  const maskedToken = token ? `${token.slice(0, 4)}...${token.slice(-4)}` : '****';
  return `/webhooks/${id}/${maskedToken}`;
}

/**
 * Validates a Discord webhook URL
 */
function isValidWebhookUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      (parsed.hostname === 'discord.com' ||
        parsed.hostname === 'discordapp.com' ||
        parsed.hostname === 'canary.discord.com' ||
        parsed.hostname === 'ptb.discord.com') &&
      parsed.pathname.includes('/webhooks/')
    );
  } catch {
    return false;
  }
}

/**
 * Discord Webhook Client
 *
 * Modern, TypeScript-first Discord Webhook client for sending messages.
 *
 * @example
 * ```typescript
 * const client = new WebhookClient('https://discord.com/api/webhooks/...');
 *
 * // Send simple text
 * await client.send('Hello, Discord!');
 *
 * // Send with embed
 * await client.send({
 *   content: 'Check this out!',
 *   embeds: [{
 *     title: 'My Embed',
 *     description: 'This is an embed',
 *     color: 0x00ff00
 *   }]
 * });
 * ```
 */
export class WebhookClient {
  private readonly webhookUrl: string;
  private readonly defaultUsername?: string;
  private readonly defaultAvatarUrl?: string;
  private readonly wait: boolean;
  private readonly threadId?: string;
  private readonly retryOnRateLimit: boolean;
  private readonly maxRetries: number;
  private readonly timeout: number;

  /**
   * Creates a new WebhookClient instance
   *
   * @param webhookUrl - The Discord webhook URL
   * @param options - Optional configuration
   * @throws Error if webhookUrl is invalid
   */
  constructor(webhookUrl: string, options: WebhookClientOptions = {}) {
    if (!webhookUrl) {
      throw new Error('Webhook URL is required');
    }
    if (!isValidWebhookUrl(webhookUrl)) {
      throw new Error(
        `Invalid webhook URL: ${maskWebhookUrl(webhookUrl)}. ` +
          'URL must be a valid Discord webhook URL.'
      );
    }
    this.webhookUrl = webhookUrl;
    this.defaultUsername = options.username;
    this.defaultAvatarUrl = options.avatarUrl;
    this.wait = options.wait ?? true;
    this.threadId = options.threadId;
    this.retryOnRateLimit = options.retryOnRateLimit ?? true;
    this.maxRetries = options.maxRetries ?? 3;
    this.timeout = options.timeout ?? 30000;
  }

  /**
   * Builds the webhook execution URL with query parameters
   */
  private buildUrl(): string {
    const url = new URL(this.webhookUrl);
    if (this.wait) {
      url.searchParams.set('wait', 'true');
    }
    if (this.threadId) {
      url.searchParams.set('thread_id', this.threadId);
    }
    return url.toString();
  }

  /**
   * Normalizes input to WebhookMessage format
   */
  private normalizePayload(content: string | WebhookMessage): WebhookMessage {
    const message: WebhookMessage =
      typeof content === "string" ? { content } : { ...content };
    if (this.defaultUsername && !message.username) {
      message.username = this.defaultUsername;
    }
    if (this.defaultAvatarUrl && !message.avatar_url) {
      message.avatar_url = this.defaultAvatarUrl;
    }
    if (!message.allowed_mentions) {
      message.allowed_mentions = SAFE_ALLOWED_MENTIONS;
    }
    if (message.embeds) {
      message.embeds = message.embeds.map(resolveEmbed);
    }
    return message;
  }

  /**
   * Validates the message payload before sending
   */
  private validatePayload(message: WebhookMessage): void {
    if (!message.content && !message.embeds?.length) {
      throw new Error('Message must have either content or embeds');
    }
    if (message.content && message.content.length > 2000) {
      throw new Error('Content exceeds maximum length of 2000 characters');
    }
    if (message.embeds && message.embeds.length > 10) {
      throw new Error('Cannot send more than 10 embeds per message');
    }
  }

  /**
   * Sends a message to the Discord webhook
   *
   * @param content - Message content (string) or full message object
   * @returns Promise resolving to the Discord API response
   *
   * @example
   * ```typescript
   * // Simple text message
   * await client.send('Hello, World!');
   *
   * // Message with username override
   * await client.send({
   *   content: 'Hello!',
   *   username: 'Custom Bot Name'
   * });
   *
   * // Message with embed
   * await client.send({
   *   embeds: [{
   *     title: 'Embed Title',
   *     description: 'Embed Description',
   *     color: 0xff0000
   *   }]
   * });
   * ```
   */
  async send(content: string | WebhookMessage): Promise<WebhookResponse> {
    const message = this.normalizePayload(content);
    this.validatePayload(message);
    const url = this.buildUrl();
    const response = await sendWithRateLimitHandling<WebhookResponse>(
      url,
      message,
      {
        retryOnRateLimit: this.retryOnRateLimit,
        maxRetries: this.maxRetries,
        timeout: this.timeout,
      }
    );
    return response.body;
  }

  /**
   * Gets the masked webhook URL for safe logging/debugging
   */
  getMaskedUrl(): string {
    return maskWebhookUrl(this.webhookUrl);
  }
}
