import { test, expect } from "./fixtures"

// A real, silent WAV keeps media/network timing deterministic without replacing
// HTMLAudioElement playback. Five seconds allows checking fade-in and stop.
const wav = Buffer.alloc(44 + 8000 * 5 * 2)
wav.write("RIFF", 0)
wav.writeUInt32LE(wav.length - 8, 4)
wav.write("WAVEfmt ", 8)
wav.writeUInt32LE(16, 16)
wav.writeUInt16LE(1, 20)
wav.writeUInt16LE(1, 22)
wav.writeUInt32LE(8000, 24)
wav.writeUInt32LE(16000, 28)
wav.writeUInt16LE(2, 32)
wav.writeUInt16LE(16, 34)
wav.write("data", 36)
wav.writeUInt32LE(wav.length - 44, 40)
const previewUrl = `data:audio/wav;base64,${wav.toString("base64")}`
const results = [{ previewUrl, trackName: "Bohemian Rhapsody", artistName: "Queen", collectionName: "Bohemian Rhapsody" }]

test.use({ launchOptions: { args: ["--autoplay-policy=document-user-activation-required", "--disable-features=PreloadMediaEngagementData,MediaEngagementBypassAutoplayPolicies"] } })

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      Reflect.set(window, "lastPreviewAudio", this)
      return play.call(this)
    }
  })
})

test("small devices skip the GPU runtime and create only the active LP label", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "hardwareConcurrency", { value: 2 }))
  const requests: string[] = []
  page.on("request", request => requests.push(request.url()))
  await page.route("https://itunes.apple.com/search?*", route => route.fulfill({ json: { results } }))
  await page.goto("/gallery/vinyl/")
  await expect(page.locator(".beam-stage")).toHaveAttribute("data-renderer", "static")
  await expect(page.locator(".record-disc img")).toHaveCount(0)
  const card = page.locator("[data-record]").first()
  await card.locator(".record-cover").hover()
  await expect(card).toHaveAttribute("data-sleeve", "right")
  await expect(page.locator(".record-disc img")).toHaveCount(1)
  await expect(page.locator(".beam-stage canvas")).toHaveCount(0)
  expect(requests.filter(url => /[.]wasm|webcanvas/i.test(url))).toEqual([])
})

test("empty US search falls back and blocked hover has a working play button", async ({ page }) => {
  // Browser/media-engagement policy varies across runners. Deny until a click;
  // the explicit retry and subsequent hover use real WAV playback.
  await page.addInitScript(() => {
    const original = HTMLMediaElement.prototype.play
    let interactionAllowed = false
    document.addEventListener("click", () => { interactionAllowed = true }, { capture: true, once: true })
    HTMLMediaElement.prototype.play = function () {
      if (!interactionAllowed) {
        return Promise.reject(new DOMException("User interaction required", "NotAllowedError"))
      }
      return original.call(this)
    }
  })
  const countries: string[] = []
  await page.route("https://itunes.apple.com/search?*", async (route) => {
    const country = new URL(route.request().url()).searchParams.get("country")!
    countries.push(country)
    await route.fulfill({ json: { results: country === "us" ? [] : results } })
  })
  await page.goto("/gallery/vinyl/")
  const card = page.locator("div.group.cursor-pointer").first()
  await card.locator(".aspect-square").first().hover()
  await expect(card.locator("[data-preview-status]")).toHaveText("Click Play to listen")
  await expect(card.getByRole("button", { name: "Play preview", exact: true })).toBeVisible()
  await test.info().attach("blocked-preview-control", { body: await card.screenshot(), contentType: "image/png" })
  expect(countries).toEqual(["us", "us", "us", "jp"])
  await card.getByRole("button", { name: "Play preview", exact: true }).click()
  await expect.poll(() => page.evaluate(() => {
    const audio = Reflect.get(window, "lastPreviewAudio") as HTMLAudioElement
    return !audio.paused && audio.currentTime > 0 && audio.volume > 0
  })).toBe(true)
  // Preview controls leave the collection document open.
  await expect(page).toHaveURL(/\/gallery\/vinyl\/$/)
  await page.mouse.move(0, 0)
  await expect.poll(() => page.evaluate(() => (Reflect.get(window, "lastPreviewAudio") as HTMLAudioElement).paused)).toBe(true)
  await card.locator(".aspect-square").first().hover()
  await expect.poll(() => page.evaluate(() => !(Reflect.get(window, "lastPreviewAudio") as HTMLAudioElement).paused)).toBe(true)
  await page.evaluate(() => (Reflect.get(window, "lastPreviewAudio") as HTMLAudioElement).dispatchEvent(new Event("error")))
  await page.getByRole("button", { name: "Retry preview" }).click()
  await expect.poll(() => page.evaluate(() => !(Reflect.get(window, "lastPreviewAudio") as HTMLAudioElement).paused)).toBe(true)
  await expect(page.getByRole("button", { name: "Retry preview" })).toHaveCount(0)
  expect(countries).toEqual(["us", "us", "us", "jp"])
})

