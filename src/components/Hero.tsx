import { lazy, Suspense, useEffect, useState } from 'react';
import { useLanguage } from '../content/language';
import { projects } from '../content/projects';
import { redesignCopy } from '../content/redesign-copy';
import { SceneErrorBoundary } from './SceneErrorBoundary';
import { SignalRack } from './SignalRack';

const SignalRackBackdrop = lazy(() => import('../scene/SignalRackBackdrop'));

function canRenderScene() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const navigatorWithHints = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (navigatorWithHints.connection?.saveData) return false;
  if (navigatorWithHints.deviceMemory && navigatorWithHints.deviceMemory <= 1) return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { powerPreference: 'low-power' }) || canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function Hero() {
  const { language } = useLanguage();
  const copy = redesignCopy[language].hero;
  const [sceneReady, setSceneReady] = useState(false);
  const totalSteps = projects.reduce((total, project) => total + project.machine.length, 0);

  useEffect(() => {
    if (canRenderScene()) setSceneReady(true);
  }, []);

  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-field" aria-hidden="true">
        <div className="hero-grid" />
        <div className="hero-glow hero-glow--a" />
        <div className="hero-glow hero-glow--b" />
        <div className="hero-signal-beam hero-signal-beam--one" />
        <div className="hero-signal-beam hero-signal-beam--two" />
        {sceneReady && (
          <SceneErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <div className="hero-scene" aria-label={copy.sceneAria}>
                <SignalRackBackdrop />
              </div>
            </Suspense>
          </SceneErrorBoundary>
        )}
      </div>

      <div className="shell hero-shell">
        <div className="hero-copy">
          <p className="eyebrow mono"><span className="eyebrow-tick" aria-hidden="true" />{copy.eyebrow}</p>
          <h1 className="hero-title" id="hero-title">DANIEL<span className="accent-dot">.</span></h1>
          <p className="hero-role">{copy.roleLine}</p>
          <p className="hero-text">{copy.text}</p>
          <div className="button-row">
            <a className="button button--primary" href="#work">
              {copy.primaryCta}
              <span className="button-arrow" aria-hidden="true">↓</span>
            </a>
            <a className="button button--quiet" href="#flow">
              {copy.secondaryCta}
              <span className="button-arrow" aria-hidden="true">↘</span>
            </a>
          </div>
          <ul className="hero-meta mono" aria-label={copy.eyebrow}>
            <li><strong>{String(projects.length).padStart(2, '0')}</strong> {copy.metaSystems}</li>
            <li><strong>{String(totalSteps).padStart(2, '0')}</strong> {copy.metaSteps}</li>
            <li>{copy.metaStack}</li>
          </ul>
        </div>

        <SignalRack />
      </div>

      <div className="hero-scroll mono" aria-hidden="true">
        <span>{copy.scrollHint}</span>
        <i />
      </div>
    </section>
  );
}
