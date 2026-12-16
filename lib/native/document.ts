import { mountBeams } from "./beams"

const host = document.querySelector<HTMLElement>(".beam-stage")
// Keep the existing CSS light on small devices and metered connections.
// The deterministic scene fixture still needs its requested renderer.
const lightweight = navigator.hardwareConcurrency <= 2 || Reflect.get(navigator, "deviceMemory") <= 2
  || Reflect.get(navigator, "connection")?.saveData
if (host) {
  if (lightweight && !(__VISUAL_FIXTURE__ && new URLSearchParams(location.search).has("beamTime"))) {
    host.dataset.renderer = "static"
  } else mountBeams(host)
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
