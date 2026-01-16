/**
 * Discord Embed Footer
 * @see https://discord.js.org/docs/packages/discord.js/14.25.1
 */
export interface WebhookEmbedFooter {
  /** Footer text (max 2048 characters) */
  text: string;
  /** URL of footer icon */
  icon_url?: string;
  /** Proxied URL of footer icon */
  proxy_icon_url?: string;
}

/**
 * Discord Embed Image/Thumbnail/Video
 */
export interface WebhookEmbedMedia {
  /** Source URL of media */
  url: string;
  /** Proxied URL of media */
  proxy_url?: string;
  /** Height of media */
  height?: number;
  /** Width of media */
  width?: number;
}

/**
 * Discord Embed Provider
 */
export interface WebhookEmbedProvider {
  /** Name of provider */
  name?: string;
  /** URL of provider */
  url?: string;
}

/**
 * Discord Embed Author
 */
export interface WebhookEmbedAuthor {
  /** Name of author (max 256 characters) */
  name: string;
  /** URL of author (clickable) */
  url?: string;
  /** URL of author icon */
  icon_url?: string;
  /** Proxied URL of author icon */
  proxy_icon_url?: string;
}

/**
 * Discord Embed Field
 */
export interface WebhookEmbedField {
  /** Name of the field (max 256 characters) */
  name: string;
  /** Value of the field (max 1024 characters) */
  value: string;
  /** Whether this field should display inline */
  inline?: boolean;
}

/**
 * Discord Embed Object
 * @see https://discord.com/developers/docs/resources/channel#embed-object
 */
export interface WebhookEmbed {
  /** Title of embed (max 256 characters) */
  title?: string;
  /** Type of embed (always "rich" for webhook embeds) */
  type?: "rich" | "image" | "video" | "gifv" | "article" | "link";
  /** Description of embed (max 4096 characters) */
  description?: string;
  /** URL of embed */
  url?: string;
  /** ISO8601 timestamp of embed content */
  timestamp?: string;
  /** Color code of the embed (decimal number) */
  color?: number;
  /** Footer information */
  footer?: WebhookEmbedFooter;
  /** Image information */
  image?: WebhookEmbedMedia;
  /** Thumbnail information */
  thumbnail?: WebhookEmbedMedia;
  /** Video information */
  video?: WebhookEmbedMedia;
  /** Provider information */
  provider?: WebhookEmbedProvider;
  /** Author information */
  author?: WebhookEmbedAuthor;
  /** Fields information (max 25 fields) */
  fields?: WebhookEmbedField[];
}
