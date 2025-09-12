import { Plugin } from 'vite';
import * as fs from 'fs';
import * as path from 'path';

export default function chromeExtensionManifest(): Plugin {
  return {
    name: 'vite-plugin-chrome-extension',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      // Copy manifest.json to the output directory
      const manifestPath = path.resolve(__dirname, 'public', 'manifest.json');
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
      
      // Update manifest to point to the correct output files
      const updatedManifest = {
        ...manifest,
        background: {
          service_worker: 'background.js',
          type: 'module'
        },
        content_scripts: [
          {
            matches: ['<all_urls>'],
            js: ['content.js'],
            run_at: 'document_start'
          }
        ],
        action: {
          ...manifest.action,
          default_popup: 'popup.html',
        },
        options_page: 'settings.html'
      };
      
      // Add manifest to the bundle
      this.emitFile({
        type: 'asset',
        fileName: 'manifest.json',
        source: JSON.stringify(updatedManifest, null, 2)
      });
    }
  };
}
