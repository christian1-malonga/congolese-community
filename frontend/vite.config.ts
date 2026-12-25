import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "localhost",
    // The address allowed for the Google sign-in: never move silently to another port.
    port: 5173,
    strictPort: true,
    proxy: Object.fromEntries(['/api', '/media'].map((prefix) => [prefix, {
      target: 'http://127.0.0.1:8000',
      changeOrigin: false,
    }])),
  },
  plugins: [react()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(process.cwd(), "./src"),
    },
  },
  optimizeDeps: {
    // jspdf is loaded on demand: preparing it at startup makes the first PDF work in development.
    include: ["@react-oauth/google", "jspdf"],
  },
  build: {
    commonjsOptions: {
      transformMixedEsModules: true,
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (/(^|\/node_modules\/)(react|react-dom|react-router|react-router-dom|scheduler|use-sync-external-store)(\/|$)/.test(id)) return 'react-vendor';
          // Loaded only when a member asks for a PDF.
          if (/node_modules\/(jspdf|fflate|fast-png|iobuffer|pako|html2canvas|canvg|dompurify|core-js|rgbcolor|stackblur-canvas|svg-pathdata|raf|performance-now|regenerator-runtime)\//.test(id)) return undefined;
          if (/framer-motion/.test(id)) return 'motion-vendor';
          if (/recharts|d3-/.test(id)) return 'charts-vendor';
          if (/react-icons|lucide-react/.test(id)) return 'icons-vendor';
          if (/i18next|react-i18next/.test(id)) return 'i18n-vendor';
          // Other libraries follow the page that uses them, so a visitor only
          // downloads what the page they open needs.
          return undefined;
        },
      },
    },
  },
}));
