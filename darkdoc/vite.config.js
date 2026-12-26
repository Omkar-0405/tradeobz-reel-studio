import { defineConfig } from "vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: __dirname,
  base: "./",
  server: {
    port: 5176,
    strictPort: false,
  },
  build: {
    outDir: path.resolve(__dirname, "../dist-darkdoc"),
    emptyOutDir: true,
    target: "es2022",
  },
});
