import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // monaco-editor ships large ESM worker entry points; let Vite pre-bundle them.
  optimizeDeps: {
    include: ["monaco-editor"],
  },
});
