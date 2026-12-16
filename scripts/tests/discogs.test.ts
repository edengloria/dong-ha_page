import test from "node:test"
import assert from "node:assert/strict"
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
