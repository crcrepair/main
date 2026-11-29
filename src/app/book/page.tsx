import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Book online",
};

/**
 * Placeholder so the home page form has somewhere to go.
 * The real booking steps (wheel size, service, additions, date, price) replace this.
 */
export default function BookPage() {
  return (
    <>
      <SiteHeader />
      <main id="content" className="hero flex-1">
        <div className="shell py-20">
          <h1 className="display text-4xl sm:text-5xl">Online booking is being built</h1>
          <p className="hero-lead">
            This is where you will choose your wheel size and service, pick a time and see your
            price.
          </p>
          <p className="mt-8">
            <Link href="/" className="btn-outline ml-0!">
              Back to the home page
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
