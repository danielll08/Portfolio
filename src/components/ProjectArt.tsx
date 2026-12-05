import type { ProjectContent, ProjectId } from '../content/types';

const interfaces = {
  'control-desk': {
    route: 'control / ca làm việc', title: 'Bàn điều phối', tabs: ['Tổng quan', 'Hàng đợi', 'Cổng duyệt'],
    metric: 'Việc chờ duyệt', rows: ['Đọc trạng thái dự án', 'Kiểm tra bản dựng', 'Duyệt bàn giao'],
    status: ['Đã quét', 'Đang chạy', 'Cần duyệt'],
  },
  duosync: {
    route: 'duosync / phiên làm việc', title: 'Đồng bộ phiên', tabs: ['Phiên', 'Worker', 'Bàn giao'],
    metric: 'Nhánh đang làm', rows: ['Chốt yêu cầu', 'Chuyển việc cho worker', 'Nhận kết quả'],
    status: ['Đã nhận', 'Đang chạy', 'Chờ đối chiếu'],
  },
  'reel-desk': {
    route: 'reel / dựng video', title: 'Bàn dựng video', tabs: ['Kịch bản', 'Timeline', 'Xuất bản'],
    metric: 'Cảnh trong bản dựng', rows: ['Mở đầu', 'Lời dẫn', 'Khung kết'],
    status: ['00:00', '00:04', '00:12'],
  },
  'ielts-tutor': {
    route: 'tutor / luyện đọc', title: 'Bài luyện đọc', tabs: ['Bài đọc', 'Câu hỏi', 'Ôn tập'],
    metric: 'Câu đã ôn', rows: ['Đọc đoạn văn', 'Kiểm tra đáp án', 'Xem lại lý do'],
    status: ['Bài 01', 'Câu 02', 'Ôn tập'],
  },
  lexinote: {
    route: 'lexinote / từ vựng', title: 'Sổ từ vựng', tabs: ['Đã lưu', 'Ngữ cảnh', 'Lịch ôn'],
    metric: 'Thẻ cần ôn', rows: ['assemble', 'resolve', 'handoff'],
    status: ['Mới', 'Đang học', 'Ôn lại'],
  },
  'dynamic-taskbar': {
    route: 'taskbar / ngữ cảnh', title: 'Thanh tác vụ', tabs: ['Môi trường', 'Cấu hình', 'Chủ đề'],
    metric: 'Cấu hình', rows: ['Cửa sổ hiện tại', 'Không gian làm việc', 'Chủ đề theo ngữ cảnh'],
    status: ['Đã nhận', 'Đã khớp', 'Đang áp dụng'],
  },
} satisfies Record<ProjectId, { route: string; title: string; tabs: string[]; metric: string; rows: string[]; status: string[] }>;

function ArtifactPanel({ project }: { project: ProjectContent }) {
  const ui = interfaces[project.id];
  if (project.id === 'reel-desk') {
    return <div className="artifact-preview artifact-preview--reel">
      <div className="artifact-slate"><span>REEL / 01</span><i /></div>
      <div className="artifact-timeline"><i /><i /><i /></div>
    </div>;
  }
  if (project.id === 'ielts-tutor' || project.id === 'lexinote') {
    return <div className="artifact-preview artifact-preview--reading">
      <span>{project.id === 'ielts-tutor' ? 'READING / 01' : 'REVIEW / 01'}</span>
      <b>{project.id === 'ielts-tutor' ? 'Read in context' : 'assemble'}</b>
      <i /><i /><i />
    </div>;
  }
  return <div className="artifact-preview artifact-preview--instrument">
    <span>{ui.metric}</span>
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
  const ui = interfaces[project.id];
  return (
    <figure className="project-visual aurora-artifact" data-artifact={project.id}>
      <div className="artifact-window" aria-hidden="true">
        <div className="artifact-chrome">
          <span className="artifact-lights"><i /><i /><i /></span>
          <span className="artifact-address">{ui.route}</span>
          <span className="artifact-window-indicator">SIM</span>
        </div>
        <div className="artifact-workspace">
          <div className="artifact-rail">{ui.tabs.map((tab) => <span key={tab}>{tab}</span>)}</div>
          <div className="artifact-content">
            <strong className="artifact-heading">{ui.title}</strong>
            <ArtifactPanel project={project} />
            <div className="artifact-rows">
              {ui.rows.map((row, index) => <div key={row}><span>{row}</span><small>{ui.status[index]}</small></div>)}
            </div>
          </div>
        </div>
      </div>
      {featured && <figcaption className="visual-caption">Mô phỏng hệ thống</figcaption>}
    </figure>
  );
}
