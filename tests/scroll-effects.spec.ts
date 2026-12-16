import { test, expect } from "./fixtures"

test("public pages have no backdrop blur or horizontal overflow", async ({ page }) => {
  for (const path of ["/", "/publications/", "/gallery/vinyl/", "/gallery/photos/"]) {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(path)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    const blurred = await page.evaluate(() => Array.from(document.querySelectorAll("*"))
      .filter((e) => getComputedStyle(e).backdropFilter !== "none").map((e) => e.className))
    expect(blurred).toEqual([])
  }
})

test("small devices keep static water and skip the GPU runtime on both site layouts", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "hardwareConcurrency", { value: 2 }))
  const requests: string[] = []
  page.on("request", request => requests.push(request.url()))
  await page.route("**/api/comments/**", route => route.fulfill({ headers: { "Access-Control-Allow-Origin": "*" }, json: { entries: [], next: null } }))
  for (const path of ["/", "/blog/", "/blog/ko/angular-spectrum-method/"]) {
    const response = await page.goto(path)
    expect(response?.ok()).toBe(true)
    await expect(page.locator(".beam-stage")).toHaveAttribute("data-renderer", "static")
    await expect(page.locator(".ocean-ripple")).toHaveCSS("background-image", /bg-still[.]png/)
  }
  expect(requests.filter(url => /webcanvas|thorvg[.]wasm|assets?\/beams\/|12\/bg[.]gif/.test(url))).toEqual([])
})

test("small screens select correctly sized photos and retain full-size viewer links", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/gallery/photos/")
  const photo = page.locator("a.photo-print").first()
  await expect(photo).toHaveAttribute("href", /life-images/)
  for (const selector of [".portrait-print img", ".photo-print img"]) {
    const src = await page.locator(selector).first().evaluate(async element => {
      const image = element as HTMLImageElement
      image.loading = "eager"
      await image.decode()
      return image.currentSrc
    })
    expect(src).toMatch(/\/asset\/prints\/(160|192|320)\//)
  }
})

test("photo diary supports keyboard opening, next, close and focus return", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.goto("/gallery/photos/", { waitUntil: "networkidle" })
  // Photo identity remains stable across the viewer's previous/next controls.
  const id = await page.locator(".photo-print").first().getAttribute("data-image-id")
  const photo = page.locator(`.photo-print[data-image-id="${id}"]`)
  await photo.focus()
  await page.keyboard.press("Enter")
  const dialog = page.getByRole("dialog", { name: "Photo viewer" })
  await expect(dialog).toBeVisible()
  const image = await dialog.locator("img").getAttribute("src")
  await page.keyboard.press("ArrowRight")
  await expect(dialog.locator("img")).not.toHaveAttribute("src", image!)
  await page.keyboard.press("Escape")
  await expect(dialog).toHaveCount(0)
  await expect(photo).toBeFocused()
  expect(errors).toEqual([])
})
