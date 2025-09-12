import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const root = resolve(__dirname, 'src');
const outDir = resolve(__dirname, 'dist');

// Create HTML plugin to ensure proper script injection
function htmlPlugin() {
  return {
    name: 'html-transform',
    transformIndexHtml(html, { path }) {
      // Get the base filename without extension
      const name = path.split('/').pop()?.replace('.html', '') || 'index';
      // For HTML files, we need to add the script tag if it doesn't exist
      if (path.endsWith('.html') && !html.includes(`<script type="module"`)) {
        return html.replace(
          '</body>',
          `  <script type="module" src="${name}.js"></script>\n  </body>`
        );
      }
      return html;
    },
  };
}

// Read and process manifest
const manifest = JSON.parse(
  require('fs').readFileSync(resolve(__dirname, 'manifest.json'), 'utf-8')
);

// Update manifest paths
const processedManifest = {
  ...manifest,
  background: {
    ...manifest.background,
    type: 'module',
    service_worker: 'background.js',
  },
  content_scripts: [
    {
      matches: ['<all_urls>'],
      js: ['content.js'],
      run_at: 'document_start',
    },
  ],
  action: {
    ...manifest.action,
    default_popup: 'popup.html',
  },
  options_page: 'settings.html',
};

export default defineConfig({
  root,
  publicDir: resolve(root, 'public'),
  plugins: [
    react(),
    htmlPlugin()
  ],
  build: {
    outDir,
    emptyOutDir: true,
    rollupOptions: {
      input: {
        background: resolve(root, 'background.ts'),
        content: resolve(root, 'content.tsx'),
        popup: resolve(root, 'popup/index.html'),
        settings: resolve(root, 'settings/index.html'),
        delay: resolve(root, 'delay.tsx'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        // Ensure files are placed in the correct directories
        assetFileNames: (assetInfo) => {
          const info = assetInfo.name?.split('.');
          if (!info || info.length === 0) return 'assets/[name]-[hash][extname]';
          
          const ext = info[info.length - 1].toLowerCase();
          
          if (ext === 'css') {
            return 'assets/[name]-[hash][extname]';
          }
          
          if (['png', 'jpg', 'jpeg', 'gif', 'svg'].includes(ext)) {
            return 'assets/icons/[name][extname]';
          }
          
          return 'assets/[name]-[hash][extname]';
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': root,
    },
    extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'],
  },
  optimizeDeps: {
    esbuildOptions: {
      loader: {
        '.ts': 'tsx',
      },
    },
  },
  esbuild: {
    loader: 'tsx',
  },
});
