import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../content/language';
import { profile } from '../content/profile';
import { FilmIcon } from './FilmIcon';
import { useScrollCinematicEngine, depthBlurEase } from './scroll-engine';
import type { ScrollEngineFrame } from './scroll-engine';
import {
  cinematicSceneElement,
  clamp01,
  cssNumber,
  cssPx,
  sceneSpeed,
  sceneVelocity,
  setSceneVars,
  settledLayerBlur,
  settledLayerY,
  waterFloat,
  waterOut,
} from './interior-scroll-choreography';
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

  const handleContactFrame = useCallback((frame: ScrollEngineFrame) => {
    const section = document.getElementById('loi-ket');
    const chapter = frame.chapters['loi-ket'];
    if (!section || !chapter || !cinematicSceneElement(section)) return;

    const velocity = sceneVelocity(frame);
    const speed = sceneSpeed(frame);
    const enter = waterOut(chapter.enter);
    const focus = waterOut(chapter.focus);
    const clarity = waterOut(chapter.clarity);
    const settle = waterFloat(chapter.focus);
    const entering = 1 - enter;
    const momentum = velocity * clarity;
    const spaceScale = window.innerWidth <= 720 ? 0.58 : 1;
    const copyLag = settledLayerY({ depth: 0.36, lag: 0.74, scale: 0.02 }, chapter, frame, 0.42);
    const factsLag = settledLayerY({ depth: 0.78, lag: 1.08, scale: 0.038 }, chapter, frame, 0.56);
    const factsBlur = settledLayerBlur({ depth: 0.66, lag: 1 }, chapter, frame, 0.42);
    const factsStage = waterOut(clamp01((chapter.enter - 0.18) / 0.7));
    const linksStage = waterOut(clamp01((chapter.enter - 0.34) / 0.58));
    const surface = waterFloat(clamp01((chapter.progress - 0.16) / 0.64));
    const resolution = waterFloat(clamp01((chapter.progress - 0.34) / 0.52));
    const finalLock = waterOut(clamp01((chapter.focus * 0.58 + chapter.progress * 0.42 - 0.22) / 0.68));

    setSceneVars(section, {
      '--contact-scene-enter': cssNumber(enter),
      '--contact-scene-focus': cssNumber(focus),
      '--contact-scene-clarity': cssNumber(clarity),
      '--contact-scene-velocity': cssNumber(velocity),
      '--contact-scene-speed': cssNumber(speed),
      '--contact-scene-surface': cssNumber(surface),
      '--contact-copy-y': cssPx((entering * 92 + copyLag + momentum * 5.5 - settle * 8) * spaceScale),
      '--contact-copy-scale': cssNumber(0.988 + settle * 0.018, 4),
      '--contact-facts-y': cssPx(((1 - factsStage) * 118 + factsLag + momentum * 12 - settle * 13) * spaceScale),
      '--contact-facts-scale': cssNumber(0.976 + factsStage * 0.024, 4),
      '--contact-facts-blur': cssPx(depthBlurEase(clarity) * 3.1 + factsBlur),
      '--contact-links-y': cssPx(((1 - linksStage) * 54 + momentum * 5) * spaceScale),
      '--contact-orbit-y': cssPx((entering * 118 + momentum * 16) * spaceScale),
      '--contact-orbit-opacity': cssNumber(clamp01(0.1 + enter * 0.62 + speed * 0.12)),
      '--contact-scan-x': `${(-28 + enter * 148).toFixed(2)}%`,
      '--contact-scan-opacity': cssNumber(clamp01(0.05 + enter * 0.44 + speed * 0.16)),
      '--contact-settle-glow': cssNumber(clamp01(0.24 + settle * 0.58 + speed * 0.12)),
      '--contact-resolution': cssNumber(resolution),
      '--contact-final-lock': cssNumber(finalLock),
      '--contact-aperture-rotate': cssNumber((1 - resolution) * -18, 3),
      '--contact-cta-glow': cssNumber(clamp01(0.2 + finalLock * 0.68 + speed * 0.12)),
    });
  }, []);

  useScrollCinematicEngine(['loi-ket'], handleContactFrame);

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
      <div className="about-resolution-field" aria-hidden="true">
        <i /><i /><i /><b />
      </div>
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
