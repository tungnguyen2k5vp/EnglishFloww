import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig(({ mode }) => {
  const { EF_SERVICE_PORT = "4180" } = loadEnv(mode, process.cwd(), "EF_");
  const proxy = { "/api": `http://127.0.0.1:${Number(EF_SERVICE_PORT) || 4180}` };
  return { plugins: [react()], server: { proxy }, preview: { proxy },
    build: { rollupOptions: { input: { web: "index.html", mobile: "mobile.html" } } } };
});
