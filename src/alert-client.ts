import { WebhookClient } from "./client.js";
import { EmbedBuilder } from "./embed-builder.js";
import type {
  WebhookClientOptions,
  WebhookEmbedField,
  WebhookResponse,
} from "./types/index.js";

/**
 * Discord embed field limits
 */
const LIMITS = {
  FIELD_VALUE: 1024,
  DESCRIPTION: 4096,
  MAX_FIELDS: 25,
} as const;

/**
 * Alert level colors
 */
export const AlertColors = {
  INFO: 0x3498db,
  SUCCESS: 0x00ff1d,
  WARN: 0xf1c40f,
  ERROR: 0xff0000,
} as const;

/**
 * Alert level type
 */
export type AlertLevel = "info" | "success" | "warn" | "error";

/**
 * Options for AlertClient constructor
 */
export interface AlertClientOptions extends WebhookClientOptions {
  /** Application name to display in alert title */
  appName?: string;
  /** Environment name (e.g., "production", "staging") */
  environment?: string;
}

/**
 * Options for alert methods
 */
export interface AlertOptions {
  /** Additional description text */
  description?: string;
  /** Custom fields to include */
  fields?: WebhookEmbedField[];
  /** Error object to format and include */
  error?: unknown;
}

/**
 * Trims a string to a maximum length, adding ellipsis if truncated
 */
function trim(value: unknown, maxLength: number = LIMITS.FIELD_VALUE): string {
  const str = String(value ?? "");
  if (str.length <= maxLength) {
    return str;
  }
  return str.slice(0, maxLength - 1) + "…";
}

/**
 * Capitalizes the first letter of a string
 */
function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/**
 * Converts an Error object to Discord embed fields and stack trace
 */
function errorToEmbed(err: unknown): {
  fields: WebhookEmbedField[];
  stackBlock?: string;
} {
  if (!(err instanceof Error)) {
    return {
      fields: [{ name: "Error", value: trim(err) }],
    };
  }
  const fields: WebhookEmbedField[] = [
    { name: "Error", value: trim(`${err.name}: ${err.message}`) },
  ];
  const anyErr = err as unknown as Record<string, unknown>;
  if (anyErr["code"] !== undefined) {
    fields.push({ name: "code", value: trim(anyErr["code"]) });
  }
  if (anyErr["status"] !== undefined) {
    fields.push({ name: "status", value: trim(anyErr["status"]) });
  }
  const stackBlock = err.stack
    ? "```" + trim(err.stack, LIMITS.DESCRIPTION - 6) + "```"
    : undefined;
  return { fields, stackBlock };
}

/**
 * Alert client for sending formatted alerts to Discord
 *
 * Provides convenience methods for sending info, success, warn, and error
 * alerts with consistent formatting and automatic Error object handling.
 *
 * @example
 * ```typescript
 * const alert = new AlertClient(WEBHOOK_URL, {
 *   appName: "My API",
 *   environment: "production",
 * });
 *
 * // Simple alerts
 * await alert.info("User logged in");
 * await alert.success("Payment completed");
 * await alert.warn("High memory usage");
 *
 * // Error with auto-formatting
 * try {
 *   await someOperation();
 * } catch (err) {
 *   await alert.error(err);
 * }
 * ```
 */
export class AlertClient extends WebhookClient {
  private readonly appName: string;
  private readonly environment: string;

  /**
   * Creates a new AlertClient instance
   *
   * @param webhookUrl - The Discord webhook URL
   * @param options - Configuration options
   */
  constructor(webhookUrl: string, options: AlertClientOptions = {}) {
    super(webhookUrl, options);
    this.appName = options.appName ?? "Alert";
    this.environment = options.environment ?? "";
  }

  /**
   * Builds the alert title with level, app name, and environment
   */
  private buildTitle(level: AlertLevel): string {
    const levelTag = `[${level.toUpperCase()}]`;
    const envTag = this.environment ? ` [${capitalize(this.environment)}]` : "";
    return `${levelTag} ${this.appName}${envTag}`;
  }

