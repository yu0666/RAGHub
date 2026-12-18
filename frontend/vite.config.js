import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

const backend = "http://127.0.0.1:8080";

export default defineConfig({
    plugins: [vue()],
    server: {
        host: "127.0.0.1",
        port: 5173,
        strictPort: true,
        proxy: {
            "/api": backend,
            "/swagger-ui": backend,
            "/v3/api-docs": backend
        }
    },
    build: {
        outDir: "../target/frontend",
        emptyOutDir: true,
        assetsDir: "workspace-assets"
    }
});
