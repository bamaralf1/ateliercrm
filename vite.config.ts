import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
  root: '.',
  publicDir: 'public',
  base: './',
  define: {
    __VUE_PROD_DEVTOOLS__: false,
    __VUE_OPTIONS_API__: true,
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    target: 'es2020',
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
        manualChunks: (id) => {
          if (id.includes('node_modules')) {
            if (id.includes('lucide')) return 'vendor-lucide';
            if (id.includes('chart.js')) return 'vendor-chart';
            if (id.includes('jspdf') || id.includes('html2canvas')) return 'vendor-pdf';
            if (id.includes('qrcode-generator')) return 'vendor-qr';
            if (id.includes('d3')) return 'vendor-d3';
            return 'vendor';
          }
          if (id.includes('/views/catalogo-view.ts')) return 'views-catalog';
          if (id.includes('/views/dashboard-view.ts')) return 'views-dashboard';
          if (id.includes('/views/precificador-view.ts')) return 'views-precificador';
          if (id.includes('/views/pipeline-view.ts')) return 'views-pipeline';
          if (id.includes('/views/analytics-view.ts')) return 'views-analytics';
          if (id.includes('/views/misturador-view.ts')) return 'views-misturador';
          if (id.includes('/views/comparador-view.ts')) return 'views-comparador';
          if (id.includes('/views/relatorios-fiscais-view.ts')) return 'views-fiscais';
        },
      },
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler',
      },
    },
  },
  server: {
    port: 3000,
    open: true,
  },
})
