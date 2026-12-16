export function mountPhotos() {
  const root = document.querySelector<HTMLElement>("[data-photo-index]")
  if (!root) return
  const photos = Array.from(root.querySelectorAll<HTMLAnchorElement>("a.photo-print"))
  const abort = new AbortController()
  let dialog: HTMLDialogElement | undefined
  const open = (index: number, opener: HTMLElement) => {
    dialog?.close()
    const viewer = document.createElement("dialog")
    dialog = viewer
    viewer.className = "document-viewer"
    viewer.setAttribute("aria-label", "Photo viewer")
    viewer.innerHTML = `
      <div class="viewer-content">
        <div class="viewer-heading"><strong></strong><button type="button" aria-label="Close photo viewer">Close [×]</button></div>
        <div class="viewer-frame">
          <img alt="" draggable="false">
          <span role="status"></span><button type="button" hidden>Retry</button>
        </div>
        <div class="viewer-controls">
          <button type="button" aria-label="Show previous photo">&lt; Previous</button>
          <span aria-live="polite" aria-atomic="true"></span>
          <button type="button" aria-label="Show next photo">Next &gt;</button>
        </div>
      </div>`
    const frame = viewer.querySelector<HTMLElement>(".viewer-frame")!
    const status = frame.querySelector("span")!
    const retry = frame.querySelector("button")!
    const count = viewer.querySelector("[aria-live]")!
    const title = viewer.querySelector("strong")!
    let img = frame.querySelector("img")!
    const show = (next: number) => {
      index = (next + photos.length) % photos.length
      const link = photos[index]
      const label = link.querySelector("span")?.textContent || "Photo"
      title.textContent = label
      count.textContent = `${index + 1} / ${photos.length}`
      status.textContent = "Loading…"
      if (document.activeElement === retry) viewer.querySelector("button")!.focus()
      retry.hidden = true
      // Replace the old image so a late load cannot overwrite the current status.
      const photo = new Image()
      photo.draggable = false
      photo.alt = label
      photo.hidden = true
      photo.onload = () => {
        if (photo !== img) return
        status.textContent = ""
        photo.hidden = false
      }
      photo.onerror = () => {
        if (photo !== img) return
        status.textContent = "Couldn’t load this photo."
        retry.hidden = false
      }
      img.replaceWith(photo)
      img = photo
      photo.src = link.href
    }
    retry.addEventListener("click", () => show(index))
    viewer.querySelector('[aria-label="Close photo viewer"]')!.addEventListener("click", () => viewer.close())
    viewer.querySelector('[aria-label="Show previous photo"]')!.addEventListener("click", () => show(index - 1))
    viewer.querySelector('[aria-label="Show next photo"]')!.addEventListener("click", () => show(index + 1))
    viewer.addEventListener("keydown", event => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: photos.length - 1 }
      if (!Object.hasOwn(target, event.key)) return
      event.preventDefault()
      show(target[event.key as keyof typeof target])
    })
    // Restore native panning once zoomed in.
    const viewport = window.visualViewport
    const updateZoom = () => frame.classList.toggle("is-zoomed", (viewport?.scale || 1) > 1)
    viewport?.addEventListener("resize", updateZoom)
    updateZoom()
    let start: Touch | undefined
    let lastSwipe = -Infinity
    viewer.addEventListener("touchstart", event => {
      start = event.touches.length === 1 ? event.touches[0] : undefined
    }, { passive: true })
    viewer.addEventListener("touchcancel", () => { start = undefined })
    viewer.addEventListener("touchend", event => {
      const first = start
      start = undefined
      if (!first || event.touches.length || (window.visualViewport?.scale || 1) > 1) return
      const last = event.changedTouches[0]
      const dx = last.clientX - first.clientX, dy = last.clientY - first.clientY
      // A browser can suppress the first click immediately after a swipe.
      // Accept only a stationary tap released on the same button and cancel
      // the synthetic click to avoid advancing twice.
      if (first.target instanceof HTMLButtonElement) {
        if (event.cancelable && event.timeStamp - lastSwipe < 400 && Math.hypot(dx, dy) < 10 &&
            document.elementFromPoint(last.clientX, last.clientY) === first.target) {
          event.preventDefault()
          first.target.click()
        }
        return
      }
      if (!(first.target instanceof Node) || !frame.contains(first.target)) return
      if (Math.abs(dx) < 48 || Math.abs(dx) <= Math.abs(dy) * 1.5) return
      lastSwipe = event.timeStamp
      if (event.cancelable) event.preventDefault()
      show(index + (dx < 0 ? 1 : -1))
    })
    viewer.addEventListener("click", event => { if (event.target === viewer) viewer.close() })
    viewer.addEventListener("close", () => {
      viewport?.removeEventListener("resize", updateZoom)
      viewer.remove()
      if (dialog === viewer) {
        dialog = undefined
        opener.focus({ preventScroll: true })
      }
    }, { once: true })
    show(index)
    document.body.append(viewer)
    viewer.showModal()
  }
  root.addEventListener("click", event => {
    const photo = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a.photo-print")
    if (!photo) return
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) return
    event.preventDefault()
    open(photos.indexOf(photo), photo)
  }, { signal: abort.signal })
  return () => { abort.abort(); dialog?.close() }
}
