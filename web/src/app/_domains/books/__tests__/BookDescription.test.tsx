import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BookDescription } from "../components/BookDescription";

describe("BookDescription", () => {
  it("renders sanitized HTML tags without raw tag text and strips XSS scripts", () => {
    const html = `<p><strong>Điều Kỳ Diệu Của Tiệm Tạp Hóa</strong></p>
<p>Một đêm vội vã lẩn trốn...</p><script>alert("xss")</script>`;

    const { container } = render(<BookDescription content={html} />);

    expect(screen.getByText("Điều Kỳ Diệu Của Tiệm Tạp Hóa")).toBeInTheDocument();
    expect(screen.getByText("Một đêm vội vã lẩn trốn...")).toBeInTheDocument();
    expect(container.querySelector("strong")).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
    expect(container.textContent).not.toContain("<p>");
    expect(container.textContent).not.toContain("<strong>");
  });

  it("renders plain text descriptions preserving line breaks without toggle when short", () => {
    render(<BookDescription content={"Dòng 1\nDòng 2"} />);
    expect(screen.getByText(/Dòng 1/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Xem thêm/i })).not.toBeInTheDocument();
  });

  it("collapses long HTML descriptions and toggles expand/collapse", () => {
    const longHtml = `<p><strong>Điều Kỳ Diệu Của Tiệm Tạp Hóa (Tái Bản 2018)</strong></p>
<p>Một đêm vội vã lẩn trốn sau phi vụ khoắng đồ nhà người, Atsuya, Shota và Kouhei đã rẽ vào lánh tạm trong một căn nhà hoang bên con dốc vắng người qua lại. Căn nhà có vẻ khi xưa là một tiệm tạp hóa với biển hiệu cũ kỹ bám đầy bồ hóng, khiến người ta khó lòng đọc được trên đó viết gì. Định bụng nghỉ tạm một đêm rồi sáng hôm sau chuồn sớm, cả ba không ngờ chờ đợi cả bọn sẽ là một đêm không ngủ.</p>
<p>Tài kể chuyện hơn người đã giúp Keigo khéo léo thay đổi các mốc dấu thời gian và không gian, chắp nối những câu chuyện tưởng chừng hoàn toàn riêng rẽ thành một kết cấu chặt chẽ.</p>`;

    render(<BookDescription content={longHtml} />);

    const expandBtn = screen.getByRole("button", { name: /Xem thêm mô tả/i });
    expect(expandBtn).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(expandBtn);
    const collapseBtn = screen.getByRole("button", { name: /Thu gọn/i });
    expect(collapseBtn).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(collapseBtn);
    expect(screen.getByRole("button", { name: /Xem thêm mô tả/i })).toBeInTheDocument();
  });
});
