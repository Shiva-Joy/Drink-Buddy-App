// Generate app icons for Drink Buddy
// Usage: node scripts/gen-icon.js
// Uses: sharp (loaded from system temp install)

const sharp = require('C:/Users/fixls/AppData/Local/Temp/node_modules/sharp');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, '..', 'assets');
const SIZE = 1024;

// ── Main app icon (1024x1024) — vibrant gradient with cocktail glass ──
const iconSvg = `
<svg width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <!-- Vibrant orange gradient background -->
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFB347" />
      <stop offset="50%" stop-color="#FF9F43" />
      <stop offset="100%" stop-color="#FF6B35" />
    </linearGradient>

    <!-- Glass fill gradient -->
    <linearGradient id="drink" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.95" />
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.75" />
    </linearGradient>

    <!-- Subtle glow -->
    <radialGradient id="glow" cx="50%" cy="40%" r="60%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.25" />
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0" />
    </radialGradient>

    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="20" />
      <feOffset dx="0" dy="18" result="off" />
      <feComponentTransfer>
        <feFuncA type="linear" slope="0.35" />
      </feComponentTransfer>
      <feMerge>
        <feMergeNode />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>

  <!-- Rounded square background with gradient -->
  <rect width="${SIZE}" height="${SIZE}" rx="224" ry="224" fill="url(#bg)" />

  <!-- Subtle top glow -->
  <rect width="${SIZE}" height="${SIZE}" rx="224" ry="224" fill="url(#glow)" />

  <!-- Decorative bubbles -->
  <circle cx="180" cy="220" r="24" fill="#FFFFFF" fill-opacity="0.18" />
  <circle cx="850" cy="180" r="32" fill="#FFFFFF" fill-opacity="0.12" />
  <circle cx="880" cy="860" r="28" fill="#FFFFFF" fill-opacity="0.15" />
  <circle cx="160" cy="840" r="20" fill="#FFFFFF" fill-opacity="0.14" />
  <circle cx="780" cy="280" r="12" fill="#FFFFFF" fill-opacity="0.22" />

  <!-- Cocktail / martini glass icon, centered -->
  <g transform="translate(${SIZE/2}, ${SIZE/2 + 20})" filter="url(#shadow)">
    <!-- Glass triangular bowl -->
    <path d="
      M -260 -220
      L 260 -220
      L 20 90
      Q 0 110 -20 90
      Z"
      fill="url(#drink)"
      stroke="#FFFFFF" stroke-width="22" stroke-linejoin="round" />

    <!-- Drink line (highlight at top of the liquid) -->
    <path d="
      M -210 -160
      L 210 -160"
      stroke="#FF9F43" stroke-width="10" stroke-opacity="0.4" stroke-linecap="round" />

    <!-- Olive/cherry garnish -->
    <circle cx="-60" cy="-120" r="28" fill="#FF6B35" />
    <circle cx="-60" cy="-120" r="12" fill="#FFB347" />

    <!-- Stem -->
    <rect x="-12" y="90" width="24" height="180" fill="#FFFFFF" rx="6" />

    <!-- Base -->
    <ellipse cx="0" cy="280" rx="120" ry="20" fill="#FFFFFF" />
    <ellipse cx="0" cy="280" rx="108" ry="12" fill="#FF9F43" fill-opacity="0.3" />
  </g>
</svg>
`;

// ── Adaptive icon foreground (transparent bg, just the glass) ──
const fgSvg = `
<svg width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="drink" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="1" />
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.85" />
    </linearGradient>
  </defs>

  <!-- Foreground is placed in a safe zone — scale the glass ~65% so Android's adaptive mask doesn't clip it -->
  <g transform="translate(${SIZE/2}, ${SIZE/2 + 30}) scale(0.75)">
    <path d="
      M -260 -220
      L 260 -220
      L 20 90
      Q 0 110 -20 90
      Z"
      fill="url(#drink)"
      stroke="#FFFFFF" stroke-width="26" stroke-linejoin="round" />

    <circle cx="-60" cy="-120" r="34" fill="#FF6B35" />
    <circle cx="-60" cy="-120" r="14" fill="#FFB347" />

    <rect x="-14" y="90" width="28" height="180" fill="#FFFFFF" rx="6" />
    <ellipse cx="0" cy="280" rx="130" ry="22" fill="#FFFFFF" />
  </g>
</svg>
`;

