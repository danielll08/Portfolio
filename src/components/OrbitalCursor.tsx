import { useEffect, useRef, useState } from 'react';

export function OrbitalCursor() {
  const root = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState('');

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const cursorElement = element;
    if (!matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let x = targetX;
    let y = targetY;
    let frame = 0;
    let resting = true;
    let currentLabel = '';

    function stopLoopWhenSettled() {
      const settled = Math.abs(targetX - x) < 0.2 && Math.abs(targetY - y) < 0.2;
      if (settled) {
        resting = true;
        frame = 0;
        return;
      }
      frame = requestAnimationFrame(render);
    }

    function render() {
      x += (targetX - x) * 0.24;
      y += (targetY - y) * 0.24;
      cursorElement.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      stopLoopWhenSettled();
    }

    function wake() {
      cursorElement.dataset.visible = '';
      if (resting) {
        resting = false;
        frame = requestAnimationFrame(render);
      }
    }

    function onPointerMove(event: PointerEvent) {
      targetX = event.clientX;
      targetY = event.clientY;
      const target = event.target instanceof Element ? event.target : null;
      const labelled = target?.closest('[data-cursor]');
      const nextLabel = labelled?.getAttribute('data-cursor') ?? '';
      if (nextLabel !== currentLabel) {
        currentLabel = nextLabel;
        setLabel(nextLabel);
      }
      if (target?.closest('a, button, [role="button"], [role="tab"]')) cursorElement.dataset.active = '';
      else delete cursorElement.dataset.active;
      wake();
    }

    function onPointerLeave() {
      delete cursorElement.dataset.visible;
    }

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onPointerLeave);
    return () => {
      document.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('mouseleave', onPointerLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={root} className="orbital-cursor" aria-hidden="true">
      <span className="orbital-cursor__ring"><i /></span>
      <span className="orbital-cursor__dot" />
      {label ? <span className="orbital-cursor__label">{label}</span> : null}
    </div>
  );
}
