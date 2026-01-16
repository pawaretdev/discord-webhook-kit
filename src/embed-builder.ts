import type {
  WebhookEmbed,
  WebhookEmbedAuthor,
  WebhookEmbedField,
  WebhookEmbedFooter,
  WebhookEmbedMedia,
} from "./types/index.js";

/**
 * Parses a color value to a decimal number
 * Supports: hex string (#00b0f4), number, or color name
 */
function parseColor(color: string | number): number {
  if (typeof color === "number") {
    return color;
  }
  if (color.startsWith("#")) {
    return parseInt(color.slice(1), 16);
  }
  return parseInt(color, 16);
}

/**
 * Builder class for creating Discord embeds with method chaining
 *
 * @example
 * ```typescript
 * const embed = new EmbedBuilder()
 *   .setTitle('My Embed')
 *   .setDescription('This is a description')
 *   .setColor('#00b0f4')
 *   .addField('Field 1', 'Value 1', true)
 *   .setTimestamp();
 *
 * await webhook.send({ embeds: [embed] });
 * ```
 */
export class EmbedBuilder {
  private embed: WebhookEmbed = {};

  /**
   * Sets the title of the embed
   * @param title - The title text (max 256 characters)
   */
  setTitle(title: string): this {
    this.embed.title = title;
    return this;
  }

  /**
   * Sets the description of the embed
   * @param description - The description text (max 4096 characters)
   */
  setDescription(description: string): this {
    this.embed.description = description;
    return this;
  }

  /**
   * Sets the URL of the embed (makes title clickable)
   * @param url - The URL
   */
  setURL(url: string): this {
    this.embed.url = url;
    return this;
  }

  /**
   * Sets the color of the embed
   * @param color - Color as hex string (#00b0f4) or decimal number
   */
  setColor(color: string | number): this {
    this.embed.color = parseColor(color);
    return this;
  }

  /**
   * Sets the author of the embed
   * @param name - Author name (max 256 characters)
   * @param iconUrl - Optional URL of author icon
   * @param url - Optional URL for author name link
   */
  setAuthor(name: string, iconUrl?: string, url?: string): this {
    const author: WebhookEmbedAuthor = { name };
    if (iconUrl) {
      author.icon_url = iconUrl;
    }
    if (url) {
      author.url = url;
    }
    this.embed.author = author;
    return this;
  }

  /**
   * Sets the thumbnail of the embed
   * @param url - URL of the thumbnail image
   */
  setThumbnail(url: string): this {
    this.embed.thumbnail = { url } as WebhookEmbedMedia;
    return this;
  }

  /**
   * Sets the image of the embed
   * @param url - URL of the image
   */
  setImage(url: string): this {
    this.embed.image = { url } as WebhookEmbedMedia;
    return this;
  }

  /**
   * Sets the footer of the embed
   * @param text - Footer text (max 2048 characters)
   * @param iconUrl - Optional URL of footer icon
   */
  setFooter(text: string, iconUrl?: string): this {
    const footer: WebhookEmbedFooter = { text };
    if (iconUrl) {
      footer.icon_url = iconUrl;
    }
    this.embed.footer = footer;
    return this;
  }

  /**
   * Sets the timestamp of the embed
   * @param timestamp - Date object or ISO8601 string (defaults to now)
   */
  setTimestamp(timestamp?: Date | string): this {
    if (timestamp instanceof Date) {
      this.embed.timestamp = timestamp.toISOString();
    } else if (typeof timestamp === "string") {
      this.embed.timestamp = timestamp;
    } else {
      this.embed.timestamp = new Date().toISOString();
    }
    return this;
  }

  /**
   * Adds a field to the embed
   * @param name - Field name (max 256 characters)
   * @param value - Field value (max 1024 characters)
   * @param inline - Whether the field should be inline (default: false)
   */
  addField(name: string, value: string, inline?: boolean): this {
    if (!this.embed.fields) {
      this.embed.fields = [];
    }
    const field: WebhookEmbedField = { name, value };
    if (inline !== undefined) {
      field.inline = inline;
    }
    this.embed.fields.push(field);
    return this;
  }

  /**
   * Adds multiple fields to the embed
   * @param fields - Array of field objects
   */
  addFields(...fields: WebhookEmbedField[]): this {
    if (!this.embed.fields) {
      this.embed.fields = [];
    }
    this.embed.fields.push(...fields);
    return this;
  }

  /**
   * Converts the builder to a plain embed object
   */
  toJSON(): WebhookEmbed {
    return { ...this.embed };
  }
}
