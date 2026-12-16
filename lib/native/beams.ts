import type { Canvas, Picture, ThorVGNamespace } from "@thorvg/webcanvas"
import { withBasePath } from "@/lib/paths"

// ThorVG owns a global engine. Serialize startup across StrictMode mounts.
let startup = Promise.resolve()
const MAX_PIXELS = 1280 * 720
const QUALITY = [1, .75, .5]
const COUNTS = [18, 14, 10]

export function mountBeams(host: HTMLElement) {
  const asset = (path: string) => host.dataset.assetOrigin ? new URL(path, host.dataset.assetOrigin).href : withBasePath(path)
  const motion = matchMedia("(prefers-reduced-motion: reduce)")
  const abort = new AbortController()
  let disposed = false, initializing = false
  let canvas: Canvas | undefined
  let engine: ThorVGNamespace | undefined
  let element: HTMLCanvasElement | undefined
  let pictures: Picture[] = []
  let raf = 0, frames = 0, quality = 0, fps = 60
  let width = 1, height = 1, previous = 0, rendered = 0, sampleStart = 0, slow = 0, samples = 0
  const epoch = performance.now()
  const fixedTime = import.meta.env.DEV || (typeof __VISUAL_FIXTURE__ !== 'undefined' && __VISUAL_FIXTURE__)
    ? new URLSearchParams(location.search).get("beamTime") : null

  if (fixedTime === null && document.documentElement.hasAttribute("data-lightweight")) {
    host.dataset.renderer = "static"
    return () => {}
  }

  function destroyScene() {
    cancelAnimationFrame(raf)
    // Release textures while the renderer's context still exists. Context-loss
    // cleanup is best effort; it must never prevent the static fallback.
    try { canvas?.remove() } catch {}
    pictures.forEach((picture) => { try { picture.dispose() } catch {} })
    pictures = []
    try { canvas?.destroy() } catch {}
    canvas = undefined
    try { engine?.term() } catch {}
    engine = undefined
    element?.remove()
    element = undefined
  }
  function resize() {
    if (!canvas || !element) return
    const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (innerWidth * innerHeight))) * QUALITY[quality]
    const nextWidth = Math.max(1, Math.floor(innerWidth * scale))
    const nextHeight = Math.max(1, Math.floor(innerHeight * scale))
    if (element.width === nextWidth && element.height === nextHeight && width === nextWidth && height === nextHeight) return
    width = nextWidth
    height = nextHeight
    canvas.resize(width, height)
    element.style.width = "100%"
    element.style.height = "100%"
    host.dataset.quality = String(quality)
    if (motion.matches || fixedTime !== null) draw(fixedTime === null ? 0 : Number(fixedTime))
  }
  function draw(seconds: number) {
    if (!canvas || !element) return
    pictures.forEach((picture, index) => {
      if (index >= COUNTS[quality]) { picture.opacity(0); return }
      const phase = index * 2.39996
      const angle = -.48 + Math.sin(seconds * .08 + phase) * .045
      const cos = Math.cos(angle), sin = Math.sin(angle)
      const sx = width * (.095 + (index % 3) * .023) / 96
      const sy = height * 2.7 / 512
      const x = ((index / COUNTS[quality] * 1.5 + seconds * .009) % 1.5 - .25) * width
      const y = -height * .8 + Math.sin(seconds * .12 + phase) * height * .14
      picture.transform({
        e11: cos * sx, e12: -sin * sy, e13: x,
        e21: sin * sx, e22: cos * sy, e23: y,
        e31: 0, e32: 0, e33: 1,
      }).opacity(Math.round(65 + 35 * (1 + Math.sin(seconds * .35 + phase))))
    })
    canvas.update().render()
    frames++
    if (frames === 1 || frames % 15 === 0) host.dataset.frames = String(frames)
  }
  function animate(now: number) {
    if (disposed || fixedTime !== null) return
    // The current preference can update before its change event is delivered.
    // Release the GPU scene here too, rather than leaving a stopped canvas alive.
    if (motion.matches) { fallback(); return }
    if (document.hidden) return
    const elapsed = previous ? now - previous : 0
    previous = now
    if (elapsed > 0) { samples++; if (elapsed > 24) slow++ }
    if (!sampleStart) sampleStart = now
    if (now - sampleStart > 3000) {
      // Do not require 60 frames in three seconds: the slowest GPUs never reach that.
      if (samples >= 3 && slow / samples > .15) {
        if (quality < 2) { quality++; resize() } else fps = 30
      }
      sampleStart = now; slow = 0; samples = 0
      host.dataset.fps = String(fps)
    }
    if (now - rendered >= 1000 / fps - 1) {
      try { draw((now - epoch) / 1000) } catch { fallback(); return }
      rendered = now
    }
    raf = requestAnimationFrame(animate)
  }
  function resume() {
    cancelAnimationFrame(raf)
    previous = 0; sampleStart = 0; slow = 0; samples = 0
    if (disposed) return
    if (motion.matches && fixedTime === null) { fallback(); return }
    if (document.hidden) return
    if (!canvas) {
      if (host.dataset.renderer === "pending") initialize()
      return
    }
    if (motion.matches || fixedTime !== null) draw(fixedTime === null ? 0 : Number(fixedTime))
    else raf = requestAnimationFrame(animate)
  }
  function fallback() {
    destroyScene()
    host.dataset.renderer = "static"
  }
  function initialize() {
    if (disposed || initializing || canvas) return
    // Fixed time is a development-only visual fixture. Public reduced motion loads no engine.
    if (motion.matches && fixedTime === null) { host.dataset.renderer = "static"; return }
    initializing = true
    host.dataset.renderer = "loading"
    startup = startup.catch(() => {}).then(async () => {
      if (disposed || (motion.matches && fixedTime === null)) return
      try {
        const [{ default: ThorVG }, textures] = await Promise.all([
          import("@thorvg/webcanvas"),
          Promise.all([0, 1, 2].map(async (i) => {
            const response = await fetch(asset(`/asset/beams/${i}.png`), { signal: abort.signal })
            if (!response.ok) throw new Error("Beam texture unavailable")
            return new Uint8Array(await response.arrayBuffer())
          })),
        ])
        if (disposed || (motion.matches && fixedTime === null)) return
        for (const renderer of ["wg", "gl"] as const) {
          if (renderer === "wg" && !Reflect.get(navigator, "gpu")) continue
          try {
            engine = await ThorVG.init({ renderer, locateFile: () => asset("/vendor/thorvg/thorvg.wasm") })
            if (disposed || (motion.matches && fixedTime === null)) { destroyScene(); return }
            element = document.createElement("canvas")
            element.id = "thorvg-beams"
            element.setAttribute("aria-hidden", "true")
            host.append(element)
            canvas = new engine.Canvas("#thorvg-beams", { width: 1, height: 1, enableDevicePixelRatio: false })
            for (let i = 0; i < COUNTS[0]; i++) {
              const picture = new engine.Picture()
              pictures.push(picture)
              picture.load(textures[i % 3], { type: "png" })
              canvas.add(picture)
            }
            resize()
            draw(fixedTime === null ? 0 : Number(fixedTime))
            host.dataset.renderer = renderer
            element.addEventListener("webglcontextlost", (event) => { event.preventDefault(); fallback() }, { once: true })
            resume()
            return
          } catch {
            // init can fail after loading its singleton. Reset it before GL retry.
            if (!engine) { try { engine = await ThorVG.init() } catch {} }
            destroyScene()
            if (disposed) return
          }
        }
        fallback()
      } catch { if (!disposed) fallback() }
    }).finally(() => {
      initializing = false
      if (!disposed && motion.matches && fixedTime === null) { destroyScene(); host.dataset.renderer = "static" }
    })
  }
  function preferencesChanged() {
    if (motion.matches && fixedTime === null) fallback()
    else if (canvas) resume()
    else initialize()
  }
  // Let the browser paint the document before fetching the optional GPU engine.
  // A background tab starts on its first visible frame.
  let resizeFrame = 0, startFrame = 0
  const scheduleResize = () => {
    if (resizeFrame) return
    resizeFrame = requestAnimationFrame(() => { resizeFrame = 0; resize() })
  }
  if (fixedTime !== null || motion.matches) initialize()
  else {
    host.dataset.renderer = "pending"
    startFrame = requestAnimationFrame(() => {
      startFrame = requestAnimationFrame(() => {
        if (!document.hidden && host.dataset.renderer === "pending") initialize()
      })
    })
  }
  window.addEventListener("resize", scheduleResize)
  document.addEventListener("visibilitychange", resume)
  motion.addEventListener("change", preferencesChanged)
  return () => {
    disposed = true
    abort.abort()
    cancelAnimationFrame(startFrame)
    cancelAnimationFrame(resizeFrame)
    window.removeEventListener("resize", scheduleResize)
    document.removeEventListener("visibilitychange", resume)
    motion.removeEventListener("change", preferencesChanged)
    destroyScene()
  }
}
