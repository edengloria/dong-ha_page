import { mountBeams } from "./beams"

// On narrow screens the shared masthead fills the first viewport. Internal
// navigation should reach the chosen content, without disturbing reloads,
// incoming links, fragment targets or browser history restoration.
if (document.body.dataset.documentPage !== "/" && matchMedia("(max-width: 900px)").matches &&
    !location.hash && !scrollY && document.referrer && new URL(document.referrer).origin === location.origin &&
    (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "navigate") {
  document.getElementById("main-content")?.scrollIntoView()
}

const host = document.querySelector<HTMLElement>(".beam-stage")
if (host) mountBeams(host)
// Keep the collection filter when returning via the album's own back link.
const back = document.querySelector<HTMLAnchorElement>("[data-collection-return]")
if (back && document.referrer) {
  const from = new URL(document.referrer)
  const target = new URL(back.href)
  const query = from.searchParams.get("q")
  if (from.origin === target.origin && from.pathname === target.pathname && query) {
    target.searchParams.set("q", query)
    back.href = target.href
  }
}
if (document.querySelector("[data-photo-index]")) import("./photos").then(({ mountPhotos }) => mountPhotos()).catch(() => {})
if (document.querySelector("[data-record]")) import("./records").then(({ mountRecords }) => {
  mountRecords()
  document.documentElement.classList.add("has-previews")
}).catch(() => {})

// Ordinary visitors use the already rendered scene. Only a saved editor preview
// loads the scene data and migration code; the editor/catalog never ship here.
let scene: Promise<void> | undefined
const savedScene = () => {
  try {
    if (!scene && localStorage.getItem("dongha-scene-v1")) scene = import("./scene").then(({ mountSavedScene }) => mountSavedScene()).catch(() => { scene = undefined })
  } catch { /* The document remains usable when storage is disabled. */ }
}
savedScene()
window.addEventListener("storage", savedScene)
window.addEventListener("dongha-scene-change", savedScene)
