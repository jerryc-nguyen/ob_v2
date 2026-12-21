import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BookCoverImage } from "../components/BookCoverImage";

describe("BookCoverImage", () => {
  it("renders fallback placeholder when src is empty or fails to load", () => {
    const { container: emptyContainer } = render(<BookCoverImage src={null} title="Clean Code" />);
    expect(screen.getByText("Clean Code")).toBeInTheDocument();
    const fallbackRoot = emptyContainer.firstElementChild;
    expect(fallbackRoot).toHaveClass("aspect-[2/3]", "overflow-hidden", "relative");

    const { container } = render(<BookCoverImage src="https://broken.example/img.jpg" title="Dune" />);
    const img = container.querySelector("img");
    expect(img).toBeInTheDocument();
    if (img) fireEvent.error(img);
    expect(screen.getByText("Dune")).toBeInTheDocument();
  });
});
