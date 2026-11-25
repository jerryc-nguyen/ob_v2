import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { SafeReviewContent } from "../components/SafeReviewContent";

describe("SafeReviewContent", () => {
  it("strips unsafe script tags and event handlers from legacy HTML", () => {
    const { container } = render(
      <SafeReviewContent html={'<p>Great book!</p><script>alert("xss")</script><img src="x" onerror="alert(1)" />'} />
    );
    expect(container.innerHTML).toContain("Great book!");
    expect(container.querySelector("script")).toBeNull();
    const img = container.querySelector("img");
    expect(img?.getAttribute("onerror")).toBeNull();
  });
});
