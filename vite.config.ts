import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { loadPrototypesFromSheet } from "./api/prototypes.ts";

function prototypesApiPlugin(): Plugin {
  return {
    name: "reachus-prototypes-api",
    configureServer(server) {
      server.middlewares.use("/api/prototypes", async (_req, res) => {
        try {
          const data = await loadPrototypesFromSheet();
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(data));
        } catch (err) {
          res.statusCode = 502;
          res.setHeader("Content-Type", "application/json");
          res.end(
            JSON.stringify({
              error:
                err instanceof Error ? err.message : "Unable to load Google Spreadsheet.",
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), prototypesApiPlugin()],
  server: {
    port: 5173,
  },
});
