import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BookCoverImage } from "../components/BookCoverImage";

describe("BookCoverImage", () => {
  it("renders fallback placeholder when src is empty or fails to load", () => {
    render(<BookCoverImage src={null} title="Clean Code" />);
    expect(screen.getByText("Clean Code")).toBeInTheDocument();

    const { container } = render(<BookCoverImage src="https://broken.example/img.jpg" title="Dune" />);
    const img = container.querySelector("img");
    expect(img).toBeInTheDocument();
    if (img) fireEvent.error(img);
    expect(screen.getByText("Dune")).toBeInTheDocument();
  });
});
