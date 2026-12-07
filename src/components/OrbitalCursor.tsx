import { useRef, useState } from 'react';
import { usePointerChoreography } from './usePointerChoreography';

export function OrbitalCursor() {
  const root = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState('');

  usePointerChoreography(root, setLabel);

  return (
    <div ref={root} className="orbital-cursor" aria-hidden="true">
      <span className="orbital-cursor__wake"><i /><i /><i /></span>
      <span className="orbital-cursor__lamp" />
      <span className="orbital-cursor__ring"><i /></span>
      <span className="orbital-cursor__dot" />
      {label ? <span className="orbital-cursor__label">{label}</span> : null}
    </div>
  );
}
