import { RegForm } from "@/components/reg-form";
import { WheelGraphic } from "@/components/wheel-graphic";

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="shell hero-body">
        <div className="hero-copy">
          <h1 id="hero-title" className="display hero-title">
            Alloy wheels refurbished. Price up front.
          </h1>
          <p className="hero-lead">
            Enter your registration, choose your wheel size and finish, and see what it costs before
            you book. Then pick a time that suits you.
          </p>
          <RegForm />
        </div>
      </div>

      <div className="hero-wheel">
        <WheelGraphic />
      </div>
    </section>
  );
}
