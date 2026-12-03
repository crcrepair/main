import { ServicesSlider } from "@/components/services-slider";
import { WheelGraphic } from "@/components/wheel-graphic";
import { services } from "@/lib/services";

/**
 * The services section of the home page.
 */
export function Services() {
  return (
    <section id="services" className="services" aria-labelledby="services-title">
      <div className="services-backdrop">
        <WheelGraphic />
      </div>

      <div className="shell">
        <h2 id="services-title" className="display section-title">
          Services
        </h2>
        <p className="section-lead">Choose a service to see what it involves.</p>
      </div>

      <ServicesSlider services={services} />
    </section>
  );
}