test("transient search errors can be retried without reloading", async ({ page }) => {
  let failing = true
  await page.route("https://itunes.apple.com/search?*", (route) => failing
    ? route.fulfill({ status: 503, body: "Temporary failure" })
    : route.fulfill({ json: { results } }))
  await page.goto("/gallery/vinyl/")
  await page.locator("div.group.cursor-pointer .aspect-square").first().hover()
  await expect(page.getByRole("button", { name: "Retry preview" })).toBeVisible()
  failing = false
  await page.getByRole("button", { name: "Retry preview" }).click()
  await expect.poll(() => page.evaluate(() => {
    const audio = Reflect.get(window, "lastPreviewAudio") as HTMLAudioElement | undefined
    return Boolean(audio && !audio.paused && audio.currentTime > 0)
  })).toBe(true)
})

test("leaving a card cancels a pending search instead of playing late", async ({ page }) => {
  await page.route("https://itunes.apple.com/search?*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500))
    await route.fulfill({ json: { results } }).catch(() => {})
  })
  await page.goto("/gallery/vinyl/")
  await page.mouse.click(10, 10)
  const pending = page.waitForRequest("https://itunes.apple.com/search?*")
  await page.locator("div.group.cursor-pointer .aspect-square").first().hover()
  await pending
  await page.mouse.move(0, 0)
  await page.waitForTimeout(800)
  expect(await page.evaluate(() => Reflect.get(window, "lastPreviewAudio"))).toBeUndefined()
})

test("mobile preview can be played, stopped and played again", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.route("https://itunes.apple.com/search?*", (route) => route.fulfill({ json: { results } }))
  await page.goto("/gallery/vinyl/")
  const sleeve = page.locator(".record-card .aspect-square").first()
  await sleeve.click()
  await expect.poll(() => page.evaluate(() => {
    const audio = Reflect.get(window, "lastPreviewAudio") as HTMLAudioElement | undefined
    return Boolean(audio && !audio.paused && audio.currentTime > 0)
  })).toBe(true)
  await sleeve.click()
  await expect.poll(() => page.evaluate(() => (Reflect.get(window, "lastPreviewAudio") as HTMLAudioElement).paused)).toBe(true)
  await sleeve.click()
  await expect.poll(() => page.evaluate(() => !(Reflect.get(window, "lastPreviewAudio") as HTMLAudioElement).paused)).toBe(true)
})

test("a saved song wins over another track on the same record", async ({ page }) => {
  const queries: string[] = []
  await page.route("https://itunes.apple.com/search?*", route => {
    const term = new URL(route.request().url()).searchParams.get("term")!
    queries.push(term)
    return route.fulfill({ json: { results: [
      { previewUrl, artistName: "Eagles", trackName: "Take It Easy", collectionName: "Eagles Live" },
      { previewUrl: previewUrl + "#live", artistName: "Eagles", trackName: "Hotel California (Live)", collectionName: "Eagles Live" },
    ] } })
  })
  await page.goto("/gallery/vinyl/")
  const card = page.locator('[data-record="4118957"]')
  await card.getByRole("button", { name: "Play preview" }).click()
  await expect(card.locator("[data-preview-status]")).toHaveText("Hotel California (Live) — Eagles")
  expect(queries).toEqual(["Eagles Hotel California"])
})

