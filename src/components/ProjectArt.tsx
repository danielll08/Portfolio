import { useId } from 'react';
import type { CSSProperties } from 'react';
import type { ProjectContent, ProjectId } from '../content/types';

const colors: Record<ProjectId, string> = {
  'control-desk': '#75e4ff',
  duosync: '#55d7ff',
  'reel-desk': '#7aa7ff',
  'ielts-tutor': '#a8c8ff',
  lexinote: '#a9c4ff',
  'dynamic-taskbar': '#67e3d8',
};

function ControlCore() {
  return (
    <>
      <g className="art-depth">
        <path d="M20 135h520 M55 145h450 M96 155h370 M150 165h260 M200 175h160" />
        <ellipse cx="280" cy="122" rx="179" ry="61" />
        <ellipse cx="280" cy="122" rx="158" ry="49" />
      </g>
      <path className="art-line" d="M59 107h103l38 28h58m-139 37h75l35-22h31m41-31h49l33-30h107m-191 61h58l20 22h96" />
      <g className="art-metal">
        <path d="m194 113 97-53 94 50v36l-97 55-94-51Z" />
        <path d="m194 113 94 52 97-55m-97 55v36" />
        <path d="m215 96 77-42 73 40-78 44Z" />
        <path d="m236 76 57-31 54 30-57 33Z" />
      </g>
      <path className="art-bright" d="m263 76 29-16 27 15-29 17Z" />
      <g className="art-bright">
        <rect x="57" y="103" width="9" height="9" />
        <rect x="112" y="168" width="9" height="9" />
        <rect x="486" y="84" width="10" height="10" />
        <rect x="474" y="167" width="10" height="10" />
      </g>
      <path className="art-ink" d="M383 62h114v48H383z" />
      <path className="art-bright" d="M396 79h42m-42 8h31m-31 9h19m53-21h15v19h-15z" />
    </>
  );
}

function LinkedWorkspaces() {
  return (
    <>
      <g className="art-depth">
        <circle cx="280" cy="123" r="70" /><circle cx="280" cy="123" r="96" />
        <ellipse cx="280" cy="144" rx="208" ry="51" />
        <path d="M72 144h416M280 18v210" />
      </g>
      <g className="art-metal">
        <path d="m48 87 104-20 69 41v54l-104 25-69-41Z" />
        <path d="m339 105 105-39 68 23v58l-100 41-73-25Z" />
      </g>
      <g className="art-line">
        <path d="m48 87 69 42 104-21m-104 21v58m222-82 73 27 100-43m-100 43v56" />
        <path d="M158 104c69 1 80 77 122 33 39-41 79-37 118-30m-240 13c45 11 61 50 123 39 59-10 67-50 117-34" />
        <path d="M158 104c36-51 78-38 122-1 41 39 84 26 118 4" />
      </g>
      <g className="art-bright">
        <circle cx="158" cy="104" r="11" /><circle cx="398" cy="107" r="11" />
        <path d="m280 100 28 23-28 24-28-24Z" />
        <circle cx="280" cy="123" r="5" /><circle cx="224" cy="139" r="4" /><circle cx="339" cy="117" r="4" />
      </g>
    </>
  );
}

function ReelPipeline() {
  return (
    <>
      <g className="art-depth">
        <path d="M28 75h504M28 174h504M66 40v174m152-174v174m125-174v174m150-174v174" />
        <path d="M50 155c175 73 295 67 459 0" />
      </g>
      <g className="art-metal">
        <path d="m49 107 111-28 41 29-109 30Z" />
        <path d="m49 107 43 31v43l-43-30Zm43 31 109-30v43l-109 30Z" />
        <path d="M209 75h137v88H209z" />
        <path d="M221 87h113v63H221z" />
        <path d="m367 126 100-26 45 29-103 28Z" />
        <path d="m367 126 42 31v40l-42-28Zm42 31 103-28v39l-103 29Z" />
      </g>
      <g className="art-bright">
        <path d="m263 101 31 18-31 18Z" />
        <path d="M44 195h471m-432-8v16m62-16v16m69-16v16m62-16v16m65-16v16m62-16v16m66-16v16" />
        <path d="m109 149 54-13m-54 24 32-8m289 20 57-15m-57 27 34-9" />
      </g>
      <path className="art-line" d="M168 67c62-44 173-46 237 8m-20-2 20 2-6-13" />
    </>
  );
}

function LearningLayers() {
  return (
    <>
      <g className="art-depth">
        <path d="m108 183 219-83 137 68-218 72Z" />
        <path d="m84 172 220-80 167 74-217 76Z" />
        <circle cx="285" cy="111" r="94" />
      </g>
      <g className="art-metal">
        <path d="m118 124 175-65 133 61-174 64Z" />
        <path d="m118 124 134 60v22l-134-61Zm134 60 174-64v20l-174 66Z" />
        <path d="m124 91 169-59 132 59-172 65Z" />
        <path d="m124 91 129 65v13L124 105Zm129 65 172-65v12l-172 66Z" />
      </g>
      <g className="art-bright">
        <path d="m157 93 58-22m-39 32 89-33m-74 43 83-31m-64 42 48-18" />
        <path d="m285 122 23-9m-5-13 22-9m-4-12 22-9" />
      </g>
      <g className="art-ink">
        <path d="m320 33 131 21v87l-131-21Z" />
        <path className="art-bright" d="m335 58 49 8m-49 5 34 6m-34 14 93 15m-93-3 62 10m9-50 11 12 15-17" />
      </g>
    </>
  );
}

