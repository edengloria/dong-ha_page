import { isDeepStrictEqual } from "node:util"
import type { DiscogsRelease } from "../lib/discogs"

// A release can be owned more than once. Only instance_id identifies a copy.
export function validateCollection(items: { instance_id: number }[], expectedCount: number) {
  const ids = new Set(items.map(item => item.instance_id))
  if (items.length !== expectedCount || ids.size !== items.length || ![...ids].every(Number.isSafeInteger)) {
    throw new Error("Incomplete or duplicate Discogs collection. Keeping the existing snapshot.")
  }
}

export function collectionChanged(previous: DiscogsRelease[], incoming: DiscogsRelease[]) {
  const byInstance = new Map(previous.map(item => [item.instance_id, item]))
  return previous.length !== incoming.length ||
    incoming.some(item => !isDeepStrictEqual(item, byInstance.get(item.instance_id)))
}
