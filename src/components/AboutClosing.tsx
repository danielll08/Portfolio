import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../content/language';
import { profile } from '../content/profile';
import { FilmIcon } from './FilmIcon';
import '../styles/system-archive.css';

function useVietnamTime(locale: string) {
  const [time, setTime] = useState('--:--:--');
  useEffect(() => {
    const formatter = new Intl.DateTimeFormat(locale, {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const update = () => setTime(formatter.format(new Date()));
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [locale]);
  return time;
}

export function AboutClosing({ cinematic = false }: { cinematic?: boolean }) {
  const { copy, language, localize } = useLanguage();
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const copyReset = useRef(0);
  const vietnamTime = useVietnamTime(language === 'vi' ? 'vi-VN' : 'en-US');

  useEffect(() => () => window.clearTimeout(copyReset.current), []);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }
    window.clearTimeout(copyReset.current);
    copyReset.current = window.setTimeout(() => setCopyStatus('idle'), 2400);
  }

  return (
    <section className="about-closing" id="loi-ket" aria-labelledby="about-title" data-motion-panel="contact">
      <div className="about-statement" data-motion-item="copy">
        <h2 id="about-title">{copy.contact.title}</h2>
        <p>{localize(profile.positioning)}</p>
        <p className="about-closing-note">{copy.contact.note}</p>
        <button
          type="button"
          className="about-return film-mono"
          onClick={() => document.querySelector(cinematic ? '#hero' : '#system-archive')?.scrollIntoView({ behavior: 'instant', block: 'start' })}
        >
          {copy.contact.backToTop} <FilmIcon name="upRight" />
        </button>
      </div>
      <div className="about-facts" data-motion-item="artifact">
        <div className="contact-links" data-motion-item="tags" aria-label={copy.contact.linksAria}>
          <a href={`mailto:${profile.email}`} data-cursor={copy.contact.openEmail}>
            <span>Email</span>
            <strong>{profile.email.split('@')[0]}@<wbr />{profile.email.split('@')[1]}</strong>
          </a>
          <button type="button" className="contact-copy" aria-label={copy.contact.copyEmailAria} onClick={copyEmail}>
            <span>{copy.contact.copyEmail}</span>
            <strong aria-live="polite">
              {copyStatus === 'copied' ? copy.contact.copied : copyStatus === 'failed' ? copy.contact.copyFailed : copy.contact.copyReady}
            </strong>
          </button>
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
          <div>
            <dt>{copy.contact.vietnamTime}</dt>
            <dd>{vietnamTime}</dd>
          </div>
          <div>
            <dt>{copy.contact.portfolioMeta}</dt>
            <dd>{copy.contact.portfolioMetaValue}</dd>
          </div>
        </dl>
      </div>
      <div className="contact-email-orbit" aria-hidden="true">
        <div>
          <span>{profile.email}</span>
          <span>{profile.email}</span>
        </div>
      </div>
    </section>
  );
}