test("hover slides the record out, spins it in place and tilts the sleeve with the pointer", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.route("https://itunes.apple.com/search?*", route => route.fulfill({ json: { results } }))
  await page.goto("/gallery/vinyl/")
  await page.mouse.click(10, 10)
  const card = page.locator(".record-card").first()
  const cover = card.locator(".record-cover")
  const disc = card.locator(".record-disc")
  await expect(disc).toBeHidden()
  await cover.hover({ position: { x: 12, y: 12 } })
  await expect(card).toHaveAttribute("data-playing", "true")
  await expect(disc).toHaveCSS("translate", "62%")
  const rotation = () => disc.evaluate(el => getComputedStyle(el).rotate)
  const start = await rotation()
  await expect.poll(rotation).not.toBe(start)
  const tilt = () => cover.locator(".record-sleeve").evaluate(el => {
    const matrix = new DOMMatrix(getComputedStyle(el).transform)
    return [Math.sign(matrix.m13), Math.sign(matrix.m23)]
  })
  await expect.poll(tilt).toEqual([1, 1])
  const rect = (await cover.boundingBox())!
  await page.mouse.move(rect.x + rect.width - 12, rect.y + rect.height - 12)
  await expect.poll(tilt).toEqual([-1, -1])
  await page.mouse.move(0, 0)
  await expect(disc).toBeHidden()
  await expect(cover.locator(".record-sleeve")).toHaveCSS("transform", "none")
  await expect(card).toHaveAttribute("data-playing", "false")
})

test("the rightmost desktop cover also slides its disc to the right", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 })
  await page.route("https://itunes.apple.com/search?*", route => route.fulfill({ json: { results } }))
  await page.goto("/gallery/vinyl/")
  const card = page.locator(".record-card").nth(4)
  await card.locator(".record-cover").hover()
  await expect(card.locator(".record-disc")).toHaveCSS("translate", "62%")
  const label = (await card.locator(".record-disc img").boundingBox())!
  const sleeve = (await card.locator(".record-sleeve").boundingBox())!
  expect(label.x + label.width / 2).toBeGreaterThan(sleeve.x + sleeve.width)
  expect(label.x + label.width / 2 + sleeve.width * .45).toBeLessThanOrEqual(1024)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test("the last column opens right and reduced motion keeps the record still", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.route("https://itunes.apple.com/search?*", route => route.fulfill({ json: { results } }))
  await page.goto("/gallery/vinyl/")
  const card = page.locator(".record-card").nth(1)
  await card.locator(".record-cover").click()
  const disc = card.locator(".record-disc")
  await expect(disc).toHaveCSS("translate", "62%")
  const vinyl = (await disc.boundingBox())!
  const sleeve = (await card.locator(".record-sleeve").boundingBox())!
  expect(vinyl.x + vinyl.width).toBeGreaterThan(sleeve.x + sleeve.width)
  expect(vinyl.x + vinyl.width).toBeLessThanOrEqual(390)
  await expect(disc).toHaveCSS("animation-name", "none")
  await expect(card.locator(".record-sleeve")).toHaveCSS("transform", "none")
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test("English album search preserves Korean playback queries, titles and the translated track list", async ({ page }) => {
  const queries: string[] = []
  const scripts: string[] = []
  page.on("request", req => { if (req.resourceType() === "script") scripts.push(req.url()) })
  await page.route("https://itunes.apple.com/search?*", route => {
    queries.push(new URL(route.request().url()).searchParams.get("term")!)
    return route.fulfill({ json: { results: [
      { previewUrl, artistName: "유재하", trackName: "그대 내 품에", collectionName: "사랑하기 때문에" },
    ] } })
  })
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto("/gallery/vinyl/")
  const field = page.locator("#record-search")
  await field.fill("Because I Love You")
  const card = page.locator(".record-card:visible")
  await expect(card).toHaveCount(1)
  await expect(card.locator("h2")).toContainText("사랑하기 때문에")
  await expect(card.locator("p")).toContainText("Yoo Jae Ha")
  expect(scripts.some(url => url.includes("record-labels."))).toBe(false)
  await card.locator("button").click()
  await expect(card.locator("[data-preview-status]")).toHaveText("그대 내 품에 / You in My Arms — 유재하 / Yoo Jae Ha")
  expect(queries[0]).toContain("유재하")
  await card.locator("h2 a").click()
  await expect(page).toHaveTitle(/사랑하기 때문에 \/ Because I Love You/)
  await expect(page.locator(".track-table tbody tr").nth(1)).toContainText("You in My Arms")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.locator("[data-collection-return]").click()
  await expect(field).toHaveValue("Because I Love You")
  await expect(card).toHaveCount(1)
})
