import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Button } from "../button";
import { Tabs, TabsList, TabsTrigger } from "../tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../dialog";

describe("Medium shadcn/ui + Radix primitives", () => {
  it("renders pill Button with Medium default and dark variants", () => {
    const { rerender } = render(<Button>Đăng bài</Button>);
    const btn = screen.getByRole("button", { name: "Đăng bài" });
    expect(btn.className).toContain("rounded-full");
    expect(btn.className).toContain("#1A8917");

    rerender(<Button variant="dark">Bắt đầu đọc</Button>);
    expect(screen.getByRole("button", { name: "Bắt đầu đọc" }).className).toContain("#191919");
  });

  it("switches Radix Tabs and fires onValueChange", () => {
    const onValueChange = vi.fn();
    render(
      <Tabs value="latest" onValueChange={onValueChange}>
        <TabsList>
          <TabsTrigger value="latest">Mới nhất</TabsTrigger>
          <TabsTrigger value="popular">Phổ biến</TabsTrigger>
        </TabsList>
      </Tabs>
    );

    const popularTab = screen.getByRole("tab", { name: "Phổ biến" });
    fireEvent.mouseDown(popularTab);
    fireEvent.click(popularTab);
    expect(onValueChange).toHaveBeenCalledWith("popular");
  });

  it("renders Radix Dialog content when open and calls onOpenChange(false) on Escape", () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Chào mừng trở lại</DialogTitle>
            <DialogDescription>Đăng nhập vào OBook</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByText("Chào mừng trở lại")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
