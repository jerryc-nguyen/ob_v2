import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@app": path.resolve(__dirname, "./src/app"),
      "@components": path.resolve(__dirname, "./src/components"),
      "@common": path.resolve(__dirname, "./src/common"),
      "@domain": path.resolve(__dirname, "./src/app/_domains"),
      "@frontend": path.resolve(__dirname, "./src/app/(frontend)/_components"),
      "@dashboard": path.resolve(__dirname, "./src/app/dashboard/_components"),
    },
  },
});
