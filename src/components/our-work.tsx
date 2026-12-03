import { Gallery } from "@/components/gallery";
import { galleryPhotos } from "@/lib/gallery";

/**
 * "Our work": a gallery of finished jobs.
 */
export function OurWork() {
  return (
    <section id="work" className="work" aria-labelledby="work-title">
      <div className="shell work-body">
        <h2 id="work-title" className="display section-title">
          Our work
        </h2>
        <p className="section-lead">Choose a photo to see it larger.</p>

        <Gallery photos={galleryPhotos} />
      </div>
    </section>
  );
}
