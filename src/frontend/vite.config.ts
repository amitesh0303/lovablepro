import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/prompt": "http://localhost:3000",
      "/files": "http://localhost:3000",
      "/file": "http://localhost:3000",
      "/health": "http://localhost:3000",
    },
  },
});
