import { EDITOR_PATH } from "@foundry/editor/server"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// Files keep the path apps forward, so the Worker can serve a request unchanged.
export default defineConfig({
  base: EDITOR_PATH,
  build: { outDir: `dist${EDITOR_PATH}`, emptyOutDir: true },
  plugins: [react(), tailwindcss()],
})
