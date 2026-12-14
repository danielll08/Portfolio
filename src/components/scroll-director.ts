import { useLayoutEffect } from 'react';

type Direction = -1 | 1;

interface Shot {
  id: string;
  part: number;
  y: number;
}

interface Move {
  target: Shot;
  origin: Shot;
  startY: number;
  startedAt: number;
  duration: number;
  lastY: number;
}

const jumpEvent = 'cinematic-shot-jump';
const motionQuery = '(prefers-reduced-motion: reduce)';
const wheelQuietMs = 170;
const nativeInput = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [data-native-scroll]';

export function jumpToCinematicShot(id: string) {
  return !window.dispatchEvent(new CustomEvent(jumpEvent, { detail: id, cancelable: true }));
}

function documentTop(element: HTMLElement) {
  let y = 0;
  for (let node: HTMLElement | null = element; node; node = node.offsetParent as HTMLElement | null) {
    y += node.offsetTop;
  }
  return y;
}

function planShots(ids: readonly string[], shell: HTMLElement) {
  const top = shell.querySelector('[data-hud-top]')?.getBoundingClientRect().bottom ?? 0;
  const bottom = shell.querySelector('[data-hud-bottom]')?.getBoundingClientRect().top ?? window.innerHeight;
  const safeHeight = Math.max(1, bottom - top);
  const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const shots: Shot[] = [];

  for (const id of ids) {
    const element = document.getElementById(id);
    if (!element || !shell.contains(element)) continue;
    const content = element.querySelector<HTMLElement>(':scope > .film-chapter-inner') ?? element;
    const height = id === 'automation' ? Math.min(content.offsetHeight, safeHeight) : content.offsetHeight;
    const toolbar = element.matches('[data-motion-panel="automation"]')
      ? element.closest('.automation-observatory')?.querySelector<HTMLElement>('.automation-sequence-controls')
      : null;
    const inset = toolbar ? toolbar.offsetHeight + 12 : 0;
    const available = Math.max(1, safeHeight - inset);
    const leadingY = documentTop(content) - top - inset - Math.max(0, (available - height) / 2);
    const travel = Math.max(0, height - available);
    // Tall shots keep their content reachable with overlapping framed stops.
    const steps = Math.ceil(travel / Math.max(1, available * 0.86));
    for (let part = 0; part <= steps; part++) {
      const y = Math.min(maxY, Math.max(0, Math.round(leadingY + (steps ? travel * part / steps : 0))));
      shots.push({ id, part, y });
    }
  }

  return shots.sort((a, b) => a.y - b.y);
}

function nestedScroller(target: Element | null, direction: Direction) {
  for (let node = target; node instanceof HTMLElement && node !== document.body; node = node.parentElement) {
    if (node.scrollHeight <= node.clientHeight + 1) continue;
    if (!/^(auto|scroll)$/.test(getComputedStyle(node).overflowY)) continue;
    if (direction === -1 ? node.scrollTop > 1 : node.scrollTop + node.clientHeight < node.scrollHeight - 1) return true;
  }
  return false;
}

