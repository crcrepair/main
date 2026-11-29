const facts = [
  {
    title: "See your price before you book",
    body: "Standard work is priced on the spot. Anything unusual we price by hand and confirm with you.",
  },
  {
    title: "Updates by text and email",
    body: "We tell you when work starts and when your wheels are ready.",
  },
  {
    title: "Trade and dealer accounts",
    body: "Log in to book at your own prices.",
  },
];

/**
 * Three things a customer should know straight after the hero.
 */
export function KeyFacts() {
  return (
    <section aria-label="Why book with us" className="bg-paper">
      <div className="shell facts">
        {facts.map((fact) => (
          <div key={fact.title} className="fact">
            <h2>{fact.title}</h2>
            <p>{fact.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
