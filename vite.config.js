import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        home: resolve(__dirname, 'home.html'),
      },
    },
    outDir: 'dist',
    emptyOutDir: true,
    assetsDir: 'assets',
    sourcemap: false,  // No sourcemaps for security
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,   // Remove console.* calls
        drop_debugger: true,  // Remove debugger statements
        passes: 2,
        ecma: 2020,
      },
      mangle: {
        toplevel: true,
      },
      format: {
        comments: false,
      },
    },
  },
  server: {
    port: 5173,
  },
});
