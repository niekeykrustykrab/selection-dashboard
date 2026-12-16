import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const FRAME_CSP = "frame-ancestors *";

function frameHeaders(): Plugin {
  const set = (res: { setHeader: (k: string, v: string) => void }) => {
    res.setHeader("Content-Security-Policy", FRAME_CSP);
  };
  return {
    name: "feishu-frame-headers",
    configureServer(server) {
      server.middlewares.use((_req, res, next) => {
        set(res);
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((_req, res, next) => {
        set(res);
        next();
      });
    },
  };
}

export default defineConfig({
  // GitHub Pages project site: https://niekeykrustykrab.github.io/selection-dashboard/
  base: "/selection-dashboard/",
  plugins: [react(), frameHeaders()],
  server: { host: "0.0.0.0", port: 5173 },
  preview: { host: "0.0.0.0", port: 4173 },
});
