import test from "node:test"
import assert from "node:assert/strict"
import { createPreviewSearchPlan, findBestPreviewMatch } from "../../lib/music-preview"
import { searchItunesPreview } from "../../lib/itunes-preview"

function song(artistName: string, trackName: string, collectionName = "") {
  return { artistName, trackName, collectionName, previewUrl: `${artistName}/${trackName}/${collectionName}` }
}

test("saved tracks need both an artist and title, including for custom searches", () => {
  const plan = createPreviewSearchPlan({
    artist: "이문세", album: "VII", selectedTitle: "1. 옛사랑", customQuery: "옛 사랑",
  })
  const unrelated = [
    song("이문세", "가을이 오면", "VII"),
    song("다른 가수", "옛사랑", "VII"),
    song("이문세", "옛사랑 이야기"),
    song("Lee Moon Sae", "옛사랑 (Karaoke Version)"),
    { ...song("이문세", "옛사랑"), previewUrl: "" },
  ]
  assert.equal(findBestPreviewMatch(unrelated, plan), null)
  const original = song("Lee Moon Sae", "옛 사랑", "이문세 7집 [VII]")
  assert.equal(findBestPreviewMatch([...unrelated, song("이문세", "옛사랑 (Live)"), original], plan)?.url, original.previewUrl)
})

test("normalize duplicate credits, Discogs numbers, localized names and bilingual titles", () => {
  for (const [artist, selectedTitle, storeArtist, storeTitle] of [
    ["Hyunjhin Baik", "빛23", "Bek Hyunjin", "Light23"],
    ["검정치마", "좋아해줘", "The Black Skirts", "Want Your Love"],
    ["김완선", "가장무도회", "Kim Wan Sun", "Masquerade"],
    ["임지훈 (2)", "1. 사랑의 썰물", "Im Ji Hun", "사랑의 썰물"],
    ["이선희, 이선희", "아름다운 강산", "Lee Sun Hee", "아름다운강산 (2012 Remastered)"],
    ["LEENALCHI, LEENALCHI", "범 내려온다 = Tiger Is Coming", "LEENALCHI", "Tiger Is Coming"],
    ["Cho Yong-Pil", "킬리만자로의 표범", "Cho Yong-pil", "Leopard of Mt.Kilimanjaro"],
    ["신해철", "연극속에서", "Shin Hae Chul", "In a Play"],
    ["Kim Kwang Seok", "너무 아픈 사랑은 사랑이 아니였음을", "김광석", "너무 아픈 사랑은 사랑이 아니었음을"],
  ]) {
    const plan = createPreviewSearchPlan({ artist, album: "Greatest Hits", selectedTitle })
    const hit = song(storeArtist, storeTitle)
    assert.equal(findBestPreviewMatch([song(artist, "To You", "Greatest Hits"), hit], plan)?.url, hit.previewUrl)
    assert.doesNotMatch(plan.searchStrategies[0], /, |\(2\)|1\. /)
  }
})

test("compilation credits apply only to the referenced track", () => {
  const input = { artist: "Various", album: "25 Jaar Popmuziek - 1983", tracks: ["Beat It", "99 Luftballons"] }
  const original = song("Michael Jackson", "Beat It", "Thriller")
  const plan = createPreviewSearchPlan(input)
  assert.equal(findBestPreviewMatch([song("Other", "Beat It"), original], plan)?.url, original.previewUrl)
  const another = createPreviewSearchPlan({ ...input, selectedTitle: "99 Luftballons" })
  assert.equal(findBestPreviewMatch([original], another), null)
})

test("prefer the requested live record, and reject covers and other numbers", () => {
  const plan = createPreviewSearchPlan({ artist: "Eagles", album: "Eagles Live", selectedTitle: "Hotel California" })
  const live = song("Eagles", "Hotel California (Live)", "Eagles Live")
  const studio = song("Eagles", "Hotel California", "Hotel California")
  assert.equal(findBestPreviewMatch([studio, live], plan)?.url, live.previewUrl)
  const other = createPreviewSearchPlan({ artist: "Heaven (13)", album: "Knockin' On Heaven's Door", tracks: ["Show on the Road", "Knockin' On Heaven's Door"] })
  assert.equal(findBestPreviewMatch([song("Bob Dylan", "Knockin' On Heaven's Door"), song("Heaven", "Unrelated")], other), null)
  assert.equal(findBestPreviewMatch([song("Heaven", "Show On The Road")], other)?.trackName, "Show On The Road")
})

test("classical movements require the credited performer and the right work", () => {
  const plan = createPreviewSearchPlan({ artist: "Jean Sibelius, Herbert von Karajan", album: "Symphonien", tracks: ["Symphonie Nr. 7 C-Dur Op. 105"] })
  const correct = song("Berlin Philharmonic Orchestra & Herbert von Karajan", "Symphony No. 7 in C, Op. 105: Adagio")
  assert.equal(findBestPreviewMatch([song("Eugene Ormandy", correct.trackName), song(correct.artistName, "Symphony No. 5")], plan), null)
  assert.equal(findBestPreviewMatch([correct], plan)?.url, correct.previewUrl)
})

test("explicit alternative recordings still reject an instrumental or a different artist", () => {
  const plan = createPreviewSearchPlan({ artist: "이상은", album: "2집", selectedTitle: "사랑할꺼야", customQuery: "그대 떠난후(디깅클럽서울 Ver.)" })
  const correct = song("1415", "Don't Go Babe(Digging Club Seoul Ver.)")
  const results = [song("Other", correct.trackName), song("1415", correct.trackName + " [Instrumental]"), correct]
  assert.equal(findBestPreviewMatch(results, plan)?.url, correct.previewUrl)
})

test("ignore a weak first response and inspect candidates beyond the first five", async t => {
  const plan = createPreviewSearchPlan({ artist: "Hyukoh", album: "23", selectedTitle: "가죽자켓" })
  const requests: URL[] = []
  t.mock.method(globalThis, "fetch", async (url: string) => {
    requests.push(new URL(url))
    const results = Array.from({ length: 6 }, () => song("HYUKOH", "TOMBOY", "23"))
    if (requests.length === 1) results.push(song("HYUKOH", "Leather Jacket (Live)"))
    else results.push(song("HYUKOH", "Leather Jacket", "23"))
    return Response.json({ results })
  })
  const preview = await searchItunesPreview(plan, new AbortController().signal)
  assert.equal(preview?.trackName, "Leather Jacket")
  assert.equal(requests.length, 2)
  assert.equal(requests[0].searchParams.get("limit"), "25")
})

test("rate limiting stops fan-out and abort stops all further searches", async t => {
  const plan = createPreviewSearchPlan({ artist: "Queen", album: "Bohemian Rhapsody" })
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 429 }))
  await assert.rejects(searchItunesPreview(plan, new AbortController().signal), /temporarily unavailable/)
  await assert.rejects(searchItunesPreview(plan, AbortSignal.abort()), { name: "AbortError" })
  assert.equal(fetch.mock.callCount(), 1)
})
