import { describe, expect, it } from "vitest";
import { EmbedBuilder } from "../src/embed-builder.js";

describe("EmbedBuilder", () => {
  describe("setTitle", () => {
    it("should set title", () => {
      const embed = new EmbedBuilder().setTitle("My Title");
      expect(embed.toJSON().title).toBe("My Title");
    });
  });

  describe("setDescription", () => {
    it("should set description", () => {
      const embed = new EmbedBuilder().setDescription("My Description");
      expect(embed.toJSON().description).toBe("My Description");
    });
  });

  describe("setURL", () => {
    it("should set URL", () => {
      const embed = new EmbedBuilder().setURL("https://example.com");
      expect(embed.toJSON().url).toBe("https://example.com");
    });
  });

  describe("setColor", () => {
    it("should set color from hex string with #", () => {
      const embed = new EmbedBuilder().setColor("#00b0f4");
      expect(embed.toJSON().color).toBe(0x00b0f4);
    });

    it("should set color from hex string without #", () => {
      const embed = new EmbedBuilder().setColor("ff0000");
      expect(embed.toJSON().color).toBe(0xff0000);
    });

    it("should set color from number", () => {
      const embed = new EmbedBuilder().setColor(0x00ff00);
      expect(embed.toJSON().color).toBe(0x00ff00);
    });
  });

  describe("setAuthor", () => {
    it("should set author with name only", () => {
      const embed = new EmbedBuilder().setAuthor("Author Name");
      expect(embed.toJSON().author).toEqual({ name: "Author Name" });
    });

    it("should set author with name and icon", () => {
      const embed = new EmbedBuilder().setAuthor(
        "Author Name",
        "https://example.com/icon.png"
      );
      expect(embed.toJSON().author).toEqual({
        name: "Author Name",
        icon_url: "https://example.com/icon.png",
      });
    });

    it("should set author with all fields", () => {
      const embed = new EmbedBuilder().setAuthor(
        "Author Name",
        "https://example.com/icon.png",
        "https://example.com"
      );
      expect(embed.toJSON().author).toEqual({
        name: "Author Name",
        icon_url: "https://example.com/icon.png",
        url: "https://example.com",
      });
    });
  });

  describe("setThumbnail", () => {
    it("should set thumbnail", () => {
      const embed = new EmbedBuilder().setThumbnail(
        "https://example.com/thumb.png"
      );
      expect(embed.toJSON().thumbnail).toEqual({
        url: "https://example.com/thumb.png",
      });
    });
  });

  describe("setImage", () => {
    it("should set image", () => {
      const embed = new EmbedBuilder().setImage("https://example.com/image.png");
      expect(embed.toJSON().image).toEqual({
        url: "https://example.com/image.png",
      });
    });
  });

  describe("setFooter", () => {
    it("should set footer with text only", () => {
      const embed = new EmbedBuilder().setFooter("Footer text");
      expect(embed.toJSON().footer).toEqual({ text: "Footer text" });
    });

    it("should set footer with text and icon", () => {
      const embed = new EmbedBuilder().setFooter(
        "Footer text",
        "https://example.com/icon.png"
      );
      expect(embed.toJSON().footer).toEqual({
        text: "Footer text",
        icon_url: "https://example.com/icon.png",
      });
    });
  });

  describe("setTimestamp", () => {
    it("should set timestamp to now when no argument", () => {
      const before = new Date().toISOString();
      const embed = new EmbedBuilder().setTimestamp();
      const after = new Date().toISOString();
      const timestamp = embed.toJSON().timestamp;
      expect(timestamp).toBeDefined();
      expect(timestamp! >= before).toBe(true);
      expect(timestamp! <= after).toBe(true);
    });

    it("should set timestamp from Date object", () => {
      const date = new Date("2024-01-01T00:00:00.000Z");
      const embed = new EmbedBuilder().setTimestamp(date);
      expect(embed.toJSON().timestamp).toBe("2024-01-01T00:00:00.000Z");
    });

    it("should set timestamp from string", () => {
      const embed = new EmbedBuilder().setTimestamp("2024-06-15T12:00:00.000Z");
      expect(embed.toJSON().timestamp).toBe("2024-06-15T12:00:00.000Z");
    });
  });

  describe("addField", () => {
    it("should add a field", () => {
      const embed = new EmbedBuilder().addField("Name", "Value");
      expect(embed.toJSON().fields).toEqual([{ name: "Name", value: "Value" }]);
    });

    it("should add inline field", () => {
      const embed = new EmbedBuilder().addField("Name", "Value", true);
      expect(embed.toJSON().fields).toEqual([
        { name: "Name", value: "Value", inline: true },
      ]);
    });

    it("should add multiple fields", () => {
      const embed = new EmbedBuilder()
        .addField("Field 1", "Value 1", true)
        .addField("Field 2", "Value 2");
      expect(embed.toJSON().fields).toEqual([
        { name: "Field 1", value: "Value 1", inline: true },
        { name: "Field 2", value: "Value 2" },
      ]);
    });
  });

  describe("addFields", () => {
    it("should add multiple fields at once", () => {
      const embed = new EmbedBuilder().addFields(
        { name: "Field 1", value: "Value 1" },
        { name: "Field 2", value: "Value 2", inline: true }
      );
      expect(embed.toJSON().fields).toEqual([
        { name: "Field 1", value: "Value 1" },
        { name: "Field 2", value: "Value 2", inline: true },
      ]);
    });
  });

  describe("method chaining", () => {
    it("should support full method chaining like discord-webhook-node", () => {
      const embed = new EmbedBuilder()
        .setTitle("My title here")
        .setAuthor(
          "Author here",
          "https://cdn.discordapp.com/embed/avatars/0.png",
          "https://www.google.com"
        )
        .setURL("https://www.google.com")
        .addField("First field", "this is inline", true)
        .addField("Second field", "this is not inline")
        .setColor("#00b0f4")
        .setThumbnail("https://cdn.discordapp.com/embed/avatars/0.png")
        .setDescription("Oh look a description :)")
        .setImage("https://cdn.discordapp.com/embed/avatars/0.png")
        .setFooter(
          "Hey its a footer",
          "https://cdn.discordapp.com/embed/avatars/0.png"
        )
        .setTimestamp();

      const json = embed.toJSON();
      expect(json.title).toBe("My title here");
      expect(json.description).toBe("Oh look a description :)");
      expect(json.url).toBe("https://www.google.com");
      expect(json.color).toBe(0x00b0f4);
      expect(json.author).toEqual({
        name: "Author here",
        icon_url: "https://cdn.discordapp.com/embed/avatars/0.png",
        url: "https://www.google.com",
      });
      expect(json.thumbnail).toEqual({
        url: "https://cdn.discordapp.com/embed/avatars/0.png",
      });
      expect(json.image).toEqual({
        url: "https://cdn.discordapp.com/embed/avatars/0.png",
      });
      expect(json.footer).toEqual({
        text: "Hey its a footer",
        icon_url: "https://cdn.discordapp.com/embed/avatars/0.png",
      });
      expect(json.fields).toEqual([
        { name: "First field", value: "this is inline", inline: true },
        { name: "Second field", value: "this is not inline" },
      ]);
      expect(json.timestamp).toBeDefined();
    });
  });

  describe("toJSON", () => {
    it("should return a copy of the embed", () => {
      const embed = new EmbedBuilder().setTitle("Test");
      const json1 = embed.toJSON();
      const json2 = embed.toJSON();
      expect(json1).toEqual(json2);
      expect(json1).not.toBe(json2);
    });
  });
});
