import type { CSSProperties } from 'react';
import { useLanguage } from '../content/language';
import type { Language } from '../content/language';
import type { LocalizedText, ProjectContent, ProjectId } from '../content/types';

interface ArtifactInterfaceText {
  route: LocalizedText;
  title: LocalizedText;
  tabs: LocalizedText[];
  metric: LocalizedText;
  rows: LocalizedText[];
  status: LocalizedText[];
}

function text(vi: string, en: string): LocalizedText {
  return { vi, en };
}

export const artifactInterfaceCopy = {
  'control-desk': {
    route: text('control / ca làm việc', 'control / shift'),
    title: text('Bàn điều phối', 'Operations desk'),
    tabs: [text('Tổng quan', 'Overview'), text('Hàng đợi', 'Queue'), text('Cổng duyệt', 'Review gate')],
    metric: text('Việc chờ duyệt', 'Pending approvals'),
    rows: [
      text('Đọc trạng thái dự án', 'Read project state'),
      text('Kiểm tra bản dựng', 'Check the build'),
      text('Duyệt bàn giao', 'Approve handoff'),
    ],
    status: [text('Đã quét', 'Scanned'), text('Đang chạy', 'Running'), text('Cần duyệt', 'Needs review')],
  },
  duosync: {
    route: text('duosync / phiên làm việc', 'duosync / work session'),
    title: text('Đồng bộ phiên', 'Session sync'),
    tabs: [text('Phiên', 'Session'), text('Worker', 'Worker'), text('Bàn giao', 'Handoff')],
    metric: text('Nhánh đang làm', 'Active branches'),
    rows: [
      text('Chốt yêu cầu', 'Lock the brief'),
      text('Chuyển việc cho worker', 'Delegate to worker'),
      text('Nhận kết quả', 'Receive the result'),
    ],
    status: [text('Đã nhận', 'Received'), text('Đang chạy', 'Running'), text('Chờ đối chiếu', 'Awaiting check')],
  },
  'reel-desk': {
    route: text('reel / dựng video', 'reel / edit video'),
    title: text('Bàn dựng video', 'Video edit desk'),
    tabs: [text('Kịch bản', 'Script'), text('Timeline', 'Timeline'), text('Xuất bản', 'Publish')],
    metric: text('Cảnh trong bản dựng', 'Scenes in cut'),
    rows: [text('Mở đầu', 'Opening'), text('Lời dẫn', 'Narration'), text('Khung kết', 'Closing frame')],
    status: [text('00:00', '00:00'), text('00:04', '00:04'), text('00:12', '00:12')],
  },
  'tern': {
    route: text('tern / luyện đọc', 'tern / reading practice'),
    title: text('Bài luyện đọc', 'Reading practice'),
    tabs: [text('Bài đọc', 'Passage'), text('Câu hỏi', 'Questions'), text('Ôn tập', 'Review')],
    metric: text('Câu đã ôn', 'Reviewed answers'),
    rows: [
      text('Đọc đoạn văn', 'Read the passage'),
      text('Kiểm tra đáp án', 'Check the answer'),
      text('Xem lại lý do', 'Review the reason'),
    ],
    status: [text('Bài 01', 'Passage 01'), text('Câu 02', 'Question 02'), text('Ôn tập', 'Review')],
  },
  lexinote: {
    route: text('lexinote / từ vựng', 'lexinote / vocabulary'),
    title: text('Sổ từ vựng', 'Vocabulary notebook'),
    tabs: [text('Đã lưu', 'Saved'), text('Ngữ cảnh', 'Context'), text('Lịch ôn', 'Review schedule')],
    metric: text('Thẻ cần ôn', 'Cards due'),
    rows: [text('assemble', 'assemble'), text('resolve', 'resolve'), text('handoff', 'handoff')],
    status: [text('Mới', 'New'), text('Đang học', 'Learning'), text('Ôn lại', 'Review')],
  },
  'paintcode-finder': {
    route: text('paintcode / tra mã', 'paintcode / lookup'),
    title: text('Tra mã sơn OEM', 'OEM paint lookup'),
    tabs: [text('Tra mã', 'Lookup'), text('Kết quả', 'Result'), text('Credit', 'Credit')],
    metric: text('Mã sơn OEM', 'OEM paint code'),
    rows: [
      text('Nhập VRM hoặc VIN', 'Enter VRM or VIN'),
      text('Xác minh xe và credit', 'Verify vehicle and credit'),
      text('Nhận mã sơn OEM', 'Receive OEM paint code'),
    ],
    status: [text('Đã nhận', 'Received'), text('Đã kiểm tra', 'Checked'), text('Sẵn sàng pha', 'Ready to mix')],
  },
} satisfies Record<ProjectId, ArtifactInterfaceText>;

