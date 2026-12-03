/**
 * The "Our work" photos on the home page: eight spaces, four across and two down.
 *
 * SAMPLE titles and descriptions, written so the gallery can be tried out.
 * To add a photo, put the file in public/gallery and set `image`,
 * for example image: "/gallery/diamond-cut-black.jpg".
 */
export type GalleryPhoto = {
  id: string;
  title: string;
  description: string;
  /** Address of the photo. Until there is one, a marked space is shown instead. */
  image?: string;
};

export const galleryPhotos: GalleryPhoto[] = [
  {
    id: "diamond-cut-black",
    title: "Diamond cut in gloss black",
    description:
      "Face machined on the lathe and lacquered, with the pockets left in gloss black.",
  },
  {
    id: "powder-coat-anthracite",
    title: "Powder coated in anthracite",
    description: "Stripped to bare metal and powder coated in anthracite grey.",
  },
  {
    id: "kerb-damage",
    title: "Kerb damage repaired",
    description: "Kerbed edge repaired and the whole wheel refinished in the original silver.",
  },
  {
    id: "custom-bronze",
    title: "Custom colour in bronze",
    description: "Changed from silver to satin bronze to suit the car.",
  },
  {
    id: "crack-welded",
    title: "Cracked wheel welded",
    description: "Crack on the inner rim welded, then the wheel refinished.",
  },
  {
    id: "buckle-straightened",
    title: "Buckled wheel straightened",
    description: "Straightened so it runs true again, then refinished.",
  },
  {
    id: "powder-coat-black",
    title: "Powder coated in gloss black",
    description: "A full set stripped and powder coated in gloss black.",
  },
  {
    id: "ceramic-coated",
    title: "Ceramic coating",
    description: "Freshly refinished wheels with a ceramic coating applied on top.",
  },
];
