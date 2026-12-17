import { createPreviewSearchPlan, type PreviewData } from "@/lib/music-preview"
import { artistNames } from "@/lib/music-aliases"
import { searchItunesPreview } from "@/lib/itunes-preview"

// One owner for pending searches, playback and fades; leaving invalidates all three.
export function mountRecords() {
  const grid = document.querySelector<HTMLElement>(".record-index")
  if (!grid) return
  const lifetime = new AbortController()
  const compact = matchMedia("(max-width: 767px), (hover: none)")
  const cache = new Map<string, PreviewData>()
  let active: HTMLElement | undefined, audio: HTMLAudioElement | undefined
  let search: AbortController | undefined, timer: ReturnType<typeof setTimeout> | undefined
  let request = 0, fade = 0
  let tiltFrame = 0
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")
  const state = (card: HTMLElement, label: string, action = "Play preview") => {
    card.querySelector("[data-preview-status]")!.textContent = label
    const button = card.querySelector<HTMLButtonElement>("[data-preview-button]")!
    button.textContent = action === "Cancel preview" ? "Cancel" : action === "Stop preview" ? "Stop" : action === "Retry preview" ? "Retry" : "Play"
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
    positionDisc(card)
    const disc = card.querySelector<HTMLElement>(".record-disc")!
    if (!disc.firstChild) {
      // Reuse the browser's selected cover size only when the record is first opened.
      const art = card.querySelector<HTMLImageElement>(".record-sleeve > img")!
      const label = new Image(64, 64)
      label.alt = ""
      label.src = art.currentSrc || art.src
      disc.append(label)
    }
    card.dataset.sleeve = "right"
  }
  const play = async (card: HTMLElement) => {
    activate(card)
    const id = ++request
    search?.abort(); releaseAudio()
    state(card, "Searching…", "Cancel preview")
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
      // Do not load the title dictionary before playback or delay audio for it.
      const { trackName, artistName } = data!
      if (/[가-힣]/.test(trackName + artistName)) {
        import("../record-labels").then(({ artistLabel, titleLabel, labelText }) => {
          if (audio !== player || request !== id || player.paused) return
          const track = labelText(titleLabel(trackName, "track"))
          const artist = labelText(artistLabel(artistName))
          state(card, track + " — " + artist, "Stop preview")
        }).catch(() => { /* Keep the original storefront credit offline. */ })
      }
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
  // Delegate interactions to the grid so the number of listeners stays constant.
  const opts = { signal: lifetime.signal }
  const cardOf = (target: EventTarget | null) => target instanceof Element
    ? target.closest<HTMLElement>("[data-record]") : null
  const cue = (event: PointerEvent | FocusEvent) => {
    const card = cardOf(event.target)
    if (compact.matches || !card || active === card || cardOf(event.relatedTarget) === card) return
    activate(card)
    timer = setTimeout(() => { if (active === card) void play(card) }, 300)
  }
  const leave = (event: PointerEvent | FocusEvent) => {
    if (compact.matches || !active || cardOf(event.target) !== active) return
    if (cardOf(event.relatedTarget) !== active) {
      stop()
    } else if (event.target instanceof Element && event.target.closest(".record-cover")) {
      cancelAnimationFrame(tiltFrame)
      active.style.removeProperty("--record-tilt")
    }
  }
  grid.addEventListener("pointerover", cue, opts)
  grid.addEventListener("pointerout", leave, opts)
  grid.addEventListener("focusout", leave, opts)
  grid.addEventListener("pointermove", ({ target, clientX, clientY }) => {
    if (!active || compact.matches || reducedMotion.matches || !(target instanceof Element)) return
    const cover = target.closest<HTMLElement>(".record-cover")
    if (!cover) return
    const card = active
    cancelAnimationFrame(tiltFrame)
    tiltFrame = requestAnimationFrame(() => {
      const rect = cover.getBoundingClientRect()
      const angle = (ratio: number) => Math.max(-15, Math.min(15, (ratio - .5) * 30)).toFixed(1)
      const y = angle((clientX - rect.left) / rect.width)
      const x = angle(1 - (clientY - rect.top) / rect.height)
      card.style.setProperty("--record-tilt", `perspective(800px) rotateY(${y}deg) rotateX(${x}deg)`)
    })
  }, opts)
  grid.addEventListener("click", event => {
    const card = cardOf(event.target)
    if (!card || !(event.target instanceof Element)) return
    if (!event.target.closest("[data-preview-button]")) {
      if (!compact.matches || !event.detail || !event.target.closest(".record-cover") || event.button ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
    }
    clearTimeout(timer)
    const action = card.querySelector("[data-preview-button]")?.getAttribute("aria-label")
    if (active === card && (action === "Cancel preview" || action === "Stop preview")) stop()
    else void play(card)
  }, opts)
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && active) stop()
  }, opts)
  mountRecordFilter(grid, stop, opts)
  window.addEventListener("resize", () => {
    if (active) positionDisc(active)
  }, { signal: lifetime.signal })
  window.addEventListener("pagehide", stop, { signal: lifetime.signal })
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop() }, { signal: lifetime.signal })
  return () => { stop(); lifetime.abort() }
}

// Keep text matching local. Only a preview action contacts a music service.
function mountRecordFilter(grid: HTMLElement, stop: () => void, opts: AddEventListenerOptions) {
  const input = document.querySelector<HTMLInputElement>("#record-search")!
  const clear = document.querySelector<HTMLButtonElement>("[data-clear-filter]")!
  const count = document.querySelector<HTMLElement>("[data-record-count]")!
  const empty = document.querySelector<HTMLElement>("[data-no-records]")!
  const normalize = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")
  const aliases = new Map(artistNames.flatMap(names => names.map(name => [normalize(name), names.join(" ")] as const)))
  const cards = Array.from(grid.querySelectorAll<HTMLElement>("[data-record]"))
  const terms = new Map<HTMLElement, string>()
  const matches = (card: HTMLElement, query: string[]) => {
    if (!query.length) return true
    let text = terms.get(card)
    if (!text) {
      const { artist = "", album = "", year = "" } = card.dataset
      const names = artist.split(",").map(name => aliases.get(normalize(name.replace(/\s*\(\d+\)\s*$/, ""))) || "")
      const display = Array.from(card.querySelectorAll(".record-english"), node => node.textContent || "")
      text = [artist, ...names, album, ...display, year].map(normalize).join(" ")
      terms.set(card, text)
    }
    return query.every(word => text.includes(word))
  }
  const filter = (updateUrl: boolean) => {
    const value = input.value.trim()
    const query = value.split(/\s+/).map(normalize).filter(Boolean)
    let visible = 0
    for (const card of cards) {
      card.hidden = !matches(card, query)
      if (!card.hidden) visible++
    }
    clear.disabled = !input.value
    count.textContent = value ? `${visible} of ${cards.length} records` : `${cards.length} records`
    empty.hidden = visible > 0
    if (updateUrl) {
      const url = new URL(location.href)
      if (value) url.searchParams.set("q", value)
      else url.searchParams.delete("q")
      url.hash = ""
      history.replaceState(history.state, "", url)
    }
  }
  const change = () => { stop(); filter(true) }
  input.addEventListener("input", change, opts)
  clear.addEventListener("click", () => { input.value = ""; input.focus(); change() }, opts)
  input.value = new URLSearchParams(location.search).get("q") || ""
  if (input.value) filter(false)
  const target = document.getElementById(location.hash.slice(1))
  if (target && grid.contains(target) && !target.closest("[hidden]") &&
      (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "navigate") {
    requestAnimationFrame(() => target.scrollIntoView({ block: "center" }))
  }
}
