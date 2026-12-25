import { useLanguage } from '../content/language';
import { redesignCopy } from '../content/redesign-copy';

export function PrinciplesSection() {
  const { language } = useLanguage();
  const copy = redesignCopy[language].principles;

  return (
    <section className="section principles-section" id="principles" aria-labelledby="principles-title">
      <div className="principles-glow" aria-hidden="true" />
      <div className="shell">
        <div className="principles-layout">
          <header className="principles-head" data-reveal>
            <p className="eyebrow mono"><span className="eyebrow-tick" aria-hidden="true" />{copy.eyebrow}</p>
            <h2 className="section-title" id="principles-title">
              {copy.title} <em>{copy.titleAccent}</em>
            </h2>
            <p className="section-lede">{copy.lede}</p>
            <div className="principles-diagram" aria-hidden="true">
              <span className="principles-diagram-line"><i /></span>
              <span className="principles-diagram-line"><i /></span>
              <span className="principles-diagram-line"><i /></span>
              <span className="principles-diagram-line"><i /></span>
            </div>
          </header>

          <ol className="principle-list">
            {copy.items.map((item, index) => (
              <li className="principle-row" key={item.title} data-reveal>
                <span className="principle-order mono" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <div className="principle-copy">
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
                <span className="principle-signal mono" aria-hidden="true">P/{String(index + 1).padStart(2, '0')}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
