import { mkdir, readdir, readFile, stat, unlink, writeFile } from "node:fs/promises"
import sharp from "sharp"
import { coverDirectory, coverName, coverWidths } from "../lib/record-covers"
import type { DiscogsCollection } from "../lib/discogs"

async function prepare(url: string) {
  const files = coverWidths.map(width => `${coverDirectory}/${coverName(url, width)}`)
  if ((await Promise.all(files.map(file => stat(file).catch(() => null)))).every(file => file?.size)) return
  const response = await fetch(url, { signal: AbortSignal.timeout(10000), redirect: "error" })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const input = Buffer.from(await response.arrayBuffer())
  for (const [index, width] of coverWidths.entries()) {
    const data = await sharp(input).rotate().resize(width, width, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 76 }).toBuffer()
    await writeFile(files[index], data)
  }
}

async function main() {
  if (process.env.DOCUMENT_VISUAL_TEST === "1") return
  const { releases }: DiscogsCollection = JSON.parse(await readFile("data/discogs-collection.json", "utf8"))
  const urls = [...new Set(releases.map(r => r.cover_image).filter(url => url.startsWith("https://i.discogs.com/")))]
  await mkdir(coverDirectory, { recursive: true })
  // A restored cache can include artwork from a previous collection.
  const expected = new Set(urls.flatMap(url => coverWidths.map(width => coverName(url, width))))
  for (const file of await readdir(coverDirectory)) {
    if (/^[0-9a-f]{20}-[0-9]+[.]webp$/.test(file) && !expected.has(file)) {
      await unlink(`${coverDirectory}/${file}`)
    }
  }
  let failed = 0
  const queue = urls.slice()
  async function worker() {
    for (let url = queue.pop(); url; url = queue.pop()) {
      try {
        await prepare(url)
      } catch (error) {
        // The gallery can still render the original if the image CDN is unavailable.
        failed++
        console.warn("Using original cover:", error instanceof Error ? error.message : error)
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker))
  console.log(`Local album covers: ${urls.length - failed}/${urls.length}`)
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
