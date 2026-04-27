/**
 * Asset Generator for CollegeLife Organizer
 * 
 * Generates all required app icons and splash screens as PNG files.
 * Uses pure Node.js with no external dependencies — creates valid PNG bitmaps.
 * 
 * Usage: node scripts/generate-assets.js
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// ─── PNG encoder (minimal, no deps) ───────────────────────────────────────────

function createPNG(width, height, pixelData) {
    // pixelData is a Buffer of raw RGBA pixels (width * height * 4 bytes)
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

    // IHDR chunk
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8;  // bit depth
    ihdr[9] = 6;  // color type: RGBA
    ihdr[10] = 0; // compression
    ihdr[11] = 0; // filter
    ihdr[12] = 0; // interlace
    const ihdrChunk = makeChunk('IHDR', ihdr);

    // IDAT chunk — filter each row with filter type 0 (None)
    const rawData = Buffer.alloc(height * (1 + width * 4));
    for (let y = 0; y < height; y++) {
        rawData[y * (1 + width * 4)] = 0; // filter: None
        pixelData.copy(rawData, y * (1 + width * 4) + 1, y * width * 4, (y + 1) * width * 4);
    }
    const compressed = zlib.deflateSync(rawData);
    const idatChunk = makeChunk('IDAT', compressed);

    // IEND chunk
    const iendChunk = makeChunk('IEND', Buffer.alloc(0));

    return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const typeBuffer = Buffer.from(type, 'ascii');
    const crc = crc32(Buffer.concat([typeBuffer, data]));
    const crcBuffer = Buffer.alloc(4);
    crcBuffer.writeUInt32BE(crc >>> 0);
    return Buffer.concat([len, typeBuffer, data, crcBuffer]);
}

// CRC32 lookup table
const crcTable = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) {
            c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        }
        table[n] = c;
    }
    return table;
})();

function crc32(buf) {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
        crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
}

// ─── Drawing helpers ──────────────────────────────────────────────────────────

function createCanvas(width, height) {
    const pixels = Buffer.alloc(width * height * 4);
    return {
        width,
        height,
        pixels,
        setPixel(x, y, r, g, b, a = 255) {
            x = Math.round(x);
            y = Math.round(y);
            if (x < 0 || x >= width || y < 0 || y >= height) return;
            const idx = (y * width + x) * 4;
            // Alpha blending
            const srcA = a / 255;
            const dstA = pixels[idx + 3] / 255;
            const outA = srcA + dstA * (1 - srcA);
            if (outA > 0) {
                pixels[idx + 0] = Math.round((r * srcA + pixels[idx + 0] * dstA * (1 - srcA)) / outA);
                pixels[idx + 1] = Math.round((g * srcA + pixels[idx + 1] * dstA * (1 - srcA)) / outA);
                pixels[idx + 2] = Math.round((b * srcA + pixels[idx + 2] * dstA * (1 - srcA)) / outA);
                pixels[idx + 3] = Math.round(outA * 255);
            }
        },
        fill(r, g, b, a = 255) {
            for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                    const idx = (y * width + x) * 4;
                    pixels[idx] = r;
                    pixels[idx + 1] = g;
                    pixels[idx + 2] = b;
                    pixels[idx + 3] = a;
                }
            }
        },
        fillCircle(cx, cy, radius, r, g, b, a = 255) {
            const r2 = radius * radius;
            for (let dy = -radius - 1; dy <= radius + 1; dy++) {
                for (let dx = -radius - 1; dx <= radius + 1; dx++) {
                    const dist2 = dx * dx + dy * dy;
                    if (dist2 <= r2) {
                        // Anti-aliasing at edges
                        const dist = Math.sqrt(dist2);
                        const edgeAlpha = Math.min(1, Math.max(0, radius - dist + 0.5));
                        this.setPixel(cx + dx, cy + dy, r, g, b, Math.round(a * edgeAlpha));
                    }
                }
            }
        },
        fillRoundedRect(x, y, w, h, radius, r, g, b, a = 255) {
            for (let py = 0; py < h; py++) {
                for (let px = 0; px < w; px++) {
                    let inside = true;
                    let alpha = a;
                    // Check corners
                    const corners = [
                        [radius, radius],
                        [w - radius, radius],
                        [radius, h - radius],
                        [w - radius, h - radius],
                    ];
                    for (const [cx, cy] of corners) {
                        const dx = px < radius ? px - cx : (px >= w - radius ? px - cx : 0);
                        const dy = py < radius ? py - cy : (py >= h - radius ? py - cy : 0);
                        if (dx !== 0 || dy !== 0) {
                            const dist = Math.sqrt(dx * dx + dy * dy);
                            if (dist > radius + 0.5) {
                                inside = false;
                                break;
                            } else if (dist > radius - 0.5) {
                                alpha = Math.round(a * Math.max(0, radius + 0.5 - dist));
                            }
                        }
                    }
                    if (inside) {
                        this.setPixel(x + px, y + py, r, g, b, alpha);
                    }
                }
            }
        },
        toPNG() {
            return createPNG(width, height, pixels);
        }
    };
}

// ─── Icon Design: Graduation cap + Book ───────────────────────────────────────

function drawAppIcon(size) {
    const canvas = createCanvas(size, size);
    const s = size / 1024; // scale factor

    // Background: Deep blue (#1E3B8A)
    canvas.fill(30, 59, 138);

    // Subtle gradient effect — lighter circle at top-right
    canvas.fillCircle(
        Math.round(size * 0.72),
        Math.round(size * 0.25),
        Math.round(size * 0.45),
        59, 130, 246, 25 // light blue, low opacity
    );

    // Bottom-left subtle glow
    canvas.fillCircle(
        Math.round(size * 0.2),
        Math.round(size * 0.85),
        Math.round(size * 0.35),
        16, 185, 129, 20 // emerald, low opacity
    );

    // ── Book icon (bottom) ──
    const bookW = Math.round(380 * s);
    const bookH = Math.round(280 * s);
    const bookX = Math.round((size - bookW) / 2);
    const bookY = Math.round(size * 0.42);

    // Book body — white with rounded corners
    canvas.fillRoundedRect(bookX, bookY, bookW, bookH, Math.round(24 * s), 255, 255, 255, 230);

    // Book spine line
    const spineX = Math.round(size / 2);
    for (let y = bookY + Math.round(20 * s); y < bookY + bookH - Math.round(20 * s); y++) {
        canvas.setPixel(spineX, y, 30, 59, 138, 60);
        canvas.setPixel(spineX + 1, y, 30, 59, 138, 40);
    }

    // Book lines (text lines)
    const lineColors = [[59, 130, 246], [16, 185, 129], [99, 102, 241]];
    for (let i = 0; i < 3; i++) {
        const lineY = bookY + Math.round((80 + i * 60) * s);
        const lineStartX = bookX + Math.round(50 * s);
        const lineWidth = Math.round((140 - i * 30) * s);
        const [lr, lg, lb] = lineColors[i % lineColors.length];
        canvas.fillRoundedRect(lineStartX, lineY, lineWidth, Math.round(12 * s), Math.round(6 * s), lr, lg, lb, 180);
    }

    // ── Graduation Cap (top) ──
    const capCenterX = Math.round(size / 2);
    const capY = Math.round(size * 0.18);

    // Cap board (diamond/rhombus shape)
    const capWidth = Math.round(320 * s);
    const capHeight = Math.round(100 * s);
    for (let dy = 0; dy < capHeight; dy++) {
        const progress = dy / capHeight;
        const rowWidth = progress < 0.5
            ? Math.round(capWidth * (progress * 2))
            : Math.round(capWidth * ((1 - progress) * 2));
        const startX = capCenterX - Math.round(rowWidth / 2);
        for (let dx = 0; dx < rowWidth; dx++) {
            canvas.setPixel(startX + dx, capY + dy, 255, 255, 255, 240);
        }
    }

    // Cap button (small circle on top)
    canvas.fillCircle(capCenterX, capY + Math.round(capHeight * 0.3), Math.round(18 * s), 245, 158, 11, 255);

    // Tassel line
    const tasselStartY = capY + Math.round(capHeight * 0.3);
    const tasselEndY = capY + Math.round(capHeight * 1.3);
    const tasselEndX = capCenterX + Math.round(100 * s);
    for (let t = 0; t <= 1; t += 0.003) {
        const px = capCenterX + Math.round(t * 100 * s);
        const py = tasselStartY + Math.round(t * (tasselEndY - tasselStartY) + Math.sin(t * Math.PI) * 20 * s);
        canvas.fillCircle(px, py, Math.round(4 * s), 245, 158, 11, 220);
    }

    // Tassel end
    canvas.fillCircle(tasselEndX, tasselEndY, Math.round(10 * s), 245, 158, 11, 255);

    return canvas.toPNG();
}

function drawSplashIcon(size) {
    const canvas = createCanvas(size, size);
    // Transparent background — splash backgroundColor from app.json handles the rest
    // Just draw the icon centered at a smaller scale

    const iconSize = Math.round(size * 0.5);
    const offset = Math.round((size - iconSize) / 2);
    const s = iconSize / 1024;

    // ── Book icon ──
    const bookW = Math.round(380 * s);
    const bookH = Math.round(280 * s);
    const bookX = offset + Math.round((iconSize - bookW) / 2);
    const bookY = offset + Math.round(iconSize * 0.42);

    canvas.fillRoundedRect(bookX, bookY, bookW, bookH, Math.round(24 * s), 255, 255, 255, 230);

    // Book spine
    const spineX = Math.round(size / 2);
    for (let y = bookY + Math.round(20 * s); y < bookY + bookH - Math.round(20 * s); y++) {
        canvas.setPixel(spineX, y, 30, 59, 138, 80);
    }

    // Book lines
    for (let i = 0; i < 3; i++) {
        const lineY = bookY + Math.round((80 + i * 60) * s);
        const lineStartX = bookX + Math.round(50 * s);
        const lineWidth = Math.round((140 - i * 30) * s);
        const colors = [[59, 130, 246], [16, 185, 129], [99, 102, 241]];
        const [r, g, b] = colors[i];
        canvas.fillRoundedRect(lineStartX, lineY, lineWidth, Math.round(12 * s), Math.round(6 * s), r, g, b, 180);
    }

    // ── Graduation Cap ──
    const capCenterX = Math.round(size / 2);
    const capY = offset + Math.round(iconSize * 0.18);
    const capWidth = Math.round(320 * s);
    const capHeight = Math.round(100 * s);

    for (let dy = 0; dy < capHeight; dy++) {
        const progress = dy / capHeight;
        const rowWidth = progress < 0.5
            ? Math.round(capWidth * (progress * 2))
            : Math.round(capWidth * ((1 - progress) * 2));
        const startX = capCenterX - Math.round(rowWidth / 2);
        for (let dx = 0; dx < rowWidth; dx++) {
            canvas.setPixel(startX + dx, capY + dy, 255, 255, 255, 240);
        }
    }

    canvas.fillCircle(capCenterX, capY + Math.round(capHeight * 0.3), Math.round(18 * s), 245, 158, 11, 255);

    return canvas.toPNG();
}

function drawFavicon(size) {
    const canvas = createCanvas(size, size);
    const s = size / 32;

    // Background
    canvas.fill(30, 59, 138);

    // Rounded corners (make corners transparent)
    const radius = Math.round(6 * s);
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const corners = [
                [radius, radius],
                [size - radius, radius],
                [radius, size - radius],
                [size - radius, size - radius],
            ];
            for (const [cx, cy] of corners) {
                const dx = x < radius ? x - cx : (x >= size - radius ? x - cx : 0);
                const dy = y < radius ? y - cy : (y >= size - radius ? y - cy : 0);
                if (dx !== 0 || dy !== 0) {
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist > radius) {
                        const idx = (y * size + x) * 4;
                        canvas.pixels[idx + 3] = 0;
                    }
                }
            }
        }
    }

    // Simple "C" letter for CollegeLife
    const cx = Math.round(size / 2);
    const cy = Math.round(size / 2);
    const outerR = Math.round(10 * s);
    const innerR = Math.round(6 * s);

    for (let dy = -outerR - 1; dy <= outerR + 1; dy++) {
        for (let dx = -outerR - 1; dx <= outerR + 1; dx++) {
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist <= outerR && dist >= innerR) {
                // Open right side for "C" shape
                const angle = Math.atan2(dy, dx);
                if (angle < -Math.PI / 4 || angle > Math.PI / 4) {
                    const edgeAlpha = Math.min(1, Math.max(0, outerR - dist + 0.5)) *
                        Math.min(1, Math.max(0, dist - innerR + 0.5));
                    canvas.setPixel(cx + dx, cy + dy, 255, 255, 255, Math.round(240 * edgeAlpha));
                }
            }
        }
    }

    return canvas.toPNG();
}

function drawAdaptiveIcon(size) {
    // Android adaptive icon: foreground on transparent background
    // The icon should occupy the inner 66% (safe zone)
    const canvas = createCanvas(size, size);
    const s = size / 1024;

    const safeInset = Math.round(size * 0.17); // ~17% padding on each side
    const safeSize = size - safeInset * 2;
    const iconS = safeSize / 1024;

    // ── Book ──
    const bookW = Math.round(380 * iconS);
    const bookH = Math.round(280 * iconS);
    const bookX = safeInset + Math.round((safeSize - bookW) / 2);
    const bookY = safeInset + Math.round(safeSize * 0.42);

    canvas.fillRoundedRect(bookX, bookY, bookW, bookH, Math.round(24 * iconS), 255, 255, 255, 230);

    const spineX = Math.round(size / 2);
    for (let y = bookY + Math.round(20 * iconS); y < bookY + bookH - Math.round(20 * iconS); y++) {
        canvas.setPixel(spineX, y, 30, 59, 138, 80);
    }

    for (let i = 0; i < 3; i++) {
        const lineY = bookY + Math.round((80 + i * 60) * iconS);
        const lineStartX = bookX + Math.round(50 * iconS);
        const lineWidth = Math.round((140 - i * 30) * iconS);
        const colors = [[59, 130, 246], [16, 185, 129], [99, 102, 241]];
        const [r, g, b] = colors[i];
        canvas.fillRoundedRect(lineStartX, lineY, lineWidth, Math.round(12 * iconS), Math.round(6 * iconS), r, g, b, 180);
    }

    // ── Graduation Cap ──
    const capCenterX = Math.round(size / 2);
    const capY = safeInset + Math.round(safeSize * 0.18);
    const capWidth = Math.round(320 * iconS);
    const capHeight = Math.round(100 * iconS);

    for (let dy = 0; dy < capHeight; dy++) {
        const progress = dy / capHeight;
        const rowWidth = progress < 0.5
            ? Math.round(capWidth * (progress * 2))
            : Math.round(capWidth * ((1 - progress) * 2));
        const startX = capCenterX - Math.round(rowWidth / 2);
        for (let dx = 0; dx < rowWidth; dx++) {
            canvas.setPixel(startX + dx, capY + dy, 255, 255, 255, 240);
        }
    }

    canvas.fillCircle(capCenterX, capY + Math.round(capHeight * 0.3), Math.round(18 * iconS), 245, 158, 11, 255);

    // Tassel
    const tasselStartY = capY + Math.round(capHeight * 0.3);
    const tasselEndY = capY + Math.round(capHeight * 1.3);
    for (let t = 0; t <= 1; t += 0.004) {
        const px = capCenterX + Math.round(t * 100 * iconS);
        const py = tasselStartY + Math.round(t * (tasselEndY - tasselStartY) + Math.sin(t * Math.PI) * 20 * iconS);
        canvas.fillCircle(px, py, Math.round(4 * iconS), 245, 158, 11, 220);
    }

    return canvas.toPNG();
}

// ─── Generate all assets ──────────────────────────────────────────────────────

const assetsDir = path.join(__dirname, '..', 'assets');

console.log('🎨 Generating CollegeLife assets...\n');

// App icon (1024x1024)
const icon = drawAppIcon(1024);
fs.writeFileSync(path.join(assetsDir, 'icon.png'), icon);
console.log('  ✅ icon.png (1024x1024)');

// Adaptive icon foreground (1024x1024)
const adaptive = drawAdaptiveIcon(1024);
fs.writeFileSync(path.join(assetsDir, 'adaptive-icon.png'), adaptive);
console.log('  ✅ adaptive-icon.png (1024x1024)');

// Splash icon (512x512)
const splash = drawSplashIcon(512);
fs.writeFileSync(path.join(assetsDir, 'splash-icon.png'), splash);
console.log('  ✅ splash-icon.png (512x512)');

// Favicon (64x64)
const favicon = drawFavicon(64);
fs.writeFileSync(path.join(assetsDir, 'favicon.png'), favicon);
console.log('  ✅ favicon.png (64x64)');

console.log('\n🎉 All assets generated in /assets/');
