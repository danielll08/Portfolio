import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useLanguage } from '../content/language';
import { profile } from '../content/profile';
import { redesignCopy } from '../content/redesign-copy';

export const sectionIds = ['top', 'work', 'flow', 'principles', 'contact'] as const;
export type SectionId = (typeof sectionIds)[number];

const navChapters: SectionId[] = ['work', 'flow', 'principles', 'contact'];

function SignalMark() {
  return (
    <span className="signal-mark" aria-hidden="true">
      <svg viewBox="0 0 28 28">
        <rect x="2.5" y="2.5" width="23" height="23" rx="6" />
        <path d="M7.2 9h7.4M7.2 14h13.2M7.2 19h9.4" />
        <circle cx="19.4" cy="9" r="1.9" />
        <circle className="signal-mark-packet" cx="11.6" cy="14" r="1.4" />
      </svg>
    </span>
  );
}

function LanguageSwitch() {
  const { language, setLanguage } = useLanguage();
  const copy = redesignCopy[language].language;
  return (
    <div className="lang-switch" role="group" aria-label={copy.label}>
      <button
        type="button"
        lang="vi"
        aria-pressed={language === 'vi'}
        aria-label={copy.switchVi}
        onClick={() => setLanguage('vi')}
      >VI</button>
      <button
        type="button"
        lang="en"
        aria-pressed={language === 'en'}
        aria-label={copy.switchEn}
        onClick={() => setLanguage('en')}
      >EN</button>
    </div>
  );
}

function readActiveSection(): SectionId {
  const marker = window.scrollY + window.innerHeight * 0.36;
  let current: SectionId = 'top';
  for (const id of sectionIds) {
    const element = document.getElementById(id);
    if (element && element.offsetTop <= marker) current = id;
  }
  return current;
}

export function SiteHeader() {
  const { language } = useLanguage();
  const copy = redesignCopy[language];
  const [active, setActive] = useState<SectionId>('top');
  const [scrolled, setScrolled] = useState(false);
  const [tucked, setTucked] = useState(false);
  const [progress, setProgress] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const lastScroll = useRef(0);
  const raf = useRef(0);
  const menuButton = useRef<HTMLButtonElement>(null);
  const menuPanel = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback((restoreFocus = true) => {
    setMenuOpen(false);
    if (restoreFocus) window.requestAnimationFrame(() => menuButton.current?.focus({ preventScroll: true }));
  }, []);

  useEffect(() => {
    lastScroll.current = window.scrollY;
    const update = () => {
      raf.current = 0;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.max(0, Math.min(1, y / max)) : 0);
      setScrolled(y > 24);
      setActive(readActiveSection());
      if (y <= 280) setTucked(false);
      else setTucked(y > lastScroll.current + 5);
      lastScroll.current = y;
    };
    const onScroll = () => {
      if (!raf.current) raf.current = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf.current) window.cancelAnimationFrame(raf.current);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.requestAnimationFrame(() => {
      menuPanel.current?.querySelector<HTMLElement>('.mobile-menu-nav a[href]')?.focus({ preventScroll: true });
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = menuPanel.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [closeMenu, menuOpen]);

  function handleMenuKey(event: ReactKeyboardEvent<HTMLDivElement>) {
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>('a[href]')];
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (index < 0) return;
    let next: HTMLElement | undefined;
    if (event.key === 'ArrowDown') next = items[(index + 1) % items.length];
    else if (event.key === 'ArrowUp') next = items[(index - 1 + items.length) % items.length];
    else if (event.key === 'Home') next = items[0];
    else if (event.key === 'End') next = items[items.length - 1];
    if (!next) return;
    event.preventDefault();
    next.focus();
  }

  const activeIndex = sectionIds.indexOf(active);
  const activeLabel = copy.nav.chapters[active];

  return (
    <>
      <a className="skip-link" href="#work">{copy.nav.skip}</a>
      <header className={`site-header${scrolled ? ' is-scrolled' : ''}${tucked ? ' is-tucked' : ''}${menuOpen ? ' is-menu-open' : ''}`}>
        <div className="header-progress" aria-hidden="true"><span style={{ transform: `scaleX(${progress.toFixed(4)})` }} /></div>
        <div className="header-inner">
          <a className="brand" href="#top" aria-label={`${profile.name}, ${copy.nav.chapters.top}`} onClick={() => setActive('top')}>
            <SignalMark />
            <strong>DANIEL</strong>
            <span className="brand-sub">{profile.legalName}</span>
          </a>

          <nav className="desktop-nav" aria-label={copy.nav.aria}>
            {navChapters.map((id) => (
              <a
                key={id}
                href={`#${id}`}
                aria-current={active === id ? 'location' : undefined}
                onClick={() => setActive(id)}
              >{copy.nav.chapters[id]}</a>
            ))}
          </nav>

          <div className="header-tools">
            <span className="header-chapter mono" aria-live="polite">
              <span className="chapter-index">{String(activeIndex + 1).padStart(2, '0')} / {String(sectionIds.length).padStart(2, '0')}</span>
              <span className="chapter-sep" aria-hidden="true">·</span>
              <span className="chapter-name">{activeLabel}</span>
            </span>
            <LanguageSwitch />
            <button
              ref={menuButton}
              type="button"
              className="menu-button"
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              aria-label={menuOpen ? copy.nav.closeMenu : copy.nav.openMenu}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="menu-glyph" aria-hidden="true"><i /><i /></span>
              <span className="menu-label">{menuOpen ? copy.nav.close : copy.nav.menu}</span>
            </button>
          </div>
        </div>
      </header>

      <div
        className={`mobile-menu${menuOpen ? ' is-open' : ''}`}
        id="mobile-navigation"
        ref={menuPanel}
        role="dialog"
        aria-modal="true"
        aria-label={copy.nav.menu}
        hidden={!menuOpen}
      >
        <div className="mobile-menu-head">
          <a className="brand" href="#top" onClick={() => closeMenu(false)}>
            <SignalMark />
            <strong>DANIEL</strong>
          </a>
          <button type="button" className="mobile-menu-close" onClick={() => closeMenu()}>
            <span>{copy.nav.close}</span>
            <span className="close-glyph" aria-hidden="true" />
          </button>
        </div>
        <nav className="mobile-menu-nav" aria-label={copy.nav.aria} onKeyDown={handleMenuKey}>
          {sectionIds.map((id, index) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={active === id ? 'location' : undefined}
              onClick={() => {
                setActive(id);
                closeMenu(false);
              }}
            >
              <span className="mobile-menu-order mono">{String(index + 1).padStart(2, '0')}</span>
              <strong>{copy.nav.chapters[id]}</strong>
              <span className="mobile-menu-arrow" aria-hidden="true">↘</span>
            </a>
          ))}
        </nav>
        <div className="mobile-menu-foot">
          <span className="mono">{profile.legalName} · {profile.location[language]}</span>
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
        </div>
      </div>
    </>
  );
}
