import { SiteHeader } from "@/components/site-header";

/**
 * Shared frame for the public website: the header and the main content area.
 * The back office and the workshop app will get their own frames.
 */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      <main id="content" className="flex flex-1 flex-col">
        {children}
      </main>
    </>
  );
}
