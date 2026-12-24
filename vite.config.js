import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    root: "client",
    build: { outDir: "../dist", emptyOutDir: true },
    server: { proxy: { "/api": "http://localhost:" + (env.PORT || 3001) } },
  };
});
