import { withBasePath } from "./paths"

// Print widths are shared by the static exporter and the HTML templates.
export const photoWidths = [160, 320]
export const portraitWidths = [192, 320, 480]
export const paperWidths = [256, 384]

export function printPath(path: string, width: number) {
  return `/asset/prints/${width}${path.replace(/[.]webp$/, "")}.webp`
}

export function printSet(path: string, widths: number[], originalWidth = 640) {
  const candidates = widths.filter(width => width < originalWidth)
    .map(width => `${withBasePath(printPath(path, width))} ${width}w`)
  return [...candidates, `${withBasePath(path)} ${originalWidth}w`].join(", ")
}
