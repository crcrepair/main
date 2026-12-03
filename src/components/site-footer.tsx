import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/logo.png";
import { FacebookIcon, InstagramIcon, TikTokIcon } from "@/components/social-icons";
import { services } from "@/lib/services";
import { site } from "@/lib/site";

const socials = [
  { name: "Facebook", href: site.social.facebook, Icon: FacebookIcon },
  { name: "Instagram", href: site.social.instagram, Icon: InstagramIcon },
  { name: "TikTok", href: site.social.tiktok, Icon: TikTokIcon },
];

/**
 * The foot of every page: the company on the left, social media in the
 * middle, the services on the right.
 */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell footer-body">
        <div className="footer-company">
          <Image src={logo} alt={site.name} sizes="14rem" className="footer-logo" />
          <address>
            <strong>{site.company}</strong>
            {site.address.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </address>
        </div>

        <div>
          <h2 className="footer-title">Follow us</h2>
          <ul className="footer-social">
            {socials.map(({ name, href, Icon }) => (
              <li key={name}>
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" aria-label={name}>
                    <Icon />
                  </a>
                ) : (
                  // No address yet, so the icon is shown without a link.
                  <span role="img" aria-label={name}>
                    <Icon />
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="footer-title">Services</h2>
          <ul className="footer-services">
            {services.map((service) => (
              <li key={service.id}>
                <Link href="/#services">{service.name}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
