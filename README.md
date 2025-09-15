# Distraction Delay

A browser extension that helps you stay focused by adding a delay before accessing distracting websites.

## Features

- Blocks access to distracting websites with a configurable delay
- Customizable list of blocked sites
- Adjustable delay time (5-180 seconds)
- Simple and intuitive user interface

## Installation

1. Clone this repository
2. Install dependencies:
   ```
   pnpm install
   ```
3. Build the extension:
   ```
   pnpm run build
   ```

## Testing the Extension

### In Chrome/Edge/Brave:

1. Open your browser and navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in the top-right corner)
3. Click "Load unpacked" and select the `dist` directory from this project


## Usage

1. Click the extension icon in your browser's toolbar to open the popup
2. Use the toggle to enable/disable the extension
3. Add or remove websites from the blocked list in the settings
4. Adjust the delay time as needed

## Development

- `pnpm dev` - Start development server
- `pnpm build` - Build for production
- `pnpm lint` - Run ESLint
- `pnpm format` - Format code with Prettier - Browser Extension

A browser extension that prevents immediate access to distracting websites by showing a temporary delay screen with a countdown and motivational quote before loading the target site.

## Features

- Blocks access to distracting websites with a configurable delay
- Shows a beautiful, full-screen delay page with a countdown timer
- Displays random motivational quotes during the delay
- Easy-to-use settings page to manage blocked sites
- Supports blocking all subdomains of a domain
- Syncs settings across devices (when signed into the browser)
- Works on all major Chromium-based browsers and Firefox

## Installation

### Development Build

1. Clone this repository
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Build the extension:
   ```bash
   pnpm run build
   ```
4. The built extension will be in the `dist` directory

### Loading the Extension

#### Chrome/Edge/Brave/Opera

1. Open the browser and go to `chrome://extensions/`
2. Enable "Developer mode" (toggle in the top-right corner)
3. Click "Load unpacked" and select the `dist` directory



## Usage

1. Click the extension icon in your browser toolbar to open the popup
2. Click "Manage Blocked Sites" to open the settings page
3. Add websites you want to block (e.g., `facebook.com`, `twitter.com`)
4. Set your preferred delay time (default is 30 seconds)
5. When you try to visit a blocked site, you'll see the delay screen first

## Development

### Available Scripts

- `pnpm run build` - Build the extension for production
- `pnpm run dev` - Development mode with file watching
- `pnpm run lint` - Run ESLint
- `pnpm run format` - Format code with Prettier

### Project Structure

- `src/` - Source code
  - `background.ts` - Background script that handles the blocking logic
  - `content.tsx` - Content script that runs on web pages
  - `delay.tsx` - The delay page component
  - `popup/` - Extension popup UI
  - `settings/` - Settings page UI
- `public/` - Static files (manifest, icons, etc.)
- `dist/` - Built extension (created after running build)

## Contributing

1. Fork the repository
2. Create a new branch for your feature or bugfix
3. Commit your changes
4. Push to the branch and create a pull request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