function localized(item: LocalizedText, language: Language) {
  return item[language];
}

function ArtifactPanel({ project, language }: { project: ProjectContent; language: Language }) {
  const ui = artifactInterfaceCopy[project.id];
  if (project.id === 'reel-desk') {
    return <div className="artifact-preview artifact-preview--reel">
      <div className="artifact-slate"><span>REEL / 01</span><i /></div>
      <div className="artifact-timeline"><i /><i /><i /></div>
    </div>;
  }
  if (project.id === 'tern' || project.id === 'lexinote') {
    return <div className="artifact-preview artifact-preview--reading">
      <span>{project.id === 'tern' ? 'READING / 01' : 'REVIEW / 01'}</span>
      <b>{project.id === 'tern' ? localized(text('Đọc trong ngữ cảnh', 'Read in context'), language) : 'assemble'}</b>
      <i /><i /><i />
    </div>;
  }
  return <div className="artifact-preview artifact-preview--instrument">
    <span>{localized(ui.metric, language)}</span>
    <svg viewBox="0 0 180 62" preserveAspectRatio="none">
      <path d="M0 17H180M0 33H180M0 49H180" className="artifact-grid-lines" />
      {project.id === 'control-desk' ? (
        <path d="M0 49 24 46 42 50 66 34 90 38 115 24 139 31 158 12 180 18" className="artifact-plot" />
      ) : (
        <g className="artifact-plot">
          <path d="M8 20H54L78 38H126L170 20M8 49H54L78 38" />
          <circle cx="54" cy="20" r="4" /><circle cx="78" cy="38" r="4" /><circle cx="126" cy="38" r="4" />
        </g>
      )}
    </svg>
  </div>;
}

export function ProjectArt({ project, featured = false }: { project: ProjectContent; featured?: boolean }) {
  const { language, copy } = useLanguage();
  const ui = artifactInterfaceCopy[project.id];
  return (
    <figure className="project-visual aurora-artifact" data-artifact={project.id} data-tilt data-sheen>
      <div className="artifact-float">
        <div className="artifact-window" aria-hidden="true"
          style={project.visualAsset ? { '--capture-aspect': `${project.visualAsset.width} / ${project.visualAsset.height}` } as CSSProperties : undefined}>
          {project.visualAsset ? (
            <div className="artifact-realshot">
              <img src={project.visualAsset.src} width={project.visualAsset.width} height={project.visualAsset.height}
                alt={localized(project.visualAsset.alt, language)} loading="lazy" decoding="async" />
              <span className="artifact-realshot__scan" aria-hidden="true" />
              <span className="artifact-realshot__glint" aria-hidden="true" />
            </div>
          ) : <ArtifactPanel project={project} language={language} />}
          <span className="artifact-caustics" aria-hidden="true" />
          <div className="artifact-chrome">
            <span className="artifact-lights"><i /><i /><i /></span>
            <span className="artifact-address">{localized(ui.route, language)}</span>
            <span className="artifact-window-indicator">{project.visualAsset ? 'REAL' : 'SIM'}</span>
          </div>
          <div className="artifact-workspace">
            <div className="artifact-rail">{ui.tabs.map((tab) => <span key={tab.en}>{localized(tab, language)}</span>)}</div>
            <div className="artifact-content">
              <strong className="artifact-heading">{localized(ui.title, language)}</strong>
              <div className="artifact-rows">
                {ui.rows.map((row, index) => <div key={row.en}><span>{localized(row, language)}</span><small>{localized(ui.status[index], language)}</small></div>)}
              </div>
            </div>
          </div>
        </div>
        {featured && <figcaption className="visual-caption"><span>{project.visualAsset ? `${project.shortName} / capture` : copy.common.systemSimulation}</span>{project.visualAsset && <span className="visual-caption__privacy">{project.visualAsset.caption[language]}</span>}</figcaption>}
      </div>
    </figure>
  );
}
