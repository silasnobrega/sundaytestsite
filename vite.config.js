import { copyFileSync, cpSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";

function rewriteOrder(req, _res, next) {
  if (req.url === "/order" || req.url?.startsWith("/order?")) {
    req.url = "/order/" + req.url.slice("/order".length);
  }
  next();
}

function copyRootAssets() {
  return {
    name: "copy-root-assets",
    configureServer(server) {
      server.middlewares.use(rewriteOrder);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewriteOrder);
    },
    closeBundle() {
      cpSync(resolve(import.meta.dirname, "assets"), resolve(import.meta.dirname, "dist/assets"), {
        recursive: true,
      });
      copyFileSync(
        resolve(import.meta.dirname, "dist/order/index.html"),
        resolve(import.meta.dirname, "dist/order.html"),
      );
    },
  };
}

export default defineConfig({
  appType: "mpa",
  plugins: [copyRootAssets()],
  server: {
    port: 5173,
    open: false,
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        order: resolve(import.meta.dirname, "order/index.html"),
      },
    },
  },
});
