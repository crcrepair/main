import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/logo.png";
import { SiteMenu } from "@/components/site-menu";
import { site } from "@/lib/site";

/**
 * The header stays at the top of the window as the page scrolls:
 * the logo on the left, the menu on the right.
 */
export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="shell site-header-row">
        <Link href="/" className="site-logo">
          <Image src={logo} alt={`${site.name}, home page`} loading="eager" sizes="10rem" />
        </Link>
        <SiteMenu items={site.nav} bookHref={site.bookHref} />
      </div>
    </header>
  );
}