  /**
   * Sends an alert with the specified level
   */
  private async sendAlert(
    level: AlertLevel,
    message: string,
    options: AlertOptions = {}
  ): Promise<WebhookResponse> {
    const color = AlertColors[level.toUpperCase() as keyof typeof AlertColors];
    const embed = new EmbedBuilder()
      .setTitle(this.buildTitle(level))
      .setColor(color)
      .setTimestamp();
    const descriptionParts: string[] = [message];
    const allFields: WebhookEmbedField[] = [...(options.fields ?? [])];
    if (options.error) {
      const errorData = errorToEmbed(options.error);
      allFields.push(...errorData.fields);
      if (errorData.stackBlock) {
        descriptionParts.push(errorData.stackBlock);
      }
    }
    if (options.description) {
      descriptionParts.push(options.description);
    }
    const finalDescription = trim(
      descriptionParts.filter(Boolean).join("\n\n"),
      LIMITS.DESCRIPTION
    );
    embed.setDescription(finalDescription);
    for (const field of allFields.slice(0, LIMITS.MAX_FIELDS)) {
      embed.addField(field.name, trim(field.value), field.inline);
    }
    return this.send({ embeds: [embed] });
  }

  /**
   * Sends an info-level alert (blue)
   *
   * @param message - The alert message
   * @param options - Additional options
   *
   * @example
   * ```typescript
   * await alert.info("User logged in", {
   *   fields: [{ name: "User ID", value: "12345" }]
   * });
   * ```
   */
  async info(
    message: string,
    options?: AlertOptions
  ): Promise<WebhookResponse> {
    return this.sendAlert("info", message, options);
  }

  /**
   * Sends a success-level alert (green)
   *
   * @param message - The alert message
   * @param options - Additional options
   *
   * @example
   * ```typescript
   * await alert.success("Payment completed", {
   *   fields: [
   *     { name: "Amount", value: "$100.00" },
   *     { name: "Order ID", value: "ORD-123" }
   *   ]
   * });
   * ```
   */
  async success(
    message: string,
    options?: AlertOptions
  ): Promise<WebhookResponse> {
    return this.sendAlert("success", message, options);
  }

  /**
   * Sends a warning-level alert (yellow)
   *
   * @param message - The alert message
   * @param options - Additional options
   *
   * @example
   * ```typescript
   * await alert.warn("High memory usage detected", {
   *   fields: [{ name: "Usage", value: "85%" }]
   * });
   * ```
   */
  async warn(
    message: string,
    options?: AlertOptions
  ): Promise<WebhookResponse> {
    return this.sendAlert("warn", message, options);
  }

  /**
   * Sends an error-level alert (red)
   *
   * Can accept either an Error object or a string message.
   * Error objects are automatically formatted with name, message,
   * code, status, and stack trace.
   *
   * @param errorOrMessage - Error object or message string
   * @param options - Additional options
   *
   * @example
   * ```typescript
   * // With Error object
   * try {
   *   await riskyOperation();
   * } catch (err) {
   *   await alert.error(err);
   * }
   *
   * // With message and separate error
   * await alert.error("Database operation failed", {
   *   error: caughtError,
   *   fields: [{ name: "Query", value: "SELECT * FROM users" }]
   * });
   * ```
   */
  async error(
    errorOrMessage: Error | string,
    options: AlertOptions = {}
  ): Promise<WebhookResponse> {
    if (errorOrMessage instanceof Error) {
      const errorData = errorToEmbed(errorOrMessage);
      const message = `${errorOrMessage.name}: ${errorOrMessage.message}`;
      const mergedFields = [
        ...errorData.fields.slice(1),
        ...(options.fields ?? []),
      ];
      const descParts = [errorData.stackBlock, options.description].filter(
        Boolean
      );
      return this.sendAlert("error", message, {
        ...options,
        fields: mergedFields,
        description: descParts.join("\n\n") || undefined,
        error: undefined,
      });
    }
    return this.sendAlert("error", errorOrMessage, options);
  }
}
