import path from "node:path"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

// Packages only reachable from the lazy PDF backup export (jsPDF / qrcode trees).
const PDF_ONLY_DEPS = [
  "jspdf",
  "qrcode",
  "dijkstrajs",
  "@babel/runtime",
  "fflate",
  "fast-png",
  "canvg",
  "core-js",
  "dompurify",
  "html2canvas",
  "css-line-break",
  "iobuffer",
  "pako",
  "performance-now",
  "raf",
  "rgbcolor",
  "stackblur-canvas",
  "svg-pathdata",
  "text-segmentation",
  "utrie",
]

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: "0.0.0.0",
    allowedHosts: true,
  },
  preview: {
    host: "0.0.0.0",
    allowedHosts: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return
          if (id.includes("d3-") || id.includes("motion") || id.includes("@number-flow")) {
            return "charts"
          }
          if (id.includes("@supabase")) {
            return "supabase"
          }
          // PDF engine deps (jsPDF + qrcode + their transitive packages) must stay
          // out of the eagerly-loaded vendor chunk. Returning nothing lets Rollup
          // fold them into the async chunk created by the dynamic import() in
          // src/lib/pdf-backup.ts, keeping them off the initial page load.
          if (PDF_ONLY_DEPS.some((name) => id.includes(`node_modules/${name}`))) {
            return
          }
          if (id.includes("@radix-ui") || id.includes("sonner") || id.includes("lucide-react")) {
            return "ui"
          }
          return "vendor"
        },
      },
    },
  },
})