function createScrollDirector(shell: HTMLElement, ids: readonly string[]) {
  const media = window.matchMedia(motionQuery);
  let shots = planShots(ids, shell);
  let move: Move | undefined;
  let animationFrame = 0;
  let layoutFrame = 0;
  let wheelTime = -Infinity;
  let wheelDirection: Direction | 0 = 0;
  let wheelDistance = 0;
  let wheelConsumed = false;
  let reverseDistance = 0;
  let touch: { id: number; x: number; y: number; target: Element; consumed: boolean } | undefined;
  let suppressClickUntil = 0;

  const enabled = () => !media.matches && !shell.hasAttribute('data-booting');
  const instantScroll = (y: number) => window.scrollTo({ top: y, behavior: 'instant' });

  function cancelMove() {
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    move = undefined;
  }

  function animate(time: number) {
    if (!move || !enabled()) {
      cancelMove();
      return;
    }
    const progress = Math.min(1, (time - move.startedAt) / move.duration);
    // Quintic acceleration and deceleration give the pan a quiet settle.
    const eased = progress ** 3 * (10 + progress * (6 * progress - 15));
    move.lastY = Math.round(move.startY + (move.target.y - move.startY) * eased);
    instantScroll(move.lastY);
    if (progress === 1) cancelMove();
    else animationFrame = requestAnimationFrame(animate);
  }

  function pan(target: Shot, origin: Shot) {
    const startY = window.scrollY;
    cancelMove();
    if (Math.abs(startY - target.y) <= 1) return;
    move = { target, origin, startY, startedAt: performance.now(), duration: 1000, lastY: startY };
    animationFrame = requestAnimationFrame(animate);
  }

  function advance(direction: Direction) {
    if (move) {
      if (Math.sign(move.target.y - move.startY) !== direction) pan(move.origin, move.target);
      return;
    }
    const y = window.scrollY;
    const ordered = direction === 1 ? shots : [...shots].reverse();
    const target = ordered.find((shot) => (shot.y - y) * direction > 3);
    if (!target) return;
    const origin = shots.reduce((nearest, shot) => Math.abs(shot.y - y) < Math.abs(nearest.y - y) ? shot : nearest);
    // Returning from an external scroll position should return to that exact position.
    pan(target, { ...origin, y });
  }

  function handleWheel(event: WheelEvent) {
    const target = event.target instanceof Element ? event.target : null;
    const direction: Direction = event.deltaY < 0 ? -1 : 1;
    if (!enabled() || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey
      || !event.deltaY || Math.abs(event.deltaX) >= Math.abs(event.deltaY)
      || target?.closest(nativeInput) || nestedScroller(target, direction)) return;

    if (event.cancelable) event.preventDefault();
    const time = event.timeStamp;
    const fresh = time - wheelTime > wheelQuietMs;
    wheelTime = time;
    const pixels = Math.abs(event.deltaY) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1);
    if (fresh) {
      wheelDistance = 0;
      reverseDistance = 0;
      wheelDirection = direction;
      // A flick during a move is never queued to play after it settles.
      wheelConsumed = !!move && Math.sign(move.target.y - move.startY) === direction;
    }

    if (move && Math.sign(move.target.y - move.startY) !== direction) {
      // Require more intent than a trackpad's tiny opposite-sign tail.
      reverseDistance += pixels;
      if (reverseDistance >= (fresh ? 18 : 30)) {
        advance(direction);
        wheelConsumed = true;
        wheelDirection = direction;
        reverseDistance = 0;
      }
      return;
    }
    reverseDistance = 0;
    if (wheelConsumed) return;
    if (direction !== wheelDirection) {
      wheelDirection = direction;
      wheelDistance = 0;
    }
    wheelDistance += pixels;
    if (wheelDistance >= 18) {
      advance(direction);
      wheelConsumed = true;
    }
  }

  function handleKey(event: KeyboardEvent) {
    if (!enabled() || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest(nativeInput)) return;
    let direction: Direction;
    switch (event.key) {
      case 'ArrowDown': case 'PageDown': direction = 1; break;
      case 'ArrowUp': case 'PageUp': direction = -1; break;
      case ' ':
        if (target?.closest('button, a[href], summary, [role="button"]')) return;
        direction = event.shiftKey ? -1 : 1;
        break;
      default: return;
    }
    if (nestedScroller(target, direction)) return;
    event.preventDefault();
    if (!event.repeat) advance(direction);
  }

  function handleTouchStart(event: TouchEvent) {
    touch = undefined;
    const point = event.touches[0];
    const target = event.target;
    if (enabled() && event.touches.length === 1 && point && target instanceof Element && !target.closest(nativeInput)) {
      touch = { id: point.identifier, x: point.clientX, y: point.clientY, target, consumed: false };
    }
  }

  function handleTouchMove(event: TouchEvent) {
    if (!touch || event.touches.length !== 1 || !enabled()) {
      touch = undefined;
      return;
    }
    const point = event.touches[0];
    if (point.identifier !== touch.id) return;
    if (touch.consumed) {
      if (event.cancelable) event.preventDefault();
      return;
    }
    const dx = point.clientX - touch.x;
    const dy = touch.y - point.clientY;
    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) {
      touch = undefined;
      return;
    }
    if (Math.abs(dy) < 6) return;
    const direction: Direction = dy < 0 ? -1 : 1;
    if (nestedScroller(touch.target, direction)) {
      touch = undefined;
      return;
    }
    if (!event.cancelable) {
      touch = undefined;
      return;
    }
    event.preventDefault();
    if (Math.abs(dy) < 36) return;
    advance(direction);
    touch.consumed = true;
    suppressClickUntil = performance.now() + 380;
  }

  function clearTouch() {
    touch = undefined;
  }

  function preventTouchClick(event: MouseEvent) {
    if (event.detail > 0 && performance.now() < suppressClickUntil) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  function targetShot(id: string) {
    const resolved = id === 'project-feature'
      ? ids.find((item) => item.startsWith('project-feature-'))
      : id === 'system-archive' ? 'systems' : id;
    return shots.find((shot) => shot.id === resolved);
  }

  function jump(shot: Shot) {
    cancelMove();
    instantScroll(shot.y);
  }

  function handleJump(event: Event) {
    if (!enabled()) return;
    const shot = targetShot((event as CustomEvent<string>).detail);
    if (!shot) return;
    event.preventDefault();
    jump(shot);
  }

  function handleLink(event: MouseEvent) {
    if (!enabled() || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
      || !(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || !shell.contains(link) || link.target || link.hasAttribute('download')) return;
    const shot = targetShot(link.hash.slice(1));
    if (!shot) return;
    event.preventDefault();
    if (window.location.hash !== link.hash) window.history.pushState(null, '', link.hash);
    jump(shot);
  }

  function rememberPosition() {
    try {
      sessionStorage.setItem(`portfolio-scroll:${location.href}`, String(window.scrollY));
    } catch {
      // Storage can be disabled. Native history restoration still runs.
    }
  }

  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  let restorationFrame = 0;
  let positionTimer = 0;
  let savedY = 0;
  if (navigation?.type === 'reload') {
    try {
      savedY = Number(sessionStorage.getItem(`portfolio-scroll:${location.href}`));
    } catch {
      // Native restoration owns this entry when storage is unavailable.
    }
  }
  if (savedY > 0 && Number.isFinite(savedY)) {
    // A client-rendered page may have no height when the browser restores.
    restorationFrame = requestAnimationFrame(() => {
      restorationFrame = requestAnimationFrame(() => {
        restorationFrame = 0;
        if (enabled() && window.scrollY === 0 && !move) instantScroll(savedY);
      });
    });
  }

  function handleExternalScroll() {
    if (move && Math.abs(window.scrollY - move.lastY) > 3) cancelMove();
    clearTimeout(positionTimer);
    positionTimer = window.setTimeout(rememberPosition, 120);
  }

  function refresh() {
    if (layoutFrame) return;
    layoutFrame = requestAnimationFrame(() => {
      layoutFrame = 0;
      shots = planShots(ids, shell);
      if (!move) return;
      const target = shots.find(({ id, part }) => id === move?.target.id && part === move.target.part);
      if (!target) cancelMove();
      else if (target.y !== move.target.y) pan(target, move.origin);
    });
  }

  const observer = new ResizeObserver(refresh);
  observer.observe(shell);
  for (const hud of shell.querySelectorAll('[data-hud-top], [data-hud-bottom]')) observer.observe(hud);
  for (const id of ids) {
    const element = document.getElementById(id);
    if (element) observer.observe(element);
  }
  shell.addEventListener('touchstart', handleTouchStart, { passive: true });
  shell.addEventListener('touchmove', handleTouchMove, { passive: false });
  shell.addEventListener('touchend', clearTouch);
  shell.addEventListener('touchcancel', clearTouch);
  shell.addEventListener('click', preventTouchClick, true);
  window.addEventListener('wheel', handleWheel, { passive: false });
  window.addEventListener('keydown', handleKey);
  window.addEventListener('click', handleLink);
  window.addEventListener(jumpEvent, handleJump);
  window.addEventListener('scroll', handleExternalScroll, { passive: true });
  window.addEventListener('pagehide', rememberPosition);
  window.addEventListener('popstate', cancelMove);
  window.addEventListener('hashchange', cancelMove);
  window.addEventListener('resize', refresh);
  media.addEventListener('change', cancelMove);

  return () => {
    cancelMove();
    cancelAnimationFrame(layoutFrame);
    cancelAnimationFrame(restorationFrame);
    clearTimeout(positionTimer);
    observer.disconnect();
    shell.removeEventListener('touchstart', handleTouchStart);
    shell.removeEventListener('touchmove', handleTouchMove);
    shell.removeEventListener('touchend', clearTouch);
    shell.removeEventListener('touchcancel', clearTouch);
    shell.removeEventListener('click', preventTouchClick, true);
    window.removeEventListener('wheel', handleWheel);
    window.removeEventListener('keydown', handleKey);
    window.removeEventListener('click', handleLink);
    window.removeEventListener(jumpEvent, handleJump);
    window.removeEventListener('scroll', handleExternalScroll);
    window.removeEventListener('pagehide', rememberPosition);
    window.removeEventListener('popstate', cancelMove);
    window.removeEventListener('hashchange', cancelMove);
    window.removeEventListener('resize', refresh);
    media.removeEventListener('change', cancelMove);
  };
}

export function useScrollDirector(ids: readonly string[], booting: boolean, dialogOpen: boolean) {
  useLayoutEffect(() => {
    if (booting || dialogOpen || window.matchMedia(motionQuery).matches) return;
    const shell = document.querySelector<HTMLElement>('[data-cinematic-shell]');
    if (!shell) return;
    return createScrollDirector(shell, ids);
  }, [ids, booting, dialogOpen]);
}
