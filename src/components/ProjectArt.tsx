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
  'ielts-tutor': {
    route: text('tutor / luyện đọc', 'tutor / reading practice'),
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
  'dynamic-taskbar': {
    route: text('taskbar / ngữ cảnh', 'taskbar / context'),
    title: text('Thanh tác vụ', 'Taskbar'),
    tabs: [text('Môi trường', 'Environment'), text('Cấu hình', 'Configuration'), text('Chủ đề', 'Theme')],
    metric: text('Cấu hình', 'Configuration'),
    rows: [
      text('Cửa sổ hiện tại', 'Current window'),
      text('Không gian làm việc', 'Workspace'),
      text('Chủ đề theo ngữ cảnh', 'Contextual theme'),
    ],
    status: [text('Đã nhận', 'Detected'), text('Đã khớp', 'Matched'), text('Đang áp dụng', 'Applying')],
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
  if (project.id === 'dynamic-taskbar') {
    return <div className="artifact-preview artifact-preview--taskbar">
      <div className="taskbar-desktop-glow" aria-hidden="true" />
      <div className="taskbar-strip" aria-hidden="true">
        <div className="taskbar-pill taskbar-stats">
          <span><b>CPU</b> 42° <small>18%</small></span>
          <span><b>GPU</b> 39° <small>11%</small></span>
          <span><b>RAM</b> 3.8/7.7 <small>49%</small></span>
          <span><b>SSD</b> 182/476 <small>38%</small></span>
        </div>
        <div className="taskbar-island">
          <i className="taskbar-media-dot" />
          <strong>21:48</strong>
          <span>Working 2</span>
        </div>
        <div className="taskbar-pill taskbar-status">
          <span className="taskbar-workspaces"><b>1</b><i>2</i><i>3</i><i>4</i><i>5</i></span>
          <span className="taskbar-icons">
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6.5c3.6-3.2 8.4-3.2 12 0M4.5 9c2.1-1.8 4.9-1.8 7 0M8 11.7h.01" /></svg>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11.8 9.8A4.8 4.8 0 0 1 6.2 4.2 4.8 4.8 0 1 0 11.8 9.8Z" /></svg>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8.8 1.8 4 8.7h3.2l-.8 5.5L11.2 7H8l.8-5.2Z" /></svg>
          </span>
          <span className="taskbar-battery">84%</span>
          <span className="taskbar-date">laptop · 07/12</span>
        </div>
      </div>
      <div className="taskbar-menu" aria-hidden="true">
        <div><span>CPU</span><svg viewBox="0 0 96 24" preserveAspectRatio="none"><path d="M0 18 10 16 20 17 30 11 40 14 50 8 60 12 70 7 80 10 96 5" /></svg></div>
        <div><span>RAM</span><svg viewBox="0 0 96 24" preserveAspectRatio="none"><path d="M0 15 12 14 24 15 36 12 48 13 60 10 72 11 84 9 96 8" /></svg></div>
        <div><span>Agents</span><strong>2 running · 1 waiting</strong></div>
      </div>
    </div>;
  }
  if (project.id === 'ielts-tutor' || project.id === 'lexinote') {
    return <div className="artifact-preview artifact-preview--reading">
      <span>{project.id === 'ielts-tutor' ? 'READING / 01' : 'REVIEW / 01'}</span>
      <b>{project.id === 'ielts-tutor' ? localized(text('Đọc trong ngữ cảnh', 'Read in context'), language) : 'assemble'}</b>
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
      <div className="artifact-window" aria-hidden="true">
        <div className="artifact-chrome">
          <span className="artifact-lights"><i /><i /><i /></span>
          <span className="artifact-address">{localized(ui.route, language)}</span>
          <span className="artifact-window-indicator">{project.visualAsset ? 'REAL' : 'SIM'}</span>
        </div>
        <div className="artifact-workspace">
          <div className="artifact-rail">{ui.tabs.map((tab) => <span key={tab.en}>{localized(tab, language)}</span>)}</div>
          <div className="artifact-content">
            <strong className="artifact-heading">{localized(ui.title, language)}</strong>
            {project.visualAsset ? (
              <div className="artifact-realshot">
                <img src={project.visualAsset.src} width={project.visualAsset.width} height={project.visualAsset.height}
                  alt={localized(project.visualAsset.alt, language)} loading="lazy" decoding="async" />
                <span className="artifact-realshot__scan" aria-hidden="true" />
                <span className="artifact-realshot__glint" aria-hidden="true" />
                <span className="artifact-realshot__badge film-mono">{project.visualAsset.caption[language]}</span>
              </div>
            ) : <ArtifactPanel project={project} language={language} />}
            <div className="artifact-rows">
              {ui.rows.map((row, index) => <div key={row.en}><span>{localized(row, language)}</span><small>{localized(ui.status[index], language)}</small></div>)}
            </div>
          </div>
        </div>
      </div>
      {featured && <figcaption className="visual-caption">{project.visualAsset ? localized(project.visualAsset.caption, language) : copy.common.systemSimulation}</figcaption>}
    </figure>
  );
}
