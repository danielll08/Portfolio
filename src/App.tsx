import { useEffect } from 'react';
import { ContactSection } from './components/ContactSection';
import { FlowSection } from './components/FlowSection';
import { Hero } from './components/Hero';
import { PrinciplesSection } from './components/PrinciplesSection';
import { SiteHeader } from './components/SiteHeader';
import { WorkSection } from './components/WorkSection';

function useReveal() {
  useEffect(() => {
    const items = [...document.querySelectorAll<HTMLElement>('[data-reveal]')];
    if (!items.length) return;
    for (const item of items) item.classList.add('reveal-ready');

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      for (const item of items) item.classList.add('is-revealed');
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    for (const item of items) {
      if (item.getBoundingClientRect().top < window.innerHeight * 0.94) item.classList.add('is-revealed');
      else observer.observe(item);
    }
    return () => observer.disconnect();
  }, []);
}

export default function App() {
  useReveal();
  return (
    <>
      <SiteHeader />
      <main className="site-main" id="main-content">
        <Hero />
        <WorkSection />
        <FlowSection />
        <PrinciplesSection />
        <ContactSection />
      </main>
    </>
  );
}
