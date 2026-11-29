import { Hero } from "@/components/hero";
import { KeyFacts } from "@/components/key-facts";
import { SiteHeader } from "@/components/site-header";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main id="content">
        <Hero />
        <KeyFacts />
      </main>
    </>
  );
}
