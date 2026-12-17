import english from "@/data/record-english.json"
import { artistNames } from "./music-aliases"

// Render at build time and lazy-load only after Korean playback starts.
// Keep display labels independent from the original credits used for matching.
export type RecordLabel = { original: string; english?: string; romanized?: boolean }
const korean = /[가-힣]/
const key = (s: string) => s.normalize("NFC").replace(/\s+/g, "")
const index = (entries: Record<string, string>) =>
  new Map(Object.entries(entries).map(([name, value]) => [key(name), value]))
const artists = index(english.artists)
for (const [name, ...other] of artistNames) {
  const latin = other.find(alias => /^[a-z]/i.test(alias) && !korean.test(alias))
  if (latin && korean.test(name) && !artists.has(key(name))) artists.set(key(name), latin)
}
const albums = index(english.albums)
const trackKey = (name: string) => key(name.replace(/^\d{1,2}\.\s+/, ""))
const tracks = new Map(Object.entries(english.tracks).map(([name, value]) => [trackKey(name), value]))

// Syllable-based reading for new names without a known English spelling.
// Include common sound changes across syllables, but don't infer a translation.
const initials = "g kk n d tt r m b pp s ss - j jj ch k t p h".split(" ")
const vowels = "a ae ya yae eo e yeo ye o wa wae oe yo u wo we wi yu eu ui i".split(" ")
const finals = "- g kk gs n nj nh d l lg lm lb ls lt lp lh m b bs s ss ng j ch k t p h".split(" ")
const stops: Record<string, string> = {
  g: "k", kk: "k", gs: "k", lg: "k", k: "k", nj: "n", nh: "n", lm: "m",
  lb: "l", ls: "l", lt: "l", lp: "p", lh: "l", b: "p", bs: "p",
  d: "t", s: "t", ss: "t", j: "t", ch: "t", h: "t",
}
function reading(word: string) {
  let text = "", tail = ""
  for (const syllable of word) {
    const n = syllable.charCodeAt(0) - 0xac00
    let head = initials[Math.floor(n / 588)]
    const vowel = vowels[Math.floor(n / 28) % 21]
    if (head === "-" && tail && tail !== "ng") {
      // Carry a final consonant into the following vowel.
      const split = /^(gs|nj|nh|lg|lm|lb|ls|lt|lp|lh|bs)$/.test(tail)
      head = split ? tail.slice(1) : tail
      tail = split ? tail[0] : ""
      if (head === "h") head = "-"
      if (head === "l") head = "r"
      if (vowel === "i" && head === "d") head = "j"
      if (vowel === "i" && head === "t") head = "ch"
    }
    tail = stops[tail] || tail
    if (((tail === "n" || tail === "l") && head === "r") || (tail === "l" && head === "n")) {
      tail = "l"
      head = "l"
    } else if (head === "m" || head === "n") {
      if (tail === "k") tail = "ng"
      if (tail === "t") tail = "n"
      if (tail === "p") tail = "m"
    }
    text += tail + (head === "-" ? "" : head)
    text += head !== "-" && vowel === "ui" ? "i" : vowel
    tail = finals[n % 28]
    if (tail === "-") tail = ""
  }
  return text[0].toUpperCase() + text.slice(1) + (stops[tail] || tail)
}

function bilingual(text: string): RecordLabel | undefined {
  const pair = text.match(/^(.+?)\s*=\s*(.+)$/) || text.match(/^(.+?)\s*[(（]([^()（）]+)[)）]$/)
  if (!pair) return
  const [, left, right] = pair
  const [original, translation] = korean.test(left) ? [left, right] : [right, left]
  if (!korean.test(original) || korean.test(translation) || !/[a-z]/i.test(translation) ||
      /^(?:inst\.?|instrumental|live|remix|(?:.*\s)?(?:version|ver\.?)|feat\.?\s+.*)$/i.test(translation)) return
  return { original: original.trim(), english: translation.trim() }
}

function fallback(text: string): RecordLabel {
  return { original: text, english: text.replace(/[가-힣]+/g, reading), romanized: true }
}

export function artistLabel(credit: string): RecordLabel {
  const text = credit.normalize("NFC").trim()
  if (!korean.test(text)) return { original: [...new Set(text.split(/,\s*/))].join(", ") }
  const names = [...new Set(text.split(/,\s*/).map(name => name.replace(/\s*\(\d+\)$/, "").trim()))]
  const labels = names.map(name => {
    const known = artists.get(key(name))
    if (known) return { original: name, english: known }
    return korean.test(name) ? bilingual(name) || fallback(name) : { original: name }
  })
  return {
    original: labels.map(label => label.original).join(", "),
    english: labels.map(label => label.english || label.original).join(", "),
    romanized: labels.some(label => label.romanized),
  }
}

export function titleLabel(title: string, kind: "album" | "track"): RecordLabel {
  const original = title.normalize("NFC").trim()
  const known = kind === "album" ? albums.get(key(original)) : tracks.get(trackKey(original))
  if (known) return { original, english: known }
  if (!korean.test(original)) return { original }
  const supplied = bilingual(original)
  if (supplied) return supplied
  if (kind === "album") {
    const [, name, volume, number] = original.match(/^([\s\S]*?)(?:\s*(?:제\s*)?(\d+)\s*집|\s*(\d+|[IVX]+))?$/)!
    const artist = artists.get(key(name))
    if (volume && name && !artist) {
      const label = artistLabel(name)
      return { original, english: (label.english || label.original) + " Vol. " + volume, romanized: label.romanized }
    }
    if (artist || (!name && volume)) {
      return { original, english: [artist, volume ? "Vol. " + volume : number].filter(Boolean).join(" ") }
    }
  }
  // Many new releases are named for an existing song.
  const song = tracks.get(trackKey(original))
  return song ? { original, english: song } : fallback(original)
}

export function labelText(label: RecordLabel) {
  return [label.original, label.english].filter(Boolean).join(" / ")
}
