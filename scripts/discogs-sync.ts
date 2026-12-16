import { isDeepStrictEqual } from "node:util"
import type { DiscogsRelease } from "../lib/discogs"

// A release can be owned more than once. Only instance_id identifies a copy.
export function validateCollection(items: { instance_id: number }[], expectedCount: number) {
  const ids = new Set(items.map(item => item.instance_id))
  if (items.length !== expectedCount || ids.size !== items.length || ![...ids].every(Number.isSafeInteger)) {
    throw new Error("Incomplete or duplicate Discogs collection. Keeping the existing snapshot.")
  }
}

export async function readCollectionPages<T extends { instance_id: number }>(
  fetchPage: (page: number) => Promise<{
    pagination: { page: number; pages: number; items: number }
    releases: T[]
  }>,
) {
  const records: T[] = []
  let pages = 1, count = 0
  for (let page = 1; page <= pages; page++) {
    const { pagination, releases } = await fetchPage(page)
    if (page === 1) {
      pages = pagination.pages
      count = pagination.items
    }
    if (pagination.page !== page || pagination.pages !== pages || pagination.items !== count ||
        !Number.isSafeInteger(pages) || pages < (count ? 1 : 0)) {
      throw new Error("Inconsistent Discogs pagination. Keeping the existing snapshot.")
    }
    records.push(...releases)
  }
  validateCollection(records, count)
  return records
}

export function collectionChanged(previous: DiscogsRelease[], incoming: DiscogsRelease[]) {
  const byInstance = new Map(previous.map(item => [item.instance_id, item]))
  return previous.length !== incoming.length ||
    incoming.some(item => !isDeepStrictEqual(item, byInstance.get(item.instance_id)))
}
