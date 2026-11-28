import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    proxy: Object.fromEntries(['/api', '/media'].map((prefix) => [prefix, {
      target: 'http://127.0.0.1:8000',
      changeOrigin: false,
      configure: (proxy) => proxy.on('proxyReq', (proxyRequest, request) => {
        const forwarded = request.headers['x-forwarded-proto'];
        const protocol = (Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0])?.trim()
          || request.headers.origin?.split('://')[0]
          || 'http';
        proxyRequest.setHeader('X-Forwarded-Proto', protocol);
      }),
    }])),
  },
  plugins: [react()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(process.cwd(), "./src"),
    },
  },
  optimizeDeps: {
    include: ["@react-oauth/google"],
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
          if (/framer-motion/.test(id)) return 'motion-vendor';
          if (/recharts|d3-/.test(id)) return 'charts-vendor';
          if (/react-icons|lucide-react/.test(id)) return 'icons-vendor';
          if (/i18next|react-i18next/.test(id)) return 'i18n-vendor';
          return 'vendor';
        },
      },
    },
  },
}));