function VocabularyNotebook() {
  return (
    <>
      <g className="art-depth">
        <path d="m44 135 182-106 286 62-179 116Z" />
        <path d="m23 145 199-119m130 192L531 104M125 209l96-57m163-111-65 37" />
      </g>
      <path className="art-metal" d="M57 78q82-38 222 13 121-48 224-21v108q-109-32-224 18-130-48-222-14Z" />
      <path className="art-line" d="M51 90v101q96-32 228 15 114-48 230-18V82M279 91v105" />
      <path className="art-bright" d="m87 94 103 3m-103 17 144 18M87 132l117 15M87 149l76 8m149-50 129-23m-129 44 124-21m-124 43 82-17" />
      <g className="art-ink">
        <path d="m323 62 111-30 27 102-111 30Z" />
        <path className="art-bright" d="m343 78 65-17m-63 29 47-12m-43 31 72-19m-68 33 52-14" />
      </g>
      <path className="art-bright" d="m445 160 71-82 8 7-71 82-13 6Z" />
    </>
  );
}

function TaskbarInstrument() {
  return (
    <>
      <g className="art-depth">
        <path d="M35 69h490m-490 38h490m-490 38h490m-490 38h490" />
        <ellipse cx="278" cy="141" rx="224" ry="49" />
      </g>
      <path className="art-metal" d="M59 135h443l-24 42H83Z" />
      <rect className="art-metal" x="59" y="115" width="443" height="42" rx="20" />
      <path className="art-bright" d="M81 137h28m12 0h28m12 0h13m14 0h13m14 0h28m183 0h27m12 0h16" />
      <path className="art-ink" d="M267 55h147v112H267Z" />
      <path className="art-line" d="M285 95h108m-108 17h108m-108 17h108m-108 17h108" />
      <path className="art-bright" d="M285 76h39m-39 55h14l12-18 15 11 10-29 17 26 12-11h10l9-21h10" />
      <circle className="art-bright" cx="391" cy="76" r="4" />
      <path className="art-line" d="M113 90h63m-63 11h42m298 67h37" />
    </>
  );
}

function OrbitalArtifactScan() {
  const ticks = Array.from({ length: 28 }, (_, index) => {
    const angle = index * Math.PI / 14;
    const inner = 104 + (index % 4 === 0 ? 0 : 7);
    const outer = 113;
    const cx = 346;
    const cy = 126;
    const rx = 1.72;
    const ry = 0.55;
    return {
      x1: cx + Math.cos(angle) * inner * rx,
      y1: cy + Math.sin(angle) * inner * ry,
      x2: cx + Math.cos(angle) * outer * rx,
      y2: cy + Math.sin(angle) * outer * ry,
    };
  });
  return (
    <g className="art-orbit">
      <ellipse cx="346" cy="126" rx="205" ry="67" transform="rotate(-13 346 126)" />
      <ellipse className="art-orbit-dashed" cx="346" cy="126" rx="174" ry="52" transform="rotate(-13 346 126)" />
      <path d="M80 184 505 62M126 204 530 91" />
      {ticks.map((tick) => <line key={`${tick.x1}-${tick.y1}`} {...tick} />)}
      <circle cx="503" cy="78" r="4.4" />
      <circle cx="192" cy="173" r="3.1" />
      <circle cx="418" cy="158" r="2.4" />
    </g>
  );
}

const artifacts = {
  'control-desk': ControlCore,
  duosync: LinkedWorkspaces,
  'reel-desk': ReelPipeline,
  'ielts-tutor': LearningLayers,
  lexinote: VocabularyNotebook,
  'dynamic-taskbar': TaskbarInstrument,
};

export function ProjectArt({ project, featured = false }: { project: ProjectContent; featured?: boolean }) {
  const Artifact = artifacts[project.id];
  const gradient = useId();

  return (
    <figure className="project-visual" data-artifact={project.id}
      style={{ '--project-color': colors[project.id] } as CSSProperties}>
      <svg className="project-art" viewBox="0 0 560 250" aria-hidden="true">
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0.55" y2="1">
            <stop stopColor="currentColor" stopOpacity=".27" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".045" />
          </linearGradient>
        </defs>
        <OrbitalArtifactScan />
        <g className="artifact-echo" aria-hidden="true"><Artifact /></g>
        <g className="artifact-primary" style={{ '--art-fill': `url(#${gradient})` } as CSSProperties}><Artifact /></g>
      </svg>
      {featured && <figcaption className="visual-caption">Mô phỏng hệ thống</figcaption>}
    </figure>
  );
}
