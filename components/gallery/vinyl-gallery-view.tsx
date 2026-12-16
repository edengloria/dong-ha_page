import { existsSync } from "node:fs"
import LPCollection from "@/components/gallery/lp-collection"
import { getDiscogsCollection, getTrackPreferences } from "@/lib/discogs"
import { withBasePath } from "@/lib/paths"
import { coverDirectory, coverName, coverWidths } from "@/lib/record-covers"

export function VinylGalleryView() {
  const releases = getDiscogsCollection().releases.map(release => {
    if (__VISUAL_FIXTURE__ || !release.cover_image) return release
    const names = coverWidths.map(width => coverName(release.cover_image, width))
    if (!names.every(name => existsSync(`${coverDirectory}/${name}`))) return release
    const [small, large] = names.map(name => withBasePath(`/asset/record-covers/${name}`))
    return { ...release, cover_image: small, srcSet: `${small} 1x, ${large} 2x` }
  })
  return (
    <div>
      <LPCollection releases={releases} prefs={getTrackPreferences()} />
    </div>
  )
}
