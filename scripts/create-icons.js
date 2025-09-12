const fs = require('fs');
const path = require('path');
const { createCanvas } = require('canvas');

// Create icons directory if it doesn't exist
const iconsDir = path.join(__dirname, '../public/icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// Icon sizes to generate
const sizes = [16, 32, 48, 64, 128];
const colors = {
  background: '#4361ee',
  text: '#ffffff'
};

sizes.forEach(size => {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  
  // Draw background
  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, size, size);
  
  // Draw "DD" text
  ctx.fillStyle = colors.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  // Adjust font size based on icon size
  const fontSize = Math.floor(size * 0.6);
  ctx.font = `bold ${fontSize}px Arial`;
  ctx.fillText('DD', size / 2, size / 2);
  
  // Save as PNG
  const buffer = canvas.toBuffer('image/png');
  const iconPath = path.join(iconsDir, `icon${size}.png`);
  fs.writeFileSync(iconPath, buffer);
  
  console.log(`Generated icon: ${iconPath}`);
});

console.log('All icons generated successfully!');
