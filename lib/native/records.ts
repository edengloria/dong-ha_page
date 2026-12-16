import { createPreviewSearchPlan, type PreviewData } from "@/lib/music-preview"
import { searchItunesPreview } from "@/lib/itunes-preview"

// One owner for pending searches, playback and fades; leaving invalidates all three.
export function mountRecords(root: ParentNode = document) {
  const lifetime = new AbortController()
  const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-record]"))
  const cache = new Map<string, PreviewData>()
  let active: HTMLElement | undefined, audio: HTMLAudioElement | undefined
  let search: AbortController | undefined, timer: ReturnType<typeof setTimeout> | undefined
  let request = 0, fade = 0
  let tiltFrame = 0
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")
  const mobile = () => matchMedia("(max-width: 767px), (hover: none)").matches
  const state = (card: HTMLElement, label: string, action = "Play preview") => {
    card.querySelector("[data-preview-status]")!.textContent = label
    const button = card.querySelector<HTMLButtonElement>("[data-preview-button]")!
    button.textContent = action === "Stop preview" ? "Stop" : action === "Retry preview" ? "Retry" : "Play"
    button.setAttribute("aria-label", action)
    card.dataset.playing = String(action === "Stop preview")
  }
  const releaseAudio = () => {
    cancelAnimationFrame(fade)
    if (audio) { audio.onended = null; audio.onerror = null; audio.pause(); audio.removeAttribute("src"); audio.load(); audio = undefined }
  }
  const stop = () => {
    request++; clearTimeout(timer); search?.abort(); search = undefined; releaseAudio()
    cancelAnimationFrame(tiltFrame)
    if (active) {
      state(active, "")
      delete active.dataset.sleeve
      active.style.removeProperty("--sleeve-offset")
      active.style.removeProperty("--record-tilt")
    }
    active = undefined
  }
  const positionDisc = (card: HTMLElement) => {
    const rect = card.getBoundingClientRect()
    // Make room for the exposed half of the LP and its tilt without moving the hit area.
    const room = document.documentElement.clientWidth - rect.right
    const offset = Math.min(0, room - rect.width * .56 - 6)
    card.style.setProperty("--sleeve-offset", `${offset}px`)
  }
  const activate = (card: HTMLElement) => {
    if (active === card) return
    stop()
    active = card
    card.dataset.sleeve = "right"
    positionDisc(card)
  }
  const play = async (card: HTMLElement) => {
    activate(card)
    const id = ++request
    search?.abort(); releaseAudio()
    state(card, "Searching…")
    const key = card.dataset.record!
    let data = cache.get(key)
    if (!data) {
      const controller = new AbortController(); search = controller
      try {
        data = await searchItunesPreview(createPreviewSearchPlan({
          album: card.dataset.album!,
          artist: card.dataset.artist!,
          customQuery: card.dataset.customQuery,
          selectedTitle: card.dataset.selectedTitle,
          tracks: JSON.parse(card.dataset.tracks || "[]"),
        }), controller.signal) || undefined
        if (id !== request || active !== card || controller.signal.aborted) return
        if (!data) { state(card, "No preview", "Retry preview"); return }
        cache.set(key, data)
      } catch {
        if (id === request && active === card && !controller.signal.aborted) state(card, "Search unavailable", "Retry preview")
        return
      }
    }
    if (id !== request || active !== card) return
    const player = new Audio(data.url); audio = player; player.volume = .01
    const failed = (error?: unknown) => {
      if (id !== request || audio !== player) return
      player.pause()
      const blocked = error instanceof DOMException && error.name === "NotAllowedError"
      state(card, blocked ? "Click Play to listen" : "Playback unavailable", blocked ? "Play preview" : "Retry preview")
    }
    player.onerror = () => failed()
    player.onended = () => { if (audio === player) stop() }
    // Cached previews call play in the click event's activation window.
    player.play().then(() => {
      if (id !== request || audio !== player) { player.pause(); return }
      state(card, `${data!.trackName} — ${data!.artistName}`, "Stop preview")
      const start = performance.now()
      const step = (now: number) => {
        if (audio !== player) return
        const ratio = Math.min(1, (now - start) / 180)
        player.volume = .01 + ratio * .49
        if (ratio < 1) fade = requestAnimationFrame(step)
      }
      fade = requestAnimationFrame(step)
    }).catch(failed)
  }
  cards.forEach((card) => {
    const opts = { signal: lifetime.signal }
    const button = card.querySelector<HTMLButtonElement>("[data-preview-button]")!
    button.hidden = false
    const cover = card.querySelector<HTMLAnchorElement>(".record-cover")!
    const cue = () => {
      if (mobile() || active === card) return
      activate(card)
      timer = setTimeout(() => { if (active === card) void play(card) }, 300)
    }
    const tilt = ({ clientX, clientY }: PointerEvent) => {
      if (active !== card || mobile() || reducedMotion.matches) return
      cancelAnimationFrame(tiltFrame)
      tiltFrame = requestAnimationFrame(() => {
        // Measure the stationary link, keeping its hit area independent of the rotating artwork.
        const rect = cover.getBoundingClientRect()
        const angle = (ratio: number) => Math.max(-15, Math.min(15, (ratio - .5) * 30)).toFixed(1)
        const y = angle((clientX - rect.left) / rect.width)
        const x = angle(1 - (clientY - rect.top) / rect.height)
        card.style.setProperty("--record-tilt", `perspective(800px) rotateY(${y}deg) rotateX(${x}deg)`)
      })
    }
    card.addEventListener("pointerenter", cue, opts)
    cover.addEventListener("pointerenter", tilt, opts)
    cover.addEventListener("pointermove", tilt, opts)
    cover.addEventListener("pointerleave", () => {
      if (active !== card) return
      cancelAnimationFrame(tiltFrame)
      card.style.removeProperty("--record-tilt")
    }, opts)
    card.addEventListener("pointerleave", () => { if (!mobile() && active === card) stop() }, opts)
    card.addEventListener("focusin", cue, opts)
    card.addEventListener("focusout", (event) => { if (!mobile() && !card.contains(event.relatedTarget as Node) && active === card) stop() }, opts)
    button.addEventListener("click", () => { clearTimeout(timer); if (active === card && audio && !audio.paused) stop(); else void play(card) }, opts)
    cover.addEventListener("click", (event) => {
      if (!mobile() || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault(); clearTimeout(timer)
      if (active === card && audio && !audio.paused) stop(); else void play(card)
    }, opts)
  })
  window.addEventListener("resize", () => {
    if (active) positionDisc(active)
  }, { signal: lifetime.signal })
  window.addEventListener("pagehide", stop, { signal: lifetime.signal })
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop() }, { signal: lifetime.signal })
  return () => { stop(); lifetime.abort() }
}
