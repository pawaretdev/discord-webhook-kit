/**
 * discord-webhook-kit
 *
 * Modern, TypeScript-first Discord Webhook client
 *
 * @packageDocumentation
 */

// Main client export
export { WebhookClient } from "./client.js";

// Alert client export
export {
  AlertClient,
  AlertColors,
  type AlertClientOptions,
  type AlertLevel,
  type AlertOptions,
} from "./alert-client.js";

// Builder export
export { EmbedBuilder } from "./embed-builder.js";

// Error export
export { DiscordWebhookError, type DiscordErrorResponse } from "./errors.js";

// Type exports
export type {
  AllowedMentionType,
  AllowedMentions,
  EmbedResolvable,
  WebhookClientOptions,
  WebhookEmbed,
  WebhookEmbedAuthor,
  WebhookEmbedField,
  WebhookEmbedFooter,
  WebhookEmbedMedia,
  WebhookEmbedProvider,
  WebhookMessage,
  WebhookResponse,
} from "./types/index.js";

export { MessageFlags } from "./types/index.js";
