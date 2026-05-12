// Generates Bouncer app + tray icons as PNGs (dep-free encoder).
// Run: node scripts/generate-icons.mjs
import { writeFileSync, mkdirSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const OUT = resolve(__dirname, '..', 'src-tauri', 'icons')
mkdirSync(OUT, { recursive: true })

function crc32(buf) {
  let c
  const table = []
  for (let n = 0; n < 256; n++) {
    c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  let crc = 0xffffffff
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xff]
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([len, typeBuf, data, crc])
}

function encodePng(size, pixelFn) {
  const rows = []
  for (let y = 0; y < size; y++) {
    const row = [0]
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixelFn(x, y, size)
      row.push(r, g, b, a)
    }
    rows.push(Buffer.from(row))
  }
  const raw = Buffer.concat(rows)
  const compressed = deflateSync(raw)
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const BG = [0x0a, 0x0a, 0x0a, 0xff]
const FG = [0xfa, 0xfa, 0xfa, 0xff]

function appPixel(x, y, size) {
  const cx = (size - 1) / 2
  const cy = (size - 1) / 2
  const dx = x - cx
  const dy = y - cy
  const d = Math.sqrt(dx * dx + dy * dy)
  return d <= size * 0.16 ? FG : BG
}

// Tray icon: template-style. Black ring (will be auto-recolored by macOS).
function trayPixel(x, y, size) {
  const cx = (size - 1) / 2
  const cy = (size - 1) / 2
  const dx = x - cx
  const dy = y - cy
  const d = Math.sqrt(dx * dx + dy * dy)
  const outer = size * 0.42
  const inner = size * 0.30
  if (d <= outer && d >= inner) return [0, 0, 0, 0xff]
  return [0, 0, 0, 0]
}

for (const size of [16, 32, 48, 64, 128, 256, 512]) {
  writeFileSync(resolve(OUT, `icon-${size}.png`), encodePng(size, appPixel))
  console.log(`wrote icon-${size}.png`)
}

// Tray icons at @1x (22) and @2x (44) — Apple's template image conventions.
writeFileSync(resolve(OUT, `tray-icon.png`), encodePng(22, trayPixel))
writeFileSync(resolve(OUT, `tray-icon@2x.png`), encodePng(44, trayPixel))
console.log('wrote tray icons')

// Also write a 32 + 128 alias that tauri.conf.json references explicitly.
console.log('done')
