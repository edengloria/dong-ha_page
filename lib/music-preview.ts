import { artistNames, classicalWorks, compilationArtists, customRecordings, trackNames } from "@/lib/music-aliases"

export interface ITunesResult {
  previewUrl?: string
  trackName?: string
  artistName?: string
  collectionName?: string
  trackViewUrl?: string
}

export interface PreviewData {
  url: string
  trackName: string
  artistName: string
  albumName: string
}

interface SearchInput {
  album: string
  artist: string
  customQuery?: string
  selectedTitle?: string
  tracks?: string[]
}

const unique = (items: string[]) => [...new Set(items.filter(Boolean))]

function titleKey(text: string) {
  // Keep separate movements/parts distinct across Roman and Arabic numbering.
  return key(text.replace(/\b(?:part|pt)\.?\s+(i{1,3}|\d+)\b/gi, (_, n: string) =>
    "part" + (/^i+$/i.test(n) ? n.length : n)))
}

function key(text: string) {
  return text.normalize("NFKC").toLowerCase().normalize("NFD")
    .replace(/\p{M}/gu, "").normalize("NFC").replace(/[^\p{L}\p{N}]/gu, "")
}

const namesByKey = new Map(artistNames.flatMap(names => names.map(name => [key(name), names] as const)))

function credits(text: string) {
  // Split the Discogs list before dealing with collaborations in iTunes credits.
  return unique(text.split(/,\s*|\s+(?:feat\.?|featuring|ft\.?)\s+/i)
    .map(name => name.replace(/\s*\(\d+\)\s*$/, "").trim()))
}

function clean(text: string) {
  return text.normalize("NFKC")
    .replace(/^\s*(?:[A-Z]?\d{1,2}[.)]\s+|[A-Z]\d{1,2}\s+)/i, "")
    .replace(/\s*[(\[].*?[)\]]/g, " ")
    .replace(/\s+(?:feat\.?|ft\.?|featuring)\s+.*/i, "")
    .replace(/\s+[-–—:]\s+(?:(?:\d{4} )?remaster|live|deluxe|bonus|expanded|single|ep)\b.*/i, "")
    .replace(/\s+/g, " ").trim()
}

function titles(text: string) {
  const parts = text.split(/\s*=\s*/)
  // A second script in parentheses can be a translation, not a version label.
  for (const [, title] of text.matchAll(/\(([^()]+)\)/g)) {
    if (/[가-힣ぁ-ヿ一-龯]/.test(title) && !/[가-힣ぁ-ヿ一-龯]/.test(clean(text))) parts.push(title)
  }
  return unique(parts.map(clean))
}

function titleVariants(text: string, artist: string) {
  const variants = titles(text)
  const translations = Object.hasOwn(trackNames, artist) && trackNames[artist].find(group =>
    group.some(name => variants.some(title => key(title) === key(name))))
  return unique([...(translations || []), ...variants])
}

export function createPreviewSearchPlan({ artist, album, selectedTitle, tracks = [], customQuery }: SearchInput) {
  const override = customRecordings.get(customQuery?.trim() ?? "")
  if (override) {
    artist = override.artist
    selectedTitle = override.title
  } else if (/^various( artists)?$/i.test(artist) && !customQuery?.trim()) {
    const title = selectedTitle || tracks[0]
    const performer = compilationArtists.get(album)?.get(title)
    if (performer) {
      artist = performer
      selectedTitle = title
    }
  }
  const artists = credits(artist)
  const groups = artists.map(name => namesByKey.get(key(name)) ?? [name])
  const local = groups[0]?.[0] ?? ""
  const various = /^various( artists)?$/i.test(local)
  const albumTitles = titles(album)
  const trackList = tracks.map(track => titleVariants(track, local))
  const selected = selectedTitle ? titleVariants(selectedTitle, local) : []
  const titleTrack = trackList.find(names => names.some(name => albumTitles.some(a => key(a) === key(name))))
  const target = selected.length ? selected : titleTrack ?? trackList[0] ?? albumTitles
  const artistQuery = various ? "" : local
  const query = (title?: string, name = artistQuery) => title ? `${name} ${title}`.trim() : ""
  const alternate = selected.length ? selected[1] : trackList.find(names => names !== target)?.[0]
  const classical = classicalWorks.find(work => work.source.test(artist + " " + (selectedTitle || target[0])))
  const custom = customQuery?.trim() ?? ""
  const titleOnly = target.some(title => titleKey(title) === titleKey(custom))
  const alternateArtist = groups[0]?.[1]
  const searchStrategies = unique([
    classical?.query ?? "",
    titleOnly ? "" : custom,
    query(target[0]),
    titleOnly ? custom : "",
    alternateArtist && /[가-힣]/.test(alternateArtist) ? query(target[0], alternateArtist) : "",
    query(alternate),
    !selected.length && trackList.length ? artistQuery : "",
    query(target[0], alternateArtist ?? artists[0]),
    query(albumTitles[0]),
    target[0],
  ]).slice(0, 3)

  return {
    groups, album, various, classical, selectedTitle, searchStrategies,
    albumKeys: albumTitles.map(albumKey),
    targetKeys: target.map(titleKey),
    trackKeys: new Set(trackList.flat().map(titleKey)),
    japanese: /[ぁ-ヿ]/.test(album + local) || /[一-龯]/.test(local),
  }
}

