import type { ProjectContent } from './types';

const visualization = {
  vi: 'Mô phỏng cách hoạt động; không phải dữ liệu vận hành thật.',
  en: 'This is a visualization of how the system works, not live operational data.',
};

export const projects: ProjectContent[] = [
  {
    id: 'control-desk',
    order: 1,
    name: 'Control Desk',
    shortName: 'Control Desk',
    role: {
      vi: 'Thiết kế và xây dựng hệ thống điều phối agent cá nhân',
      en: 'Designed and built a personal agent-operations system',
    },
    summary: {
      vi: 'Một trạm điều khiển cho nhiều dự án và agent AI: ca đêm, hàng đợi việc, quota, review, sao lưu và các hành động có xin phép.',
      en: 'A control center for multiple software projects and AI agents: night shifts, work queues, quotas, review, backup awareness and permission-gated actions.',
    },
    detail: {
      vi: 'Control Desk biến nhiều luồng làm việc rời rạc thành một bảng điều phối có trạng thái rõ ràng. Điểm đáng khoe nhất là cách hệ thống giữ con người ở các cổng quyết định thay vì để automation tự ý gây tác động ra ngoài.',
      en: 'Control Desk turns fragmented agent work into one legible operations surface. Its strongest idea is keeping a person at decision gates instead of letting automation produce real-world side effects on its own.',
    },
    technologies: ['TypeScript', 'Node.js', 'SQLite', 'React', 'MCP'],
    material: 'teal',
    room: { x: 0, z: 0, rotationY: 0, scale: 1 },
    machine: [
      {
        id: 'scan',
        title: { vi: 'Quét trạng thái', en: 'Scan state' },
        body: {
          vi: 'Daemon đọc dự án, agent, hạn mức và cảnh báo sao lưu để tạo một bức tranh vận hành chung.',
          en: 'The daemon reads projects, agents, quotas and backup warnings into one operational picture.',
        },
        input: { vi: 'Dự án + phiên agent', en: 'Projects + agent sessions' },
        output: { vi: 'Trạng thái hợp nhất', en: 'Unified state' },
      },
      {
        id: 'queue',
        title: { vi: 'Xếp việc vào ca', en: 'Queue work into a shift' },
        body: {
          vi: 'Việc được đánh mã, giới hạn số lượng và đi qua kiểm tra trước ca thay vì chạy tùy hứng.',
          en: 'Jobs are numbered, capped and pass pre-shift checks instead of starting impulsively.',
        },
        input: { vi: 'Yêu cầu mới', en: 'New request' },
        output: { vi: 'Hàng đợi có ưu tiên', en: 'Prioritized queue' },
      },
      {
        id: 'review',
        title: { vi: 'Cổng duyệt có kiểm soát', en: 'Controlled review gate' },
        body: {
          vi: 'Merge, gửi tin hay hành động ra ngoài phải qua quyết định và nhật ký rõ ràng.',
          en: 'Merges, messages and external effects pass through explicit decisions and audit trails.',
        },
        input: { vi: 'Kết quả worker', en: 'Worker result' },
        output: { vi: 'Quyết định an toàn', en: 'Safe decision' },
      },
    ],
    visualizationNote: visualization,
    visualAsset: {
      src: 'assets/project-captures/control-desk.webp',
      width: 1440,
      height: 900,
      alt: { vi: 'Giao diện Control Desk thật với dữ liệu mẫu', en: 'Real Control Desk interface with demo data' },
      caption: { vi: 'Giao diện thật · dữ liệu an toàn', en: 'Real interface · safe data' },
    },
    links: [],
  },
  {
    id: 'duosync',
    order: 2,
    name: 'DuoSync',
    shortName: 'DuoSync',
    role: {
      vi: 'Xây dựng không gian làm việc hai người với AI',
      en: 'Built a two-person AI-assisted project workspace',
    },
    summary: {
      vi: 'Một nơi để hai người trao đổi, giao việc cho AI và theo dõi dự án từ yêu cầu của khách đến PRD, demo, báo giá và bàn giao.',
      en: 'A workspace where two people communicate, delegate work to AI and track a project from client request through PRD, demo, quote and handoff.',
    },
    detail: {
      vi: 'DuoSync đáng chú ý vì không coi chat là nơi chôn ngữ cảnh. Các mốc quan trọng như PRD, demo và bàn giao được mở lại như những vật thể có vòng đời riêng.',
      en: 'DuoSync is notable because chat is not treated as a graveyard for context. Important milestones such as PRDs, demos and handoffs reopen as objects with their own lifecycle.',
    },
    technologies: ['Next.js', 'React', 'TypeScript', 'AI agents', 'Tailscale'],
    material: 'moss',
    room: { x: 3.8, z: -1.4, rotationY: -0.35, scale: 0.95 },
    machine: [
      {
        id: 'brief',
        title: { vi: 'Nhận yêu cầu', en: 'Capture the brief' },
        body: {
          vi: 'Yêu cầu của khách bắt đầu trong chat, sau đó được chuẩn hóa thành bối cảnh và việc cần làm.',
          en: 'A client request starts in chat, then becomes structured context and actionable work.',
        },
        input: { vi: 'Tin nhắn khách', en: 'Client message' },
        output: { vi: 'Bối cảnh rõ ràng', en: 'Clear context' },
      },
      {
        id: 'delegate',
        title: { vi: 'Giao cho AI', en: 'Delegate to AI' },
        body: {
          vi: 'AI nhận việc theo mạch dự án, tạo PRD, demo hoặc báo cáo thay vì trả lời rời rạc.',
          en: 'AI receives work inside the project thread, producing PRDs, demos or reports instead of loose answers.',
        },
        input: { vi: 'Việc có ngữ cảnh', en: 'Contextual task' },
        output: { vi: 'Mốc mở lại được', en: 'Reopenable milestone' },
      },
      {
        id: 'handoff',
        title: { vi: 'Theo dõi đến bàn giao', en: 'Track through handoff' },
        body: {
          vi: 'PRD, demo, báo giá và bàn giao nằm cùng một dòng tiến trình để hai người biết đang ở đâu.',
          en: 'PRD, demo, quote and handoff live in one progression so both people know where the project stands.',
        },
        input: { vi: 'Kết quả AI', en: 'AI output' },
        output: { vi: 'Dự án bàn giao', en: 'Handoff-ready project' },
      },
    ],
    visualizationNote: visualization,
    visualAsset: {
      src: 'assets/project-captures/duosync.webp',
      width: 1280,
      height: 950,
      alt: { vi: 'Giao diện DuoSync thật trong kịch bản fixture an toàn', en: 'Real DuoSync interface in a safe fixture scenario' },
      caption: { vi: 'Giao diện thật · dữ liệu an toàn', en: 'Real interface · safe data' },
    },
    links: [],
  },
  {
    id: 'reel-desk',
    order: 3,
    name: 'Reel Desk',
    shortName: 'Reel Desk',
    role: {
      vi: 'Xây dựng xưởng video ngắn tự động có cổng duyệt',
      en: 'Built an automated short-video factory with approval gates',
    },
    summary: {
      vi: 'App quản lý sản xuất và phân phối video ngắn cho hai kênh: kịch bản AI, kiểm chứng nguồn, giọng đọc, dựng video, QA, duyệt và đăng.',
      en: 'An app for producing and distributing short videos across two channels: AI scripting, source verification, voice, rendering, QA, approval and publishing.',
    },
    detail: {
      vi: 'Điểm mạnh của Reel Desk là pipeline có trạng thái và cổng kiểm soát: video không nhảy cóc qua các bước, bản đã duyệt bị vô hiệu khi render lại, và việc đăng công khai không bị biến thành một nút bấm hời hợt.',
      en: 'Reel Desk stands out for its stateful pipeline and control gates: videos do not skip steps, approvals are invalidated when a render changes, and public publishing is not reduced to a careless button.',
    },
    technologies: ['Python', 'React', 'FFmpeg', 'YouTube API', 'TikTok API'],
    material: 'clay',
    room: { x: -3.8, z: -1.4, rotationY: 0.35, scale: 0.95 },
    machine: [
      {
        id: 'script',
        title: { vi: 'Tạo kịch bản', en: 'Create the script' },
        body: {
          vi: 'Chủ đề được biến thành kịch bản ngắn, có cấu trúc và kiểm chứng dữ kiện trước khi dựng.',
          en: 'A topic becomes a short structured script, with factual verification before rendering.',
        },
        input: { vi: 'Chủ đề', en: 'Topic' },
        output: { vi: 'Kịch bản đã kiểm', en: 'Verified script' },
      },
      {
        id: 'render',
        title: { vi: 'Dựng và đo chất lượng', en: 'Render and measure quality' },
        body: {
          vi: 'Giọng đọc, hình ảnh và phụ đề được dựng thành video dọc rồi qua các phép đo kỹ thuật.',
          en: 'Voice, visuals and subtitles become a vertical video that passes technical quality measurements.',
        },
        input: { vi: 'Kịch bản + assets', en: 'Script + assets' },
        output: { vi: 'Video qua QA', en: 'Video that passes QA' },
      },
      {
        id: 'publish',
        title: { vi: 'Duyệt rồi mới đăng', en: 'Approve before publishing' },
        body: {
          vi: 'Bản đạt chuẩn được đóng dấu, chờ duyệt và chỉ sau đó mới đi tới bước đăng theo quyền của kênh.',
          en: 'A passing cut is fingerprinted, waits for approval and only then proceeds toward publishing within channel permissions.',
        },
        input: { vi: 'Video qua QA', en: 'Video that passes QA' },
        output: { vi: 'Lịch/đăng có kiểm soát', en: 'Controlled publishing' },
      },
    ],
    visualizationNote: visualization,
    visualAsset: {
      src: 'assets/project-captures/reel-desk.webp',
      width: 1440,
      height: 900,
      alt: { vi: 'Giao diện Reel Desk thật với hàng chờ video mẫu an toàn', en: 'Real Reel Desk interface with a safe sample video queue' },
      caption: { vi: 'Giao diện thật · dữ liệu mẫu an toàn', en: 'Real interface · safe sample data' },
    },
    links: [],
  },
  {
    id: 'ielts-tutor',
    order: 4,
    name: 'IELTS Tutor',
    shortName: 'IELTS Tutor',
    role: {
      vi: 'Xây dựng môi trường tự học IELTS tương tác',
      en: 'Built an interactive IELTS self-study workspace',
    },
    summary: {
      vi: 'Một workspace cho Academic Reading, Writing, Listening, Speaking và vocabulary, tập trung vào phiên luyện có hướng dẫn thay vì kho bài rời rạc.',
      en: 'A workspace for Academic Reading, Writing, Listening, Speaking and vocabulary, focused on guided practice rather than a loose library of exercises.',
    },
    detail: {
      vi: 'IELTS Tutor thú vị ở cách nối các kỹ năng: bài đọc sinh ra từ vựng, writing có phản hồi, speaking/listening có phiên luyện và review để người học biết mình vừa luyện cái gì.',
      en: 'IELTS Tutor is interesting because skills connect: passages generate vocabulary, writing receives feedback, and speaking/listening sessions end in review so learners know what they just practised.',
    },
    technologies: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'],
    material: 'blue',
    room: { x: 3.6, z: 2.8, rotationY: -0.7, scale: 0.9 },
    machine: [
      {
        id: 'passage',
        title: { vi: 'Mở bài luyện', en: 'Open a practice piece' },
        body: {
          vi: 'Người học bắt đầu từ passage, chủ đề speaking/listening hoặc bài writing phù hợp.',
          en: 'The learner starts from a passage, speaking/listening topic or writing task.',
        },
        input: { vi: 'Mục tiêu luyện', en: 'Practice goal' },
        output: { vi: 'Phiên phù hợp', en: 'Matched session' },
      },
      {
        id: 'practice',
        title: { vi: 'Luyện có dẫn', en: 'Guided practice' },
        body: {
          vi: 'Câu hỏi, gợi ý, cue card, recording hoặc phân tích câu giúp phiên luyện có nhịp rõ.',
          en: 'Questions, hints, cue cards, recordings and sentence analysis give the session a clear rhythm.',
        },
        input: { vi: 'Phiên luyện', en: 'Practice session' },
        output: { vi: 'Câu trả lời/bài làm', en: 'Completed attempt' },
      },
      {
        id: 'review',
        title: { vi: 'Lưu thành vốn học', en: 'Turn practice into knowledge' },
        body: {
          vi: 'Từ vựng, lỗi và phản hồi được giữ lại để quay vào các phiên recall hoặc review sau.',
          en: 'Vocabulary, mistakes and feedback are retained for recall sessions and later review.',
        },
        input: { vi: 'Bài làm', en: 'Attempt' },
        output: { vi: 'Từ vựng + review', en: 'Vocabulary + review' },
      },
    ],
    visualizationNote: visualization,
    visualAsset: {
      src: 'assets/project-captures/ielts-tutor.webp',
      width: 1440,
      height: 900,
      alt: { vi: 'Giao diện IELTS Tutor thật với nội dung học tập công khai', en: 'Real IELTS Tutor interface with public learning content' },
      caption: { vi: 'Giao diện thật · dữ liệu an toàn', en: 'Real interface · safe data' },
    },
    links: [],
  },
  {
    id: 'lexinote',
    order: 5,
    name: 'LexiNote',
    shortName: 'LexiNote',
    role: {
      vi: 'Xây dựng app ghi chú và học từ vựng desktop',
      en: 'Built a desktop notes and vocabulary-learning app',
    },
    summary: {
      vi: 'App ghi chú Markdown cho desktop, kèm bắt từ vựng khi đọc, tra nghĩa, phát âm, ví dụ, SRS và xuất dữ liệu.',
      en: 'A desktop Markdown notes app with vocabulary capture while reading, dictionary lookup, pronunciation, examples, SRS review and export.',
    },
    detail: {
      vi: 'LexiNote có cảm giác rất “cá nhân”: dữ liệu nằm trên máy người dùng, ghi chú là file Markdown thật, và việc học từ xuất hiện đúng lúc đang đọc thay vì bắt người dùng chuyển sang app khác.',
      en: 'LexiNote feels personal: data stays on the user’s machine, notes are real Markdown files, and vocabulary learning appears while reading instead of pushing the learner into another app.',
    },
    technologies: ['Electron', 'React', 'TypeScript', 'Markdown/JSON', 'TTS'],
    material: 'amber',
    room: { x: -3.6, z: 2.8, rotationY: 0.7, scale: 0.9 },
    machine: [
      {
        id: 'capture',
        title: { vi: 'Bắt từ đang đọc', en: 'Capture words while reading' },
        body: {
          vi: 'Popup hoặc phím tắt giúp lưu từ cùng câu ngữ cảnh ngay trong lúc đọc.',
          en: 'A popup or shortcut saves a word with its sentence context while reading.',
        },
        input: { vi: 'Từ trong ngữ cảnh', en: 'Word in context' },
        output: { vi: 'Thẻ từ mới', en: 'New vocabulary card' },
      },
      {
        id: 'enrich',
        title: { vi: 'Làm giàu nghĩa', en: 'Enrich the meaning' },
        body: {
          vi: 'Từ điển, IPA, collocation, ví dụ và âm thanh giúp thẻ từ không chỉ là nghĩa một dòng.',
          en: 'Dictionary data, IPA, collocations, examples and audio make each card more than a one-line translation.',
        },
        input: { vi: 'Thẻ từ', en: 'Vocabulary card' },
        output: { vi: 'Thẻ đủ ngữ cảnh', en: 'Context-rich card' },
      },
      {
        id: 'srs',
        title: { vi: 'Ôn theo nhịp nhớ', en: 'Review with memory spacing' },
        body: {
          vi: 'SRS sắp lại thẻ đúng lúc, còn ghi chú Markdown vẫn là file người dùng sở hữu.',
          en: 'SRS schedules cards at the right time while Markdown notes remain user-owned files.',
        },
        input: { vi: 'Lịch sử ôn', en: 'Review history' },
        output: { vi: 'Phiên ôn đúng lúc', en: 'Well-timed review session' },
      },
    ],
    visualizationNote: visualization,
    visualAsset: {
      src: 'assets/project-captures/lexinote.webp',
      width: 1440,
      height: 900,
      alt: { vi: 'Giao diện LexiNote thật với ghi chú và thẻ từ vựng mẫu', en: 'Real LexiNote interface with sample notes and vocabulary cards' },
      caption: { vi: 'Giao diện thật · dữ liệu mẫu an toàn', en: 'Real interface · safe sample data' },
    },
    links: [],
  },
  {
    id: 'dynamic-taskbar',
    order: 6,
    name: 'Dynamic Taskbar',
    shortName: 'Dynamic Taskbar',
    role: {
      vi: 'Thiết kế thanh hệ thống động cho Omarchy',
      en: 'Designed a dynamic system bar for Omarchy',
    },
    summary: {
      vi: 'Một thanh trạng thái Linux/Omarchy: CPU, GPU, RAM, SSD ở một bên, vùng trung tâm đổi theo ngữ cảnh như nhạc, pin, âm lượng hoặc hẹn giờ.',
      en: 'A Linux/Omarchy status bar: CPU, GPU, RAM and SSD on one side, with a center zone that changes contextually for music, battery, volume or timers.',
    },
    detail: {
      vi: 'Dynamic Taskbar là bài toán tinh gọn của interface: mọi thứ phải đọc được trong một cái liếc, cập nhật nhẹ, và không đánh mất các widget cũ khi sắp xếp lại không gian.',
      en: 'Dynamic Taskbar is an exercise in interface compression: everything must read at a glance, update cheaply, and avoid losing existing widgets while reorganizing the bar.',
    },
    technologies: ['Quickshell', 'QML', 'Wayland', 'Omarchy'],
    material: 'graphite',
    room: { x: 0, z: 4.7, rotationY: Math.PI, scale: 0.92 },
    machine: [
      {
        id: 'sense',
        title: { vi: 'Đọc tín hiệu máy', en: 'Read machine signals' },
        body: {
          vi: 'Các chỉ số CPU, GPU, RAM, SSD và pin được cập nhật theo chu kỳ nhẹ.',
          en: 'CPU, GPU, RAM, SSD and battery signals update on a lightweight cadence.',
        },
        input: { vi: 'Tín hiệu hệ thống', en: 'System signals' },
        output: { vi: 'Số liệu liếc là hiểu', en: 'Glanceable metrics' },
      },
      {
        id: 'context',
        title: { vi: 'Đổi theo ngữ cảnh', en: 'Change with context' },
        body: {
          vi: 'Vùng trung tâm chọn trạng thái quan trọng nhất: nhạc, âm lượng, sạc, timer hoặc không làm phiền.',
          en: 'The center zone selects the most important state: music, volume, charging, timer or do-not-disturb.',
        },
        input: { vi: 'Trạng thái tạm thời', en: 'Transient state' },
        output: { vi: 'Đảo thông tin đúng lúc', en: 'Timely information island' },
      },
      {
        id: 'theme',
        title: { vi: 'Theo theme hệ thống', en: 'Follow the system theme' },
        body: {
          vi: 'Bar đi theo theme Omarchy và giữ widget cũ trong ngăn phù hợp thay vì xóa chức năng.',
          en: 'The bar follows the Omarchy theme and preserves old widgets in suitable places instead of removing functionality.',
        },
        input: { vi: 'Theme + hành động người dùng', en: 'Theme + user action' },
        output: { vi: 'Thanh hợp nhất', en: 'Integrated bar' },
      },
    ],
    visualizationNote: visualization,
    links: [],
  },
];

export const projectsById = Object.fromEntries(projects.map((project) => [project.id, project])) as Record<
  ProjectContent['id'],
  ProjectContent
>;