// ── Adaptive icon background (solid orange gradient) ──
const bgSvg = `
<svg width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFB347" />
      <stop offset="50%" stop-color="#FF9F43" />
      <stop offset="100%" stop-color="#FF6B35" />
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="40%" r="60%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.2" />
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="${SIZE}" height="${SIZE}" fill="url(#bg)" />
  <rect width="${SIZE}" height="${SIZE}" fill="url(#glow)" />
  <circle cx="180" cy="220" r="24" fill="#FFFFFF" fill-opacity="0.14" />
  <circle cx="850" cy="180" r="32" fill="#FFFFFF" fill-opacity="0.1" />
  <circle cx="880" cy="860" r="28" fill="#FFFFFF" fill-opacity="0.12" />
  <circle cx="160" cy="840" r="20" fill="#FFFFFF" fill-opacity="0.12" />
</svg>
`;

// ── Monochrome icon (for themed icons on Android 13+) ──
const monoSvg = `
<svg width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}" xmlns="http://www.w3.org/2000/svg">
  <g transform="translate(${SIZE/2}, ${SIZE/2 + 30}) scale(0.75)">
    <path d="
      M -260 -220
      L 260 -220
      L 20 90
      Q 0 110 -20 90
      Z"
      fill="#FFFFFF"
      stroke="#FFFFFF" stroke-width="26" stroke-linejoin="round" />
    <circle cx="-60" cy="-120" r="34" fill="#000000" fill-opacity="0.3" />
    <rect x="-14" y="90" width="28" height="180" fill="#FFFFFF" rx="6" />
    <ellipse cx="0" cy="280" rx="130" ry="22" fill="#FFFFFF" />
  </g>
</svg>
`;

// ── Splash icon (centered glass on dark bg, for splash screen) ──
const splashSvg = `
<svg width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="drink" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFB347" />
      <stop offset="100%" stop-color="#FF6B35" />
    </linearGradient>
  </defs>
  <g transform="translate(${SIZE/2}, ${SIZE/2 + 30}) scale(0.7)">
    <path d="
      M -260 -220
      L 260 -220
      L 20 90
      Q 0 110 -20 90
      Z"
      fill="url(#drink)"
      stroke="#FFFFFF" stroke-width="20" stroke-linejoin="round" />
    <circle cx="-60" cy="-120" r="30" fill="#FFFFFF" />
    <rect x="-12" y="90" width="24" height="180" fill="#FFFFFF" rx="6" />
    <ellipse cx="0" cy="280" rx="120" ry="20" fill="#FFFFFF" />
  </g>
</svg>
`;

async function generate() {
  const jobs = [
    { svg: iconSvg,   out: 'icon.png',                      desc: 'App icon' },
    { svg: fgSvg,     out: 'android-icon-foreground.png',  desc: 'Android foreground' },
    { svg: bgSvg,     out: 'android-icon-background.png',  desc: 'Android background' },
    { svg: monoSvg,   out: 'android-icon-monochrome.png',  desc: 'Android monochrome' },
    { svg: splashSvg, out: 'splash-icon.png',               desc: 'Splash icon' },
  ];

  for (const job of jobs) {
    const target = path.join(OUT, job.out);
    await sharp(Buffer.from(job.svg))
      .resize(SIZE, SIZE)
      .png({ compressionLevel: 9, quality: 95 })
      .toFile(target);
    const { size } = fs.statSync(target);
    console.log(`✓ ${job.desc.padEnd(22)} ${job.out.padEnd(32)} ${(size / 1024).toFixed(1)} KB`);
  }

  // Also generate a smaller favicon
  await sharp(Buffer.from(iconSvg))
    .resize(48, 48)
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT, 'favicon.png'));
  console.log('✓ Favicon                favicon.png                     generated');
}

generate().then(() => {
  console.log('\nAll icons generated successfully!');
}).catch(err => {
  console.error('Icon generation failed:', err);
  process.exit(1);
});
