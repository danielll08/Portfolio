const strokes = {
  upRight: 'M4 12 12 4 M5 4h7v7',
  downRight: 'M4 4l8 8 M5 12h7V5',
  down: 'M8 3v10 M4 9l4 4 4-4',
  previous: 'M13 8H3m4-4L3 8l4 4',
  next: 'M3 8h10m-4-4 4 4-4 4',
  close: 'm4 4 8 8m0-8-8 8',
  sound: 'M3 6v4m3-7v10m4-7v4m3-5v6',
  muted: 'M2 6h3l4-3v10L5 10H2z M11 6l4 4m0-4-4 4',
} as const;

export function FilmIcon({ name }: { name: keyof typeof strokes }) {
  return (
    <svg className="film-icon" aria-hidden="true" viewBox="0 0 16 16"
      fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
      <path d={strokes[name]} />
    </svg>
  );
}
