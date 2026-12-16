import Image from "@/components/content/image"
import type { DiscogsRelease, TrackPreferences } from "@/lib/discogs"
import { withBasePath } from "@/lib/paths"

export default function LPCollection({ releases, prefs }: { releases: (DiscogsRelease & { srcSet?: string })[]; prefs: TrackPreferences }) {
  return <div>
    <p className="document-count">{releases.length} records · <span className="preview-help">Hover or press Play to listen. </span>Select an album title for the track list.</p>
    <div className="record-index">
      {releases.map((release, index) => {
        const preference = prefs[String(release.id)]
        const selectedTitle = preference?.selectedTrackTitle?.trim()
        const cover = release.cover_image || withBasePath("/placeholder.svg")
        const href = withBasePath(`/gallery/vinyl/${release.instance_id}/`)
        return <div
          key={release.instance_id} className="group cursor-pointer record-card"
          data-record={release.id} data-album={release.title} data-artist={release.artist}
          data-custom-query={preference?.customSearchQuery?.trim()} data-selected-title={selectedTitle}
          data-tracks={selectedTitle ? undefined : JSON.stringify(release.tracks.map(track => track.title))}
        >
          <a className="record-cover aspect-square" href={href} aria-label={`${release.title} — ${release.artist}`}>
            <span className="record-sleeve">
              <span className="record-disc" aria-hidden="true" />
              <Image src={cover} srcSet={release.srcSet} alt={`${release.title} cover`} width={300} height={300}
                loading={index < 2 ? "eager" : "lazy"} />
            </span>
          </a>
          <h2><a href={href}>{release.title}</a></h2>
          <p>{release.artist}<br />{release.year || ""}</p>
          <button type="button" className="document-button" data-preview-button aria-label="Play preview">Play</button>
          <span className="preview-status" data-preview-status role="status" />
        </div>
      })}
    </div>
  </div>
}
