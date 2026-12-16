import { copyFile, mkdir } from "node:fs/promises"
import sharp from "sharp"

await mkdir("public/vendor/thorvg", { recursive: true })
await copyFile("node_modules/@thorvg/webcanvas/dist/thorvg.wasm", "public/vendor/thorvg/thorvg.wasm")
await copyFile("node_modules/@thorvg/webcanvas/LICENSE", "public/vendor/thorvg/LICENSE")
await mkdir("public/asset/beams", { recursive: true })
// Offline light textures: no runtime blur or gradient construction.
for (const [index, color] of [[83, 158, 242], [99, 119, 240], [135, 104, 238]].entries()) {
  const width = 96, height = 512
  const pixels = Buffer.alloc(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const across = (x / (width - 1) - .5) * 2
      const alpha = Math.exp(-across * across * 7) * Math.pow(Math.sin(Math.PI * y / (height - 1)), 1.6)
      pixels.set([...color, Math.round(alpha * 210)], (y * width + x) * 4)
    }
  }
  await sharp(pixels, { raw: { width, height, channels: 4 } }).png({ compressionLevel: 9, adaptiveFiltering: true }).toFile(`public/asset/beams/${index}.png`)
}
