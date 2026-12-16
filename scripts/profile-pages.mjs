import { chromium } from "@playwright/test"

// Run with fresh contexts, separately from the visual fixtures. No visitor events.
const origin = process.argv[2] || "http://127.0.0.1:3100"
const mobile = !process.argv.includes("--desktop")
const index = await fetch(new URL("/document-build.json", origin))
if (!index.ok) throw new Error(`Document index unavailable: ${index.status}`)
const { pages } = await index.json()
const paths = ["/", "/about/", "/publications/", "/projects/", "/gallery/photos/", "/gallery/vinyl/",
  pages.find(path => /^\/gallery\/vinyl\/\d+\/$/.test(path)), "/blog/", "/blog/search/",
  pages.find(path => /^\/blog\/ko\/[^/]+\/$/.test(path))].filter(Boolean)
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "chrome" })
try {
  for (const path of paths) {
    const page = await browser.newPage(mobile
      ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
      : { viewport: { width: 1440, height: 900 } })
    await page.addInitScript(small => {
      Object.defineProperties(navigator, {
        doNotTrack: { value: "1" },
        deviceMemory: { value: small ? 2 : 8 },
        hardwareConcurrency: { value: small ? 2 : 8 },
      })
      window.longTasks = []
      const observer = new PerformanceObserver(list => {
        for (const entry of list.getEntries()) window.longTasks.push(Math.round(entry.duration))
      })
      observer.observe({ type: "longtask", buffered: true })
    }, mobile)
    const session = await page.context().newCDPSession(page)
    await session.send("Emulation.setCPUThrottlingRate", { rate: mobile ? 4 : 1 })
    await session.send("Network.enable")
    const requests = new Set()
    const errors = []
    let bytes = 0
    session.on("Network.responseReceived", ({ requestId, response }) => {
      if (!response.url.startsWith("http")) return
      requests.add(requestId)
      if (response.status >= 400) errors.push([response.status, new URL(response.url).pathname])
    })
    session.on("Network.loadingFinished", ({ requestId, encodedDataLength }) => {
      if (requests.has(requestId)) bytes += encodedDataLength
    })
    page.on("requestfailed", request => errors.push([request.failure()?.errorText, new URL(request.url()).pathname]))
    await page.goto(new URL(path, origin).href, { waitUntil: "networkidle", timeout: 45000 })
    await page.waitForTimeout(1200)
    const metrics = await page.evaluate(() => ({
      firstContentfulPaintMs: Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime),
      longTasksMs: window.longTasks,
      renderer: document.querySelector(".beam-stage")?.dataset.renderer,
    }))
    console.log(JSON.stringify({ path, mobile, bytes, requests: requests.size, ...metrics, errors }))
    if (errors.length) process.exitCode = 1
    await page.close()
  }
} finally {
  await browser.close()
}
