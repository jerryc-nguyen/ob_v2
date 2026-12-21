import { describe, it, expect } from "vitest";
import {
  findActiveMentionQuery,
  parseMarkupToDisplay,
  serializeDisplayToMarkup,
} from "../mention-markup";

describe("mention-markup helpers", () => {
  it("parses @[Display](id) into readable @Display and round-trips back cleanly", () => {
    const raw = "Cảm ơn @[Minh Anh](minh-anh) và @[Lan Chi](lan-chi) đã chia sẻ!";
    const { displayText, mentions } = parseMarkupToDisplay(raw);

    expect(displayText).toBe("Cảm ơn @Minh Anh và @Lan Chi đã chia sẻ!");
    expect(mentions.get("Minh Anh")).toBe("minh-anh");
    expect(mentions.get("Lan Chi")).toBe("lan-chi");
    expect(serializeDisplayToMarkup(displayText, mentions)).toBe(raw);
  });

  it("finds active @query at caret and ignores email addresses", () => {
    expect(findActiveMentionQuery("Chào @minh", 10)).toEqual({
      start: 5,
      end: 10,
      query: "minh",
    });
    expect(findActiveMentionQuery("@", 1)).toEqual({
      start: 0,
      end: 1,
      query: "",
    });
    expect(findActiveMentionQuery("email@gmail.com", 10)).toBeNull();
    expect(findActiveMentionQuery("dòng 1 @a\ndòng 2", 16)).toBeNull();
  });
});
