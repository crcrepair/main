import { BookOnline } from "@/components/book-online";
import { Guarantee } from "@/components/guarantee";
import { Hero } from "@/components/hero";
import { KeyFacts } from "@/components/key-facts";
import { OurWork } from "@/components/our-work";
import { Questions } from "@/components/questions";
import { Services } from "@/components/services";

export default function HomePage() {
  return (
    <>
      <Hero />
      <KeyFacts />
      <BookOnline />
      <Services />
      <Guarantee />
      <Questions />
      <OurWork />
    </>
  );
}
