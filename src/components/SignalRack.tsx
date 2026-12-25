import { useRef } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { useLanguage } from '../content/language';
import { projects } from '../content/projects';
import { redesignCopy } from '../content/redesign-copy';
import type { ProjectId } from '../content/types';

const tick = (x: string, width?: string): CSSProperties => ({ '--x': x, '--w': width } as CSSProperties);

const channelLabels: Record<ProjectId, string> = {
  'control-desk': 'CONTROL',
  duosync: 'DUOSYNC',
  'reel-desk': 'REEL',
  tern: 'TERN',
  lexinote: 'LEXI',
  'paintcode-finder': 'PAINTCODE',
};

const channelClassNames: Record<ProjectId, string> = {
  'control-desk': 'channel-control',
  duosync: 'channel-duosync',
  'reel-desk': 'channel-reel',
  tern: 'channel-tern',
  lexinote: 'channel-lexi',
  'paintcode-finder': 'channel-paintcode',
};

function ChannelTrack({ id }: { id: ProjectId }) {
  switch (id) {
    case 'control-desk':
      return (
        <>
          <i className="track-line" />
          <i className="queue-block" style={tick('9%', '9%')} />
          <i className="queue-block" style={tick('21%', '7%')} />
          <i className="queue-block active" style={tick('31%', '10%')} />
          <i className="gate-line" style={tick('49%')} />
          <i className="output-pulse" style={tick('72%', '13%')} />
        </>
      );
    case 'duosync':
      return (
        <>
          <i className="track-line" />
          <i className="pair-line top" style={tick('8%', '22%')} />
          <i className="pair-line bottom" style={tick('14%', '22%')} />
          <i className="sync-node" style={tick('42%')} />
          <i className="pair-line top end" style={tick('58%', '26%')} />
          <i className="pair-line bottom end" style={tick('64%', '22%')} />
        </>
      );
    case 'reel-desk':
      return (
        <>
          <i className="track-line" />
          <i className="reel-frame" style={tick('10%')} />
          <i className="reel-frame" style={tick('18%')} />
          <i className="reel-frame active" style={tick('26%')} />
          <i className="gate-line" style={tick('47%')} />
          <i className="output-pulse" style={tick('68%', '18%')} />
        </>
      );
    case 'tern':
      return (
        <>
          <i className="track-line" />
          <i className="step-bar one" style={tick('12%')} />
          <i className="step-bar two" style={tick('21%')} />
          <i className="step-bar three" style={tick('30%')} />
          <i className="memory-pulse" style={tick('52%', '11%')} />
          <i className="memory-pulse end" style={tick('73%', '14%')} />
        </>
      );
    case 'lexinote':
      return (
        <>
          <i className="track-line" />
          <i className="note-line" style={tick('9%', '24%')} />
          <i className="note-line short" style={tick('14%', '17%')} />
          <i className="lookup-tick" style={tick('43%')} />
          <i className="review-tick" style={tick('62%')} />
          <i className="output-pulse" style={tick('78%', '10%')} />
        </>
      );
    case 'paintcode-finder':
      return (
        <>
          <i className="track-line" />
          <i className="plate-bars" style={tick('10%')} />
          <i className="verify-gate" style={tick('38%')} />
          <i className="credit-pulse" style={tick('56%', '12%')} />
          <i className="output-pulse strong" style={tick('76%', '13%')} />
        </>
      );
  }
}

export function SignalRack() {
  const { language } = useLanguage();
  const copy = redesignCopy[language].hero;
  const frame = useRef<HTMLDivElement>(null);

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const node = frame.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    node.style.setProperty('--rack-rot-x', `${(-py * 1.9).toFixed(2)}deg`);
    node.style.setProperty('--rack-rot-y', `${(px * 2.6).toFixed(2)}deg`);
    node.style.setProperty('--rack-light-x', `${((px + 0.5) * 100).toFixed(1)}%`);
    node.style.setProperty('--rack-light-y', `${((py + 0.5) * 100).toFixed(1)}%`);
  }

  function resetPointer() {
    const node = frame.current;
    if (!node) return;
    node.style.setProperty('--rack-rot-x', '0deg');
    node.style.setProperty('--rack-rot-y', '0deg');
    node.style.setProperty('--rack-light-x', '68%');
    node.style.setProperty('--rack-light-y', '24%');
  }

  return (
    <div className="signal-rack" role="group" aria-label={copy.rackAria}>
      <div
        className="rack-frame"
        ref={frame}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetPointer}
      >
        <div className="rack-head mono">
          <span>{copy.rackHead}</span>
          <span>{copy.rackScan}</span>
        </div>
        <div className="rack-scan" aria-hidden="true" />

        {projects.map((project, index) => (
          <a
            className={`signal-channel ${channelClassNames[project.id]}`}
            href={`#project-${project.id}`}
            key={project.id}
            aria-label={copy.channelAria.replace('{name}', project.name)}
          >
            <span className="channel-index mono" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
            <span className="channel-name mono">{channelLabels[project.id]}</span>
            <span className="channel-track" aria-hidden="true">
              <ChannelTrack id={project.id} />
              <i className="signal-packet" style={{ '--delay': `${index * 0.72}s` } as CSSProperties} />
            </span>
            <span className="channel-state mono">{copy.channelStates[project.id]}</span>
          </a>
        ))}

        <div className="rack-flow mono" aria-hidden="true">
          <span>{copy.rackFlow.input}</span>
          <i />
          <span>{copy.rackFlow.process}</span>
          <i />
          <span>{copy.rackFlow.output}</span>
        </div>
      </div>
    </div>
  );
}
