import { useLanguage } from '../content/language';
import { profile } from '../content/profile';
import '../styles/system-archive.css';

export function AboutClosing() {
  const { copy, localize } = useLanguage();
  return (
    <section className="about-closing" id="loi-ket" aria-labelledby="about-title">
      <div className="about-statement">
        <h2 id="about-title">{copy.contact.title}</h2>
        <p>{localize(profile.positioning)}</p>
        <p className="about-closing-note">{copy.contact.note}</p>
      </div>
      <div className="about-facts">
        <div className="contact-links" aria-label={copy.contact.linksAria}>
          <a href={`mailto:${profile.email}`}>
            <span>Email</span>
            <strong>{profile.email.split('@')[0]}@<wbr />{profile.email.split('@')[1]}</strong>
          </a>
          <a href={profile.githubUrl} target="_blank" rel="noreferrer">
            <span>GitHub</span>
            <strong>danielll08</strong>
          </a>
        </div>
        <div className="about-identity">
          <div className="about-orbit" aria-hidden="true"><span /></div>
          <div>
            <span>{copy.contact.orbitalConsole}</span>
            <strong>{localize(profile.role)}</strong>
          </div>
        </div>
        <dl>
          <div>
            <dt>{copy.contact.legalName}</dt>
            <dd>{profile.legalName}</dd>
          </div>
          <div>
            <dt>{copy.contact.location}</dt>
            <dd>{localize(profile.location)}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
