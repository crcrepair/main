import Link from "next/link";
import { site } from "@/lib/site";

/**
 * Transparent header that sits over the dark top of each page.
 */
export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="shell site-header-row">
        <Link href="/" className="wordmark">
          <svg viewBox="0 0 30 30" aria-hidden="true" focusable="false">
            <circle cx="15" cy="15" r="12" fill="none" stroke="#FFD21F" strokeWidth="3.5" />
            <circle cx="15" cy="15" r="3.75" fill="#FFD21F" />
          </svg>
          <span>{site.name}</span>
        </Link>

        <nav aria-label="Main" className="site-nav">
          {site.nav.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>

        <Link href="/book" className="btn-outline">
          Book online
        </Link>
      </div>
    </header>
  );
}
