const fs = require('fs-extra');
const path = require('path');

async function copyAssets() {
  try {
    const srcDir = path.resolve(__dirname, '..');
    const distDir = path.join(srcDir, 'dist');
    const srcAssetsDir = path.join(srcDir, 'src', 'assets');

    // Ensure dist directory exists
    await fs.ensureDir(distDir);
    await fs.ensureDir(path.join(distDir, 'assets'));
    await fs.ensureDir(path.join(distDir, 'assets/icons'));

    // Copy manifest.json
    const manifestPath = path.join(srcDir, 'manifest.json');
    if (await fs.pathExists(manifestPath)) {
      await fs.copy(manifestPath, path.join(distDir, 'manifest.json'), { overwrite: true });
      console.log('✓ Manifest copied successfully');
    }

    // Copy public assets (icons, etc.)
    const publicDir = path.join(srcDir, 'public');
    if (await fs.pathExists(publicDir)) {
      await fs.copy(publicDir, distDir, {
        filter: (src) => !/(^|[\/])\..|node_modules/.test(src)
      });
      console.log('✓ Public assets copied successfully');
    }

    // Copy source assets
    if (await fs.pathExists(srcAssetsDir)) {
      await fs.copy(srcAssetsDir, path.join(distDir, 'assets'), {
        filter: (src) => !/(^|[\/])\..|node_modules/.test(src),
        overwrite: true
      });
      console.log('✓ Source assets copied successfully');
    }

    // Copy HTML files to the root of dist
    const filesToProcess = [
      { 
        from: path.join(srcDir, 'src', 'popup', 'index.html'), 
        to: path.join(distDir, 'popup.html') 
      },
      { 
        from: path.join(srcDir, 'src', 'settings', 'index.html'), 
        to: path.join(distDir, 'settings.html') 
      },
      { 
        from: path.join(srcDir, 'src', 'delay.html'), 
        to: path.join(distDir, 'delay.html') 
      },
      // Copy CSS files
      { 
        from: path.join(srcDir, 'src', 'popup', 'popup.css'), 
        to: path.join(distDir, 'assets', 'popup.css') 
      },
      { 
        from: path.join(srcDir, 'src', 'settings', 'settings.css'), 
        to: path.join(distDir, 'assets', 'settings.css') 
      },
      { 
        from: path.join(srcDir, 'src', 'delay.css'), 
        to: path.join(distDir, 'assets', 'delay.css') 
      },
      // Copy CSS files to root for backward compatibility
      { 
        from: path.join(srcDir, 'src', 'popup', 'popup.css'), 
        to: path.join(distDir, 'popup.css') 
      },
      { 
        from: path.join(srcDir, 'src', 'settings', 'settings.css'), 
        to: path.join(distDir, 'settings.css') 
      },
      { 
        from: path.join(srcDir, 'src', 'delay.css'), 
        to: path.join(distDir, 'delay.css') 
      }
    ];
    
    for (const { from, to } of filesToProcess) {
      if (await fs.pathExists(from)) {
        await fs.copy(from, to, { overwrite: true });
        console.log(`✓ Copied ${path.basename(to)}`);
      } else {
        console.warn(`⚠️ Source file not found: ${from}`);
      }
    }

    // Copy all JavaScript files from dist to root
    const files = await fs.readdir(distDir);
    const jsFiles = files.filter(file => file.endsWith('.js') && file !== 'vite.js');
    
    for (const file of jsFiles) {
      const source = path.join(distDir, file);
      const dest = path.join(distDir, path.basename(file));
      if (await fs.pathExists(source) && source !== dest) {
        await fs.copy(source, dest, { overwrite: true });
        console.log(`✓ Copied ${file} to root`);
      }
    }
    
    // Copy all CSS files from dist to assets
    const cssFiles = files.filter(file => file.endsWith('.css'));
    for (const file of cssFiles) {
      const source = path.join(distDir, file);
      const dest = path.join(distDir, 'assets', path.basename(file));
      await fs.ensureDir(path.dirname(dest));
      if (await fs.pathExists(source) && source !== dest) {
        await fs.copy(source, dest, { overwrite: true });
        console.log(`✓ Copied ${file} to assets`);
      }
    }
  } catch (err) {
    console.error('Error copying static assets:', err);
    process.exit(1);
  }
}

copyAssets();
