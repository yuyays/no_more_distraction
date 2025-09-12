import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";
import { writeFileSync, mkdirSync, existsSync, readFileSync, statSync, readdirSync, copyFileSync, unlinkSync, rmdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join, basename } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const root = resolve(__dirname, "src");
const outDir = resolve(__dirname, "dist");

// HTML Plugin to ensure proper script injection
function htmlPlugin() {
  return {
    name: 'html-transform',
    transformIndexHtml(html, { path }) {
      const name = path.split('/').pop()?.replace('.html', '') || 'index';
      if (!html.includes(`<script type="module"`)) {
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
  readFileSync(resolve(__dirname, "manifest.json"), "utf-8")
);

// Update manifest paths
const processedManifest = {
  ...manifest,
  background: {
    ...manifest.background,
    type: "module",
    service_worker: "background.js",
  },
  content_scripts: [
    {
      matches: ["<all_urls>"],
      js: ["content.js"],
      run_at: "document_start",
    },
  ],
  action: {
    ...manifest.action,
    default_popup: "popup.html",
  },
  options_page: "settings.html",
};

// Create a plugin to handle the build process
function buildExtension() {
  return {
    name: "build-extension",
    async writeBundle() {
      // Ensure dist directory exists
      mkdirSync(outDir, { recursive: true });

      // Write manifest to dist
      writeFileSync(
        resolve(outDir, "manifest.json"),
        JSON.stringify(processedManifest, null, 2)
      );

      // Process HTML files
      const processHtmlFile = (src, dest) => {
        if (!existsSync(src)) return;

        let content = readFileSync(src, "utf-8");
        // Add the script tag for the entry point
        const scriptTag = `<script type="module" src="${basename(dest, '.html')}.js"></script>`;
        // Insert before the closing </body> tag
        content = content.replace("</body>", `  ${scriptTag}\n</body>`);

        // Ensure destination directory exists
        mkdirSync(dirname(dest), { recursive: true });
        writeFileSync(dest, content, "utf-8");
      };

      // Process each HTML file
      processHtmlFile(
        resolve(root, "popup/index.html"),
        resolve(outDir, "popup.html")
      );

      processHtmlFile(
        resolve(root, "settings/index.html"),
        resolve(outDir, "settings.html")
      );

      processHtmlFile(
        resolve(root, "delay.html"),
        resolve(outDir, "delay.html")
      );

      // Clean up dist directory before copying new files
      const cleanDist = () => {
        if (existsSync(outDir)) {
          const entries = readdirSync(outDir, { withFileTypes: true });
          
          for (const entry of entries) {
            const fullPath = join(outDir, entry.name);
            
            if (entry.isDirectory()) {
              // Remove directory recursively
              const removeDir = (dir) => {
                if (existsSync(dir)) {
                  readdirSync(dir).forEach((file) => {
                    const currentPath = join(dir, file);
                    if (statSync(currentPath).isDirectory()) {
                      removeDir(currentPath);
                    } else {
                      unlinkSync(currentPath);
                    }
                  });
                  rmdirSync(dir);
                }
              };
              removeDir(fullPath);
            } else if (entry.name !== 'manifest.json') {
              // Don't remove the manifest.json file
              unlinkSync(fullPath);
            }
          }
        } else {
          mkdirSync(outDir, { recursive: true });
        }
      };
      
      // Clean dist directory
      cleanDist();
      
      // Copy public assets to root of dist
      const publicDir = resolve(root, 'public');
      if (existsSync(publicDir)) {
        const copyContents = (src, dest) => {
          if (!existsSync(dest)) {
            mkdirSync(dest, { recursive: true });
          }
          
          const entries = readdirSync(src, { withFileTypes: true });
          
          for (const entry of entries) {
            const srcPath = join(src, entry.name);
            const destPath = join(dest, entry.name);
            
            if (entry.isDirectory()) {
              copyContents(srcPath, destPath);
            } else {
              copyFileSync(srcPath, destPath);
            }
          }
        };
        
        copyContents(publicDir, outDir);
      }
      
      // Ensure manifest.json is in the root of dist
      const rootManifestPath = resolve(__dirname, 'manifest.json');
      const distManifestPath = resolve(outDir, 'manifest.json');
      if (existsSync(rootManifestPath) && !existsSync(distManifestPath)) {
        copyFileSync(rootManifestPath, distManifestPath);
      }
    },
  };
}

export default defineConfig({
  root,
  publicDir: resolve(root, "public"),
  plugins: [react(), htmlPlugin()],
  build: {
    outDir,
    emptyOutDir: true,
    rollupOptions: {
      input: {
        background: resolve(root, 'background.ts'),
        content: resolve(root, 'content.tsx'),
        popup: resolve(root, 'popup/index.tsx'),
        settings: resolve(root, 'settings/index.tsx'),
        delay: resolve(root, 'delay.tsx'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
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
