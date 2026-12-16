import Image from "@/components/content/image"
import { photoWidths, printSet } from "@/lib/prints"
import type { GalleryItem } from "@/lib/gallery"
import { withBasePath } from "@/lib/paths"

const pagePath = (page: number) => withBasePath(page === 1 ? "/gallery/photos/#main-content" : `/gallery/photos/page/${page}/#main-content`)
export function PhotoGallery({ galleryItems, page, pages, total }: {
  galleryItems: GalleryItem[]; page: number; pages: number; total: number
}) {
  const paging = <nav className="page-index" aria-label="Photo pages">
    {page > 1 && <a href={pagePath(page - 1)} rel="prev">&lt; Previous</a>}
    {Array.from({ length: pages }, (_, i) => <a key={i} href={pagePath(i + 1)} aria-current={i + 1 === page ? "page" : undefined}>[{i + 1}]</a>)}
    {page < pages && <a href={pagePath(page + 1)} rel="next">Next &gt;</a>}
  </nav>
  return <div data-photo-index>
    <p className="document-count">{total} photographs · Page {page} of {pages}</p>
    {paging}
    <div className="photo-index">
      {galleryItems.map(item => {
        const thumb = item.imageUrl.replace("/life-images/", "/life-thumbs/") + ".webp"
        return <a key={item.id} href={withBasePath(item.imageUrl)} aria-label={`Open photo ${item.id}`} className="photo-print" data-image-id={item.id}>
          <Image src={withBasePath(thumb)} srcSet={printSet(thumb, photoWidths, item.width)}
            sizes="auto, (max-width: 767px) 45vw, 300px" alt={`Photo ${item.id}`} width={item.width} height={item.height} loading="lazy" />
          <span>Photo {String(item.id).padStart(2, "0")}</span>
        </a>
      })}
    </div>
    {paging}
  </div>
}
