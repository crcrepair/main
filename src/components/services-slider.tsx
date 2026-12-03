"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";
import { PhotoPlaceholder } from "@/components/photo-placeholder";
import type { Service } from "@/lib/services";
import { site } from "@/lib/site";

/**
 * The services as a row of slanted tabs. Each tab is the heading of one
 * service: press it and that service slides open, press it again and it
 * closes. One service is open at a time.
 *
 * On a narrow screen the same tabs stack and open downwards.
 */
export function ServicesSlider({ services }: { services: Service[] }) {
  const [openId, setOpenId] = useState<string | null>(services[0]?.id ?? null);
  const id = useId();

  return (
    <div className="svc" data-any-open={openId !== null}>
      <div className="svc-track">
        {services.map((service, index) => {
          const open = service.id === openId;
          const tabId = `${id}-${service.id}-tab`;
          const panelId = `${id}-${service.id}-panel`;

          return (
            <div key={service.id} className="svc-item" data-open={open}>
              <h3 className="svc-heading">
                <button
                  type="button"
                  id={tabId}
                  className="svc-tab"
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => setOpenId(open ? null : service.id)}
                >
                  <span className="svc-tab-label">
                    <span className="svc-tab-number" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {service.name}
                  </span>
                  <span className="svc-tab-sign" aria-hidden="true" />
                </button>
              </h3>

              <div
                id={panelId}
                className="svc-panel"
                role="region"
                aria-labelledby={tabId}
                inert={!open}
              >
                <div className="svc-panel-inner">
                  <div className="svc-photo">
                    {service.image ? (
                      <Image
                        src={service.image}
                        alt=""
                        fill
                        sizes="(min-width: 72rem) 60vw, 100vw"
                      />
                    ) : (
                      <PhotoPlaceholder />
                    )}
                  </div>
                  <div className="svc-copy">
                    <p className="display svc-name">{service.name}</p>
                    <p className="svc-text">{service.description}</p>
                    <Link href={site.bookHref} className="svc-link">
                      Book online
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
