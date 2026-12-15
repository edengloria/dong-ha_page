import { expect, test } from "./fixtures"
import visualLayout from "./visual-layout.fixture.json"

const routes = [
  { path: "/", slug: "home" },
  { path: "/publications", slug: "publications" },
  { path: "/projects", slug: "projects" },
  { path: "/gallery/photos", slug: "gallery-photos" },
  { path: "/gallery/vinyl", slug: "gallery-vinyl" },
] as const

const viewports = [
  { name: "mobile", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
] as const

for (const route of routes) {
  for (const viewport of viewports) {
    test(`${route.slug} ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await page.emulateMedia({ reducedMotion: "reduce" })
      // The owner can publish new placements independently. Compare the same
      // authored scene as the checked-in Linux images, without changing it.
      await page.addInitScript(layout => localStorage.setItem("dongha-scene-v1", JSON.stringify(layout)), visualLayout)
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "gpu", { value: undefined })
        let seed = 42
        Math.random = () => {
          seed = (seed * 1664525 + 1013904223) % 4294967296
          return seed / 4294967296
        }
      })

      await page.goto(`${route.path}?beamTime=8`, { waitUntil: "networkidle" })
      await expect(page.locator('.beam-stage')).toHaveAttribute("data-renderer", "gl", { timeout: 20000 })
      await expect(page.locator('.ocean-world')).toHaveAttribute("data-scene-ready", "true")
      // Decode offscreen images before the full-page capture. Otherwise native
      // lazy loading makes successive screenshots differ as covers arrive.
      await page.locator('.scene-sprite img, .page-sheet img').evaluateAll(async (images) => {
        await Promise.all(images.map(async (element) => {
          const img = element as HTMLImageElement
          img.loading = "eager"
          await img.decode()
        }))
      })
      const mask = route.slug === "gallery-photos"
        ? [page.locator('img[src*="/asset/life-thumbs/"]')]
        : []

      await expect(page).toHaveScreenshot(`${route.slug}-${viewport.name}.png`, {
        fullPage: true,
        animations: "disabled",
        mask,
        maskColor: "#111318",
        maxDiffPixelRatio: 0.005,
      })
    })
  }
}
