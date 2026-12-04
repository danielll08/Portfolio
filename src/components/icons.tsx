interface ArrowIconProps {
  direction: 'left' | 'right' | 'down' | 'up';
  className?: string;
}

const rotations = {
  right: 0,
  down: 90,
  left: 180,
  up: 270,
} as const;

export function ArrowIcon({ direction, className }: ArrowIconProps) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <g transform={`rotate(${rotations[direction]} 10 10)`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 4.7 16.3 10 11 15.3" />
        <path d="M15.8 10H4.2" />
      </g>
    </svg>
  );
}

export function CloseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="m5.5 5.5 9 9m0-9-9 9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
