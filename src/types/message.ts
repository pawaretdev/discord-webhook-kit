import type { WebhookEmbed } from "./embed.js";

/**
 * Represents an embed or an object that can be converted to an embed
 */
export type EmbedResolvable = WebhookEmbed | { toJSON(): WebhookEmbed };

/**
 * Allowed mention types for webhook messages
 */
export type AllowedMentionType = "roles" | "users" | "everyone";

/**
 * Controls what mentions are allowed in the message
 * @see https://discord.com/developers/docs/resources/channel#allowed-mentions-object
 */
export interface AllowedMentions {
  /** Array of allowed mention types */
  parse?: AllowedMentionType[];
  /** Array of role IDs to mention (max 100) */
  roles?: string[];
  /** Array of user IDs to mention (max 100) */
  users?: string[];
  /** For replies, whether to mention the author */
  replied_user?: boolean;
}

/**
 * Message flags for webhook messages
 */
export enum MessageFlags {
  /** Message will only be visible to the user who invoked the interaction */
  Ephemeral = 64,
  /** Do not include any embeds when serializing this message */
  SuppressEmbeds = 4,
  /** This message will not trigger push and desktop notifications */
  SuppressNotifications = 4096,
}

/**
 * Webhook message payload
 * @see https://discord.com/developers/docs/resources/webhook#execute-webhook
 */
export interface WebhookMessage {
  /** Message content (max 2000 characters) */
  content?: string;
  /** Override the default username of the webhook */
  username?: string;
  /** Override the default avatar of the webhook */
  avatar_url?: string;
  /** True if this is a TTS message */
  tts?: boolean;
  /** Array of embed objects or EmbedBuilder instances (max 10) */
  embeds?: EmbedResolvable[];
  /** Allowed mentions for the message */
  allowed_mentions?: AllowedMentions;
  /** Message flags combined as a bitfield */
  flags?: number;
  /** Name of thread to create (requires the webhook channel to be a forum channel) */
  thread_name?: string;
  /** Array of tag IDs to apply to the thread (requires the webhook channel to be a forum channel) */
  applied_tags?: string[];
}

/**
 * Options for WebhookClient constructor
 */
export interface WebhookClientOptions {
  /** Default username for all messages */
  username?: string;
  /** Default avatar URL for all messages */
  avatarUrl?: string;
  /** Whether to wait for server confirmation (default: true) */
  wait?: boolean;
  /** Thread ID to send message to */
  threadId?: string;
  /** Retry configuration for rate limits */
  retryOnRateLimit?: boolean;
  /** Maximum number of retries on rate limit (default: 3) */
  maxRetries?: number;
  /** Request timeout in milliseconds (default: 30000) */
  timeout?: number;
}

/**
 * Discord API response when executing webhook with wait=true
 */
export interface WebhookResponse {
  /** Message ID */
  id: string;
  /** Type of message */
  type: number;
  /** Message content */
  content: string;
  /** Channel ID */
  channel_id: string;
  /** Author object */
  author: {
    id: string;
    username: string;
    avatar: string | null;
    discriminator: string;
    bot: boolean;
  };
  /** Array of attachments */
  attachments: unknown[];
  /** Array of embeds */
  embeds: WebhookEmbed[];
  /** Array of mentions */
  mentions: unknown[];
  /** Array of mentioned roles */
  mention_roles: string[];
  /** Whether message is pinned */
  pinned: boolean;
  /** Whether @everyone was mentioned */
  mention_everyone: boolean;
  /** Whether it's a TTS message */
  tts: boolean;
  /** ISO8601 timestamp */
  timestamp: string;
  /** ISO8601 timestamp of last edit */
  edited_timestamp: string | null;
  /** Message flags */
  flags: number;
  /** Webhook ID */
  webhook_id: string;
}
