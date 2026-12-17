import test from "node:test"
import assert from "node:assert/strict"
import { artistLabel, labelText, titleLabel } from "../../lib/record-labels"
import collection from "../../data/discogs-collection.json"
import { collectionChanged, readCollectionPages, validateCollection } from "../discogs-sync"

const first = {
  id: 123, instance_id: 10, title: "One", artist: "Artist", year: 2026, cover_image: "cover",
  tracks: [{ position: "A", title: "Track", duration: "2:30" }],
}
const second = { ...first, instance_id: 11 }
const previous = [first, second]

test("API order and object key order do not change the published collection", () => {
  validateCollection(previous, 2)
  const { title, ...rest } = first
  assert.equal(collectionChanged(previous, [second, { ...rest, title }]), false)
  assert.deepEqual(previous.map(item => item.instance_id), [10, 11])
})

test("copies, metadata, track changes and removals trigger updates", () => {
  assert.equal(collectionChanged(previous, [first]), true)
  assert.equal(collectionChanged([first], previous), true)
  assert.equal(collectionChanged(previous, [first, { ...second, instance_id: 12 }]), true)
  assert.equal(collectionChanged(previous, [first, { ...second, title: "New" }]), true)
  assert.equal(collectionChanged(previous, [{ ...first, tracks: [] }, second]), true)
})

test("collects all 104 copies, rejecting a missing or inconsistent second page", async () => {
  const records = Array.from({ length: 104 }, (_, i) => ({ ...first, instance_id: i + 1 }))
  const response = (page: number) => ({
    pagination: { page, pages: 2, items: 104 },
    releases: records.slice((page - 1) * 100, page * 100),
  })
  assert.deepEqual(await readCollectionPages(async page => response(page)), records)
  await assert.rejects(readCollectionPages(async page => page === 1 ? response(1) : { ...response(2), releases: [] }))
  await assert.rejects(readCollectionPages(async () => response(1)))
  await assert.rejects(readCollectionPages(async page => {
    const data = response(page)
    if (page === 2) data.pagination.items++
    return data
  }))
})

test("partial or duplicate API responses cannot overwrite the collection", () => {
  assert.throws(() => validateCollection([first], 2))
  assert.throws(() => validateCollection([first, first], 2))
  assert.throws(() => validateCollection([{ instance_id: NaN }], 1))
  validateCollection([], 0)
})

test("newly synced releases get deterministic English labels without modifying Discogs data", () => {
  assert.equal(labelText(artistLabel("검정치마")), "검정치마 / The Black Skirts")
  assert.equal(artistLabel("김현식 (2), 김현식, 신형원").english, "Kim Hyun Sik, Shin Hyung Won")
  assert.equal(artistLabel("은하수").english, "Eunhasu")
  assert.equal(titleLabel("은하수 3집", "album").english, "Eunhasu Vol. 3")
  assert.equal(titleLabel("제12집", "album").english, "Vol. 12")
  assert.equal(titleLabel("하늘 바다", "track").english, "Haneul Bada")
  assert.equal(titleLabel("하늘 바다", "track").romanized, true)
  assert.equal(titleLabel("하늘 바다".normalize("NFD"), "track").english, "Haneul Bada")
  assert.equal(titleLabel("가을 (Instrumental)", "track").english, "Gaeul (Instrumental)")
  assert.equal(labelText(titleLabel("Abbey Road", "album")), "Abbey Road")
})

test("Discogs bilingual titles are split once in either direction, without dropping version tags", () => {
  for (const title of ["영원히 = Forever", "Forever = 영원히", "영원히 (Forever)", "Forever (영원히)"]) {
    assert.deepEqual(titleLabel(title, "track"), { original: "영원히", english: "Forever" })
  }
  assert.equal(titleLabel("사랑하기 때문에 = An Alternate Title", "album").english, "An Alternate Title")
  assert.equal(titleLabel("유재하 2집", "album").english, "Yoo Jae Ha Vol. 2")
  assert.equal(titleLabel("그대 내 품에", "track").english, "You in My Arms")
  assert.equal(titleLabel("옛사랑", "album").english, "Old Love")
  assert.equal(titleLabel("01. 우리들의 사랑", "track").english, "Our Love")
})

test("every Korean collection field has a readable second label, including future additions", () => {
  for (const release of collection.releases) {
    const labels = [artistLabel(release.artist), titleLabel(release.title, "album"),
      ...release.tracks.map(track => titleLabel(track.title, "track"))]
    for (const label of labels) {
      if (!/[가-힣]/.test(label.original)) continue
      assert.match(label.english || "", /[a-z]/i, label.original)
      assert.doesNotMatch(label.english!, /[가-힣]/, label.original)
    }
  }
})
