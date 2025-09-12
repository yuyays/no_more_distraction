const fs = require('fs');
const path = require('path');

// Create icons directory if it doesn't exist
const iconsDir = path.join(__dirname, '../public/icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// Create a simple SVG icon with the specified size and text
function createSvgIcon(size, text) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" fill="#4361ee"/>
  <text x="50%" y="50%" 
        font-family="Arial, sans-serif" 
        font-size="${size * 0.6}" 
        font-weight="bold" 
        fill="white" 
        text-anchor="middle" 
        dominant-baseline="middle">
    ${text}
  </text>
</svg>`;
}

// Icon sizes to generate
const sizes = [16, 32, 48, 128];

sizes.forEach(size => {
  const svgContent = createSvgIcon(size, 'DD');
  const iconPath = path.join(iconsDir, `icon${size}.png`);
  
  // Save as SVG
  const svgPath = path.join(iconsDir, `icon${size}.svg`);
  fs.writeFileSync(svgPath, svgContent);
  
  console.log(`Generated icon: ${svgPath}`);
});

console.log('All icons generated successfully!');
console.log('Note: The generated files are in SVG format. You may want to convert them to PNG using an online tool.');
