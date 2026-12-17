import { artistLabel, labelText, titleLabel } from "@/lib/record-labels"
import { RecordName } from "./record-label"
import Image from "@/components/content/image"
import type { DiscogsRelease } from "@/lib/discogs"
import { withBasePath } from "@/lib/paths"
export function RecordDocument({ release }: { release: DiscogsRelease }) {
  const album = titleLabel(release.title, "album")
  const artist = artistLabel(release.artist)
  const tracks = release.tracks.map(track => titleLabel(track.title, "track"))
  const bilingual = [album, artist, ...tracks].some(label => label.english)
  return <article className="record-document">
    <p><a data-collection-return href={withBasePath(`/gallery/vinyl/#record-${release.instance_id}`)}>&lt; Back to the record collection</a></p>
    <h2><RecordName label={album} /></h2>
    <p><RecordName label={artist} />{release.year ? ` · ${release.year}` : ""}</p>
    <Image src={release.cover_image || withBasePath("/placeholder.svg")} alt={`${labelText(album)} cover`} width={400} height={400} className="record-document-cover" />
    {bilingual && <p className="translation-note">English titles include informal translations and romanized readings.</p>}
    {release.tracks.length ? <table className="track-table"><caption>Track list</caption><thead><tr><th scope="col">Side / No.</th><th scope="col">Title</th><th scope="col">Time</th></tr></thead>
      <tbody>{release.tracks.map((track, i) => <tr key={i}><td>{track.position}</td><td><RecordName label={tracks[i]} /></td><td>{track.duration}</td></tr>)}</tbody>
    </table> : <p>No track list available.</p>}
    <p><a href={`https://www.discogs.com/release/${release.id}`} target="_blank" rel="noopener noreferrer">View this release on Discogs</a></p>
  </article>
}
