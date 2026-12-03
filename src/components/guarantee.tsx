const guarantees = [
  { months: 6, covers: "on diamond cut finishes" },
  { months: 12, covers: "on standard powder colour coatings" },
];

/**
 * The guarantee, picked out in number-plate yellow.
 */
export function Guarantee() {
  return (
    <section id="about" className="guarantee" aria-labelledby="guarantee-title">
      <div className="shell guarantee-body">
        <div>
          <h2 id="guarantee-title" className="display section-title">
            We’re proud of our work
          </h2>
          <p className="guarantee-lead">So we guarantee it.</p>
        </div>

        <ul className="guarantee-terms">
          {guarantees.map((guarantee) => (
            <li key={guarantee.months} className="guarantee-term">
              <p className="guarantee-length">
                <span className="display">{guarantee.months}</span> months
              </p>
              <p className="guarantee-covers">{guarantee.covers}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