export type PreviewSearchPlan = ReturnType<typeof createPreviewSearchPlan>

function albumKey(text: string) {
  return key(text.replace(/^제\d+회\s*/, ""))
}

function volume(text: string) {
  return text.match(/(?:vol\.?\s*|제?)(\d{1,2})(?:집|$)/i)?.[1]
}

function artistMatches(artist: string, plan: PreviewSearchPlan) {
  const names = credits(artist).flatMap(name => [name, ...name.split(/\s+(?:&|and|x)\s+/i)]).map(key)
  return plan.groups.some(group => group.some(name => names.includes(key(name))))
}

const live = /\blive\b|라이브|실황/i
const alternateVersion = /\b(?:karaoke|tribute|instrumental|remix|cover version|music box|originally performed by)\b|노래방|경음악|반주곡|カラオケ/i

function scoreResult(result: ITunesResult, plan: PreviewSearchPlan) {
  const { trackName, artistName, collectionName = "", previewUrl } = result
  if (!previewUrl || !artistName || !trackName) return 0
  if (alternateVersion.test(trackName + " " + collectionName) && !alternateVersion.test(plan.selectedTitle ?? plan.album)) return 0

  if (plan.classical) {
    const { performer, work, composer } = plan.classical
    const metadata = trackName + " " + collectionName
    return performer.test(artistName) && work.test(metadata) && (!composer || composer.test(metadata)) ? 100 : 0
  }

  const albumMatch = titles(collectionName).some(title => plan.albumKeys.includes(albumKey(title)))
  const artistMatch = artistMatches(artistName, plan)
  if (plan.various ? !albumMatch : !artistMatch) return 0

  const names = titles(trackName).map(titleKey)
  const target = names.some(name => plan.targetKeys.includes(name))
  const onRecord = names.some(name => plan.trackKeys.has(name))
  // A saved track is a constraint, not just a hint to the search API.
  if (plan.selectedTitle && !target) return 0
  if (!target && !onRecord && !(albumMatch && !plan.trackKeys.size)) return 0

  const wantsLive = live.test(plan.album) || live.test(plan.selectedTitle ?? "")
  const isLive = live.test(trackName) || live.test(collectionName)
  const releaseVolume = volume(plan.album)
  const sameVolume = releaseVolume && releaseVolume === volume(collectionName)
  const soloCredit = plan.groups.some(group => group.some(name => key(name) === key(artistName)))
  return (target ? 60 : 45) + (albumMatch ? 25 : sameVolume ? 10 : 0)
    + (wantsLive === isLive ? 20 : 0) + (soloCredit ? 5 : 0) + (titleKey(trackName) === names[0] ? 2 : 0)
}

export function rankPreviewMatches(results: ITunesResult[], plan: PreviewSearchPlan) {
  return results.map(result => ({ result, score: scoreResult(result, plan) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
}

export function findBestPreviewMatch(results: ITunesResult[], plan: PreviewSearchPlan): PreviewData | null {
  return previewData(rankPreviewMatches(results, plan)[0]?.result, plan)
}

export function previewData(best: ITunesResult | undefined, plan: PreviewSearchPlan): PreviewData | null {
  if (!best?.previewUrl || !best.trackName || !best.artistName) return null
  return { url: best.previewUrl, trackName: best.trackName, artistName: best.artistName, albumName: best.collectionName || plan.album }
}
