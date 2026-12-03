/**
 * The services shown on the home page and listed in the footer.
 *
 * To add a photo to a service, put the file in public/services and set
 * `image`, for example image: "/services/welding.jpg".
 */
export type Service = {
  id: string;
  name: string;
  description: string;
  /** Address of the photo. Until there is one, a marked space is shown instead. */
  image?: string;
};

export const services: Service[] = [
  {
    id: "wheel-refurbishment",
    name: "Wheel refurbishment",
    description:
      "Kerbed, scuffed or corroded wheels repaired and refinished. We take out the damage, prepare the surface and put on a new finish, so the wheel looks the way it did when it was new.",
  },
  {
    id: "ceramic-coating",
    name: "Ceramic coating",
    description:
      "A hard, clear coating that bonds to the finished wheel. Brake dust and road dirt wash off more easily, and the finish keeps its shine for longer.",
  },
  {
    id: "powder-coating",
    name: "Powder coating",
    description:
      "The wheel is stripped to bare metal, coated in coloured powder and baked in an oven. The result is a tough, even finish in the colour you choose.",
  },
  {
    id: "diamond-cutting",
    name: "Diamond cutting",
    description:
      "A lathe machines a thin layer off the face of the wheel to leave bright, bare metal, which is then lacquered. It gives the two-tone look many alloys leave the factory with.",
  },
  {
    id: "customisation",
    name: "Customisation",
    description:
      "Change the colour or finish of your wheels to suit your car. Pick a colour from our range or tell us what you have in mind.",
  },
  {
    id: "welding",
    name: "Welding",
    description:
      "Cracks and broken sections of the alloy are welded and made good. The wheel is then refinished, ready to go back on the car.",
  },
  {
    id: "wheel-straightening",
    name: "Wheel straightening",
    description:
      "A buckled wheel can cause vibration and make a tyre lose pressure. We straighten the wheel so it runs true again.",
  },
  {
    id: "collection-service",
    name: "Collection service",
    description:
      "Can't get to us? We can collect your wheels and bring them back when the work is done. Ask us when you book.",
  },
];
