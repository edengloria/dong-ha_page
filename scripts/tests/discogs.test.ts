import test from "node:test"
import assert from "node:assert/strict"
import { collectionChanged, validateCollection } from "../discogs-sync"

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

test("partial or duplicate API responses cannot overwrite the collection", () => {
  assert.throws(() => validateCollection([first], 2))
  assert.throws(() => validateCollection([first, first], 2))
  assert.throws(() => validateCollection([{ instance_id: NaN }], 1))
  validateCollection([], 0)
})
