import { copyFileSync, cpSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";

// Pages served without a trailing slash, as /order and /water-test.
const PAGES = ["order", "water-test"];

function rewritePages(req, _res, next) {
  const page = PAGES.find((name) => req.url === "/" + name || req.url?.startsWith("/" + name + "?"));
  if (page) req.url = "/" + page + "/" + req.url.slice(page.length + 1);
  next();
}

function copyRootAssets() {
  return {
    name: "copy-root-assets",
    configureServer(server) {
      server.middlewares.use(rewritePages);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewritePages);
    },
    closeBundle() {
      cpSync(resolve(import.meta.dirname, "assets"), resolve(import.meta.dirname, "dist/assets"), {
        recursive: true,
      });
      PAGES.forEach((page) => copyFileSync(
        resolve(import.meta.dirname, "dist", page, "index.html"),
        resolve(import.meta.dirname, "dist", page + ".html"),
      ));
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
        ...Object.fromEntries(PAGES.map((page) => [page, resolve(import.meta.dirname, page, "index.html")])),
      },
    },
  },
});
