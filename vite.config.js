import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (id.includes("@supabase")) return "vendor-supabase";
          if (id.includes("framer-motion")) return "vendor-motion";
          if (
            id.includes("lucide-react") ||
            id.includes("radix-ui") ||
            id.includes("clsx") ||
            id.includes("tailwind-merge") ||
            id.includes("class-variance-authority")
          ) {
            return "vendor-ui";
          }
          if (
            id.includes("react-router") ||
            id.includes("@remix-run/router") ||
            id.includes("react-dom") ||
            /[\\/]react[\\/]/.test(id)
          ) {
            return "vendor-react";
          }
        },
      },
    },
  },
});