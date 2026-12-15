import { previewData, rankPreviewMatches, type ITunesResult, type PreviewData, type PreviewSearchPlan } from "@/lib/music-preview"

// KR can return HTTP 200 with zero songs, even for Korean recordings.
function requestsFor(plan: PreviewSearchPlan) {
  const [primary] = plan.searchStrategies
  const [first, second] = plan.japanese ? ["jp", "us"] : ["us", "jp"]
  if (!primary) return []
  return [
    ...plan.searchStrategies.map(term => ({ term, country: first })),
    { term: primary, country: second },
    { term: primary, country: "kr" },
  ]
}

export async function searchItunesMatches(plan: PreviewSearchPlan, signal: AbortSignal) {
  const candidates = new Map<string, ITunesResult>()
  const deadline = Date.now() + 8000
  let receivedResults = false

  for (const { term, country } of requestsFor(plan)) {
    signal.throwIfAborted()
    const remaining = deadline - Date.now()
    if (remaining <= 0) break
    const request = new AbortController()
    const abort = () => request.abort()
    signal.addEventListener("abort", abort, { once: true })
    const timeout = setTimeout(abort, Math.min(3000, remaining))
    try {
      const params = new URLSearchParams({ term, country, entity: "song", limit: "25" })
      const response = await fetch(`https://itunes.apple.com/search?${params}`, { signal: request.signal })
      if (response.status === 429) {
        receivedResults = rankPreviewMatches([...candidates.values()], plan).length > 0
        break
      }
      if (!response.ok) continue
      const data = await response.json()
      if (!Array.isArray(data.results)) continue
      receivedResults = true
      for (const result of data.results) {
        if (result?.previewUrl) candidates.set(result.previewUrl, result)
      }
    } catch {
      signal.throwIfAborted()
      continue
    } finally {
      clearTimeout(timeout)
      signal.removeEventListener("abort", abort)
    }
    signal.throwIfAborted()
    // Keep weak versions in reserve while looking for the requested recording.
    const ranked = rankPreviewMatches([...candidates.values()], plan)
    // An unpinned record can use any verified track from its Discogs listing.
    if (ranked[0]?.score >= (plan.selectedTitle ? 80 : 65)) return ranked.map(item => item.result)
  }

  signal.throwIfAborted()
  if (!receivedResults) throw new Error("Preview search is temporarily unavailable")
  return rankPreviewMatches([...candidates.values()], plan).map(item => item.result)
}

export async function searchItunesPreview(plan: PreviewSearchPlan, signal: AbortSignal): Promise<PreviewData | null> {
  const [best] = await searchItunesMatches(plan, signal)
  return previewData(best, plan)
}
