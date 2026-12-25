import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../content/language';
import { profile } from '../content/profile';
import { redesignCopy } from '../content/redesign-copy';

function useVietnamClock(locale: string) {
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

export function ContactSection() {
  const { language, localize } = useLanguage();
  const copy = redesignCopy[language].contact;
  const clock = useVietnamClock(language === 'vi' ? 'vi-VN' : 'en-US');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const resetTimer = useRef(0);

  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  async function copyEmail() {
    window.clearTimeout(resetTimer.current);
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }
    resetTimer.current = window.setTimeout(() => setCopyStatus('idle'), 2400);
  }

  return (
    <section className="section contact-section" id="contact" aria-labelledby="contact-title">
      <div className="contact-glow" aria-hidden="true" />
      <div className="shell">
        <header className="contact-head" data-reveal>
          <p className="eyebrow mono"><span className="eyebrow-tick" aria-hidden="true" />{copy.eyebrow}</p>
          <h2 className="contact-title" id="contact-title">
            {copy.title} <em>{copy.titleAccent}</em>
          </h2>
        </header>

        <div className="contact-grid">
          <div className="contact-copy" data-reveal>
            <p className="contact-note">{copy.note}</p>

            <div className="contact-primary">
              <span className="contact-label mono">{copy.emailLabel}</span>
              <div className="contact-email-row">
                <a className="contact-email" href={`mailto:${profile.email}`}>
                  {profile.email}
                  <span aria-hidden="true">↗</span>
                </a>
                <button type="button" className="copy-button" onClick={copyEmail} aria-label={copy.copyEmail}>
                  <span className="copy-button-label">{copy.copyEmail}</span>
                  <small aria-live="polite">
                    {copyStatus === 'copied' ? copy.copied : copyStatus === 'failed' ? copy.copyFailed : copy.copyReady}
                  </small>
                </button>
              </div>
            </div>

            <a className="github-link" href={profile.githubUrl} target="_blank" rel="noreferrer">
              <span className="mono">{copy.githubLabel}</span>
              <strong>github.com/danielll08</strong>
              <span className="github-arrow" aria-hidden="true">↗</span>
            </a>

            <dl className="contact-facts">
              <div>
                <dt className="mono">{copy.legalName}</dt>
                <dd>{profile.legalName}</dd>
              </div>
              <div>
                <dt className="mono">{copy.location}</dt>
                <dd>{localize(profile.location)}</dd>
              </div>
              <div>
                <dt className="mono">{copy.localTime}</dt>
                <dd className="live-time"><i className="live-dot" aria-hidden="true" />{clock}</dd>
              </div>
            </dl>
          </div>

          <div className="contact-handshake" aria-hidden="true">
            <div className="handshake-head mono">
              <span>Open channel</span>
              <span>DNL / 2026</span>
            </div>
            <div className="handshake-lines">
              <span><i /></span>
              <span><i /></span>
              <span><i /></span>
              <span><i /></span>
              <span><i /></span>
              <span><i /></span>
            </div>
            <div className="handshake-foot mono">
              <span className="handshake-dot" />
              <span>Ready to receive</span>
            </div>
          </div>
        </div>
      </div>

      <footer className="site-footer">
        <div className="shell">
          <div className="footer-top mono">
            <span>{copy.footerMeta}</span>
            <a href="#top">{copy.backToTop} <span aria-hidden="true">↑</span></a>
          </div>
          <div className="footer-word" aria-hidden="true">DANIEL<span>.</span></div>
          <div className="footer-bottom">
            <p>{copy.footerRole}</p>
            <span className="mono">{profile.location[language]}</span>
          </div>
        </div>
      </footer>
    </section>
  );
}
