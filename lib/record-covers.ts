import { createHash } from "node:crypto"

// Server only. Changed artwork gets a new URL, duplicates reuse the same files.
export function coverName(url: string, width: number) {
  return `${createHash("sha256").update(url).digest("hex").slice(0, 20)}-${width}.webp`
}

export const coverDirectory = "public/asset/record-covers"
export const coverWidths = [192, 352] as const
