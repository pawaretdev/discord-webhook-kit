import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock,
} from "vitest";
import { AlertClient, AlertColors } from "../src/alert-client.js";
import * as rateLimitModule from "../src/rate-limit.js";

vi.mock("../src/rate-limit.js", () => ({
  sendWithRateLimitHandling: vi.fn(),
}));

const VALID_WEBHOOK_URL =
  "https://discord.com/api/webhooks/1234567890/abcdefghijklmnopqrstuvwxyz";

const mockResponse = {
  id: "1234567890",
  type: 0,
  content: "",
  channel_id: "9876543210",
  author: {
    id: "1111111111",
    username: "Alert",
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

describe("AlertClient", () => {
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
    it("should create instance with default options", () => {
      const alert = new AlertClient(VALID_WEBHOOK_URL);
      expect(alert).toBeInstanceOf(AlertClient);
    });

    it("should accept appName and environment options", () => {
      const alert = new AlertClient(VALID_WEBHOOK_URL, {
        appName: "My App",
        environment: "production",
      });
      expect(alert).toBeInstanceOf(AlertClient);
    });
  });

  describe("info", () => {
    it("should send info alert with blue color", async () => {
      const alert = new AlertClient(VALID_WEBHOOK_URL, {
        appName: "Test App",
      });
      await alert.info("Test message");
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              title: "[INFO] Test App",
              color: AlertColors.INFO,
              description: "Test message",
            }),
          ]),
        }),
        expect.any(Object)
      );
    });

    it("should include environment in title", async () => {
      const alert = new AlertClient(VALID_WEBHOOK_URL, {
        appName: "Test App",
        environment: "staging",
      });
      await alert.info("Test message");
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              title: "[INFO] Test App [Staging]",
            }),
          ]),
        }),
        expect.any(Object)
      );
    });

    it("should include custom fields", async () => {
      const alert = new AlertClient(VALID_WEBHOOK_URL);
      await alert.info("Test", {
        fields: [{ name: "User", value: "John" }],
      });
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              fields: expect.arrayContaining([
                expect.objectContaining({ name: "User", value: "John" }),
              ]),
            }),
          ]),
        }),
        expect.any(Object)
      );
    });
  });

  describe("success", () => {
    it("should send success alert with green color", async () => {
      const alert = new AlertClient(VALID_WEBHOOK_URL);
      await alert.success("Operation completed");
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              color: AlertColors.SUCCESS,
            }),
          ]),
        }),
        expect.any(Object)
      );
    });
  });

  describe("warn", () => {
    it("should send warn alert with yellow color", async () => {
      const alert = new AlertClient(VALID_WEBHOOK_URL);
      await alert.warn("Warning message");
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              color: AlertColors.WARN,
            }),
          ]),
        }),
        expect.any(Object)
      );
    });
  });

  describe("error", () => {
    it("should send error alert with red color", async () => {
      const alert = new AlertClient(VALID_WEBHOOK_URL);
      await alert.error("Error message");
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              color: AlertColors.ERROR,
            }),
          ]),
        }),
        expect.any(Object)
      );
    });

    it("should auto-format Error object", async () => {
      const alert = new AlertClient(VALID_WEBHOOK_URL, {
        appName: "Test App",
      });
      const error = new Error("Something went wrong");
      await alert.error(error);
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              title: "[ERROR] Test App",
              description: expect.stringContaining("Error: Something went wrong"),
            }),
          ]),
        }),
        expect.any(Object)
      );
    });

    it("should include error code and status if present", async () => {
      const alert = new AlertClient(VALID_WEBHOOK_URL);
      const error = new Error("Database error") as Error & {
        code: string;
        status: number;
      };
      error.code = "ECONNREFUSED";
      error.status = 500;
      await alert.error(error);
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              fields: expect.arrayContaining([
                expect.objectContaining({ name: "code", value: "ECONNREFUSED" }),
                expect.objectContaining({ name: "status", value: "500" }),
              ]),
            }),
          ]),
        }),
        expect.any(Object)
      );
    });

    it("should include stack trace in description", async () => {
      const alert = new AlertClient(VALID_WEBHOOK_URL);
      const error = new Error("Test error");
      await alert.error(error);
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              description: expect.stringContaining("```"),
            }),
          ]),
        }),
        expect.any(Object)
      );
    });

    it("should handle string message with error option", async () => {
      const alert = new AlertClient(VALID_WEBHOOK_URL);
      const error = new Error("Underlying error");
      await alert.error("Operation failed", { error });
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              description: expect.stringContaining("Operation failed"),
            }),
          ]),
        }),
        expect.any(Object)
      );
    });

    it("should handle non-Error objects", async () => {
      const alert = new AlertClient(VALID_WEBHOOK_URL);
      await alert.error("Something went wrong", {
        error: { custom: "error object" },
      });
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              fields: expect.arrayContaining([
                expect.objectContaining({
                  name: "Error",
                  value: expect.stringContaining("[object Object]"),
                }),
              ]),
            }),
          ]),
        }),
        expect.any(Object)
      );
    });
  });

  describe("timestamp", () => {
    it("should include timestamp in all alerts", async () => {
      const alert = new AlertClient(VALID_WEBHOOK_URL);
      await alert.info("Test");
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              timestamp: expect.any(String),
            }),
          ]),
        }),
        expect.any(Object)
      );
    });
  });

  describe("field trimming", () => {
    it("should trim long field values", async () => {
      const alert = new AlertClient(VALID_WEBHOOK_URL);
      const longValue = "x".repeat(2000);
      await alert.info("Test", {
        fields: [{ name: "Long", value: longValue }],
      });
      expect(sendMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          embeds: expect.arrayContaining([
            expect.objectContaining({
              fields: expect.arrayContaining([
                expect.objectContaining({
                  name: "Long",
                  value: expect.stringMatching(/^x+…$/),
                }),
              ]),
            }),
          ]),
        }),
        expect.any(Object)
      );
    });
  });
});
