import { QuestionForm } from "@/components/question-form";
import { site } from "@/lib/site";

/**
 * "Do you have any questions?": where to find the workshop, and a form to write in.
 */
export function Questions() {
  return (
    <section id="contact" className="questions" aria-labelledby="questions-title">
      <div className="shell questions-body">
        <div className="questions-intro">
          <h2 id="questions-title" className="display section-title">
            Do you have any questions?
          </h2>
          <p className="section-lead">Send us a message and we will get back to you.</p>

          <address className="questions-address">
            <strong>{site.company}</strong>
            {site.address.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </address>
        </div>

        <QuestionForm />
      </div>
    </section>
  );
}
