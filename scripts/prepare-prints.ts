import { mkdir, readdir, stat } from "node:fs/promises"
import { dirname } from "node:path"
import sharp from "sharp"
import { profile } from "../content/profile"
import { publications } from "../content/publications"
import { paperWidths, photoWidths, portraitWidths, printPath } from "../lib/prints"

async function resize(input: string, output: string, width: number, height?: number) {
  const cached = await stat(output).catch(() => null)
  if (cached?.size && cached.mtimeMs >= (await stat(input)).mtimeMs) return
  await mkdir(dirname(output), { recursive: true })
  await sharp(input).rotate().resize({ width, height, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 }).toFile(output)
}

async function main() {
  await mkdir("public/asset/prints", { recursive: true })
  await sharp("public/icon.png").resize(48, 48).png().toFile("public/asset/prints/icon.png")
  for (const path of [profile.portrait, ...publications.map(p => p.image)]) {
    const widths = path === profile.portrait ? portraitWidths : paperWidths
    for (const width of widths) await resize("public" + path, "public" + printPath(path, width), width)
  }

  // Keep the full photo for the viewer. Downsample each print directly from the source.
  const photos = (await readdir("public/asset/life-images")).filter(name => /\.(jpe?g|png|webp|gif)$/i.test(name))
  for (let i = 0; i < photos.length; i += 4) {
    await Promise.all(photos.slice(i, i + 4).map(async name => {
      const input = `public/asset/life-images/${name}`
      const path = `/asset/life-thumbs/${name}.webp`
      await resize(input, "public" + path, 640, 640)
      for (const width of photoWidths) await resize(input, "public" + printPath(path, width), width)
    }))
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
