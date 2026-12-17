import { artistLabel, labelText, titleLabel } from "@/lib/record-labels"
import { RecordName } from "./record-label"
import Image from "@/components/content/image"
import type { DiscogsRelease, TrackPreferences } from "@/lib/discogs"
import { withBasePath } from "@/lib/paths"

export default function LPCollection({ releases, prefs }: { releases: (DiscogsRelease & { srcSet?: string })[]; prefs: TrackPreferences }) {
  return <div>
    <div className="record-tools" role="search" aria-label="Collection">
      <label htmlFor="record-search">Find a record</label>
      <input id="record-search" type="search" placeholder="Album, artist or year" autoComplete="off" aria-controls="records" />
      <button className="document-button" type="button" data-clear-filter disabled>Clear</button>
    </div>
    <p className="document-count"><span data-record-count role="status">{releases.length} records</span>
      <span className="preview-help"> · <span className="mouse-hint">Hover or press Play to listen.</span><span className="tap-hint">Tap a cover or press Play to listen.</span></span> Select a title for the track list.</p>
    <p hidden data-no-records>No matching records. Try another artist or clear the search.</p>
    <div className="record-index" id="records">
      {releases.map((release, index) => {
        const album = titleLabel(release.title, "album")
        const artist = artistLabel(release.artist)
        const preference = prefs[String(release.id)]
        const selectedTitle = preference?.selectedTrackTitle?.trim()
        const cover = release.cover_image || withBasePath("/placeholder.svg")
        const href = withBasePath(`/gallery/vinyl/${release.instance_id}/`)
        return <div
          key={release.instance_id} className="group cursor-pointer record-card"
          data-year={release.year || undefined} data-record={release.id} data-album={release.title} data-artist={release.artist}
          data-custom-query={preference?.customSearchQuery?.trim()} data-selected-title={selectedTitle}
          data-tracks={selectedTitle ? undefined : JSON.stringify(release.tracks.map(track => track.title))}
        >
          <a id={`record-${release.instance_id}`} className="record-cover aspect-square" href={href} aria-label={`${labelText(album)} — ${labelText(artist)}`}>
            <span className="record-sleeve">
              <span className="record-disc" aria-hidden="true" />
              <Image src={cover} srcSet={release.srcSet} alt="" width={300} height={300}
                loading={index < 2 ? "eager" : "lazy"} />
            </span>
          </a>
          <h2 id={`album-${release.instance_id}`}><a href={href}><RecordName label={album} /></a></h2>
          <p>{album.english && album.original === artist.original && album.english === artist.english
            ? "Self-titled" : <RecordName label={artist} />}{release.year ? <span className="record-year">{release.year}</span> : null}</p>
          <button type="button" className="document-button" data-preview-button aria-describedby={`album-${release.instance_id}`} aria-label="Play preview">Play</button>
          <span className="preview-status" data-preview-status role="status" />
        </div>
      })}
    </div>
    <p className="collection-return"><a href="#record-search">↑ Find a record</a></p>
  </div>
}
