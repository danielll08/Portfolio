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
      vi: 'Thiết kế buồng điều phối cho agent AI và việc thật',
      en: 'Designed an operations bridge for AI agents and real work',
    },
    hook: {
      vi: 'Một buồng lái cho agent chạy đêm — nhanh ở phần lặp lại, chậm lại đúng cổng cần con người.',
      en: 'A night-shift control room for AI agents — fast at repetition, careful where a human decision matters.',
    },
    summary: {
      vi: 'Control Desk gom dự án, phiên agent, quota và sao lưu vào một buồng lái đêm: máy chạy theo ca, còn merge, gửi tin hay hành động ra ngoài vẫn phải dừng trước người duyệt.',
      en: 'Control Desk gathers projects, agent sessions, quotas and backups into a night-shift control room: machines run in shifts, while merges, messages and external actions still stop at a human gate.',
    },
    detail: {
      vi: 'Điều tôi giữ lại sau khi xây nó là một niềm tin: automation đáng tin không phải automation làm nhiều nhất, mà là hệ thống biết dừng đúng lúc. Mỗi ca việc đều có hàng đợi, trạng thái và nhật ký để người đọc hiểu chuyện gì vừa xảy ra.',
      en: 'The belief it leaves me with is simple: trustworthy automation is not the automation that does the most, but the system that knows when to stop. Every shift has a queue, state and audit trail so a person can understand what just happened.',
    },
    technologies: ['TypeScript', 'Node.js', 'SQLite', 'React', 'MCP'],
    material: 'teal',
    room: { x: 0, z: 0, rotationY: 0, scale: 1 },
    machine: [
      {
        id: 'scan',
        title: { vi: 'Nghe nhịp hệ thống', en: 'Listen for system state' },
        body: {
          vi: 'Daemon đọc dự án, phiên agent, hạn mức và cảnh báo sao lưu như nghe nhịp tim của một buồng máy đang thức.',
          en: 'The daemon reads projects, agent sessions, quotas and backup warnings like listening to the heartbeat of a machine room that is still awake.',
        },
        input: { vi: 'Dự án + phiên agent', en: 'Projects + agent sessions' },
        output: { vi: 'Trạng thái hợp nhất', en: 'Unified state' },
      },
      {
        id: 'queue',
        title: { vi: 'Xếp việc thành ca', en: 'Shape work into a shift' },
        body: {
          vi: 'Mỗi việc có số hiệu, giới hạn và kiểm tra trước ca; không có “chạy đại” lúc nửa đêm.',
          en: 'Every job receives a number, a cap and a pre-shift check; nothing “just runs” in the middle of the night.',
        },
        input: { vi: 'Yêu cầu mới', en: 'New request' },
        output: { vi: 'Hàng đợi có ưu tiên', en: 'Prioritized queue' },
      },
      {
        id: 'review',
        title: { vi: 'Dừng ở cổng người duyệt', en: 'Stop at the human gate' },
        body: {
          vi: 'Merge, gửi tin hay chạm ra ngoài đều phải dừng lại thành một quyết định có người chịu trách nhiệm và có nhật ký.',
          en: 'Merges, messages and external effects stop as explicit decisions with an accountable person and an audit trail.',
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
      vi: 'Xây buồng làm việc chung cho hai người và AI',
      en: 'Built a shared workroom for two people and AI',
    },
    hook: {
      vi: 'Hai người và một đội AI giữ ngữ cảnh dự án sống từ lời nhắn đầu tiên tới bàn giao.',
      en: 'Two people and a team of AI keep project context alive from the first client message to handoff.',
    },
    summary: {
      vi: 'DuoSync giữ chat, việc AI và các mốc dự án trong cùng một dòng chảy: từ tin nhắn đầu của khách tới PRD, demo, báo giá và bàn giao, không để ngữ cảnh chìm xuống đáy hộp thư.',
      en: 'DuoSync keeps chat, AI work and project milestones in one current: from a client’s first message through PRD, demo, quote and handoff, without letting context sink to the bottom of the inbox.',
    },
    detail: {
      vi: 'Điểm tôi thích nhất là cách hệ thống cứu ngữ cảnh khỏi chat. Một yêu cầu không còn là tin nhắn trôi qua; nó trở thành vật thể có vòng đời, có người nắm, có AI hỗ trợ và có lúc cần quay lại.',
      en: 'What I like most is how it rescues context from chat. A request is no longer a message drifting away; it becomes an object with a lifecycle, an owner, AI support and moments that must be reopened.',
    },
    technologies: ['Next.js', 'React', 'TypeScript', 'AI agents', 'Tailscale'],
    material: 'moss',
    room: { x: 3.8, z: -1.4, rotationY: -0.35, scale: 0.95 },
    machine: [
      {
        id: 'brief',
        title: { vi: 'Giữ lời nhắn đầu tiên', en: 'Keep the first message' },
        body: {
          vi: 'Lời nhắn đầu của khách được giữ nguyên vẹn, rồi mở ra thành bối cảnh và việc có thể nắm tay.',
          en: 'The client’s first message is preserved, then unfolds into context and work a person can actually hold.',
        },
        input: { vi: 'Tin nhắn khách', en: 'Client message' },
        output: { vi: 'Bối cảnh rõ ràng', en: 'Clear context' },
      },
      {
        id: 'delegate',
        title: { vi: 'Đặt AI vào đúng mạch', en: 'Put AI in the right thread' },
        body: {
          vi: 'AI làm việc trong đúng mạch dự án, nên PRD, demo hay báo cáo quay về đúng nơi hai người đang nhìn.',
          en: 'AI works inside the project thread, so PRDs, demos and reports return to the same place both people are watching.',
        },
        input: { vi: 'Việc có ngữ cảnh', en: 'Contextual task' },
        output: { vi: 'Mốc mở lại được', en: 'Reopenable milestone' },
      },
      {
        id: 'handoff',
        title: { vi: 'Đi cùng tới bàn giao', en: 'Stay with it to handoff' },
        body: {
          vi: 'PRD, demo, báo giá và bàn giao xếp thành một đường nhìn thấy được, để cả hai biết dự án đang ở khúc nào.',
          en: 'PRD, demo, quote and handoff sit in one visible line, so both people know which bend of the river the project is on.',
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
      vi: 'Xây xưởng video ngắn có nhịp sản xuất và cổng duyệt',
      en: 'Built a short-video factory with a production rhythm and approval gates',
    },
    hook: {
      vi: 'Một xưởng video ngắn: kịch bản, giọng đọc, dựng, QA — không gì được đăng khi chưa qua cổng duyệt.',
      en: 'A short-video factory: script, voice, render, QA — nothing publishes before the approval gate.',
    },
    summary: {
      vi: 'Reel Desk biến việc làm video ngắn thành một chuyền sản xuất: ý tưởng thành kịch bản, kịch bản thành giọng và hình, bản dựng qua QA, rồi mới tới tay người duyệt và kênh đăng.',
      en: 'Reel Desk turns short-video production into a line: an idea becomes a script, the script becomes voice and visuals, the cut passes QA, then reaches the approver and the publishing channel.',
    },
    detail: {
      vi: 'Phần đáng tự hào là kỷ luật của pipeline. Một video không được nhảy cóc; đổi render là mất dấu duyệt; đăng công khai là một hành động có quyền và có vết, không phải nút bấm hời hợt giữa đêm.',
      en: 'The part I am proud of is the pipeline’s discipline. A video cannot skip steps; changing a render invalidates approval; publishing publicly is a permissioned, traceable act rather than a careless midnight button.',
    },
    technologies: ['Python', 'React', 'FFmpeg', 'YouTube API', 'TikTok API'],
    material: 'clay',
    room: { x: -3.8, z: -1.4, rotationY: 0.35, scale: 0.95 },
    machine: [
      {
        id: 'script',
        title: { vi: 'Biến ý thành lời kể', en: 'Turn an idea into narration' },
        body: {
          vi: 'Một chủ đề được nén thành lời kể ngắn, có mạch, có kiểm chứng dữ kiện trước khi bất cứ hình nào được dựng.',
          en: 'A topic is compressed into short narration with a spine and factual verification before any frame is rendered.',
        },
        input: { vi: 'Chủ đề', en: 'Topic' },
        output: { vi: 'Kịch bản đã kiểm', en: 'Verified script' },
      },
      {
        id: 'render',
        title: { vi: 'Dựng rồi đo lại', en: 'Render, then measure' },
        body: {
          vi: 'Giọng đọc, hình ảnh và phụ đề gặp nhau trong khung dọc, rồi phải qua phép đo kỹ thuật trước khi được gọi là bản.',
          en: 'Voice, visuals and subtitles meet inside the vertical frame, then pass technical measurements before earning the name cut.',
        },
        input: { vi: 'Kịch bản + assets', en: 'Script + assets' },
        output: { vi: 'Video qua QA', en: 'Video that passes QA' },
      },
      {
        id: 'publish',
        title: { vi: 'Có dấu duyệt mới lên sóng', en: 'No approval, no broadcast' },
        body: {
          vi: 'Bản đạt chuẩn được đóng dấu vân tay; đổi render là dấu duyệt mất hiệu lực, và chỉ kênh có quyền mới được đi tiếp.',
          en: 'A passing cut is fingerprinted; changing the render invalidates approval, and only a channel with permission may move forward.',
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
    id: 'tern',
    order: 4,
    name: 'Tern',
    shortName: 'Tern',
    role: {
      vi: 'Xây phòng luyện IELTS biết nhớ việc người học vừa làm',
      en: 'Built an IELTS practice room that remembers what the learner just did',
    },
    hook: {
      vi: 'Một phòng luyện IELTS nơi mỗi bài đọc, câu nói hay bài viết đều để lại thứ học được cho lần sau.',
      en: 'An IELTS practice room where every passage, answer and essay leaves something useful for the next attempt.',
    },
    summary: {
      vi: 'Tern — phòng luyện IELTS — nối Reading, Writing, Listening, Speaking và vocabulary thành một vòng luyện: mỗi phiên có nhịp dẫn, mỗi bài làm để lại phản hồi hoặc từ vựng cho lần học sau.',
      en: 'Tern — an IELTS practice room — links Reading, Writing, Listening, Speaking and vocabulary into one practice loop: each session has a guided rhythm, and every attempt leaves feedback or vocabulary for the next round.',
    },
    detail: {
      vi: 'Hệ thống thú vị vì bài học không kết thúc ở nút nộp. Một passage có thể sinh từ vựng, một bài viết giữ lại lỗi và phản hồi, một phiên speaking/listening khép lại bằng review — người học nhìn thấy vốn của mình tăng lên.',
      en: 'The system is interesting because learning does not end at submit. A passage can grow vocabulary, an essay keeps mistakes and feedback, and a speaking or listening session closes with review — learners can see their capital increase.',
    },
    technologies: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'],
    material: 'blue',
    room: { x: 3.6, z: 2.8, rotationY: -0.7, scale: 0.9 },
    machine: [
      {
        id: 'passage',
        title: { vi: 'Mở đúng bài cần luyện', en: 'Open the right practice piece' },
        body: {
          vi: 'Người học bước vào một passage, cue card, bài nghe hoặc bài viết đúng với thứ mình cần luyện hôm nay.',
          en: 'The learner enters a passage, cue card, listening piece or writing task matched to what they need to practise today.',
        },
        input: { vi: 'Mục tiêu luyện', en: 'Practice goal' },
        output: { vi: 'Phiên phù hợp', en: 'Matched session' },
      },
      {
        id: 'practice',
        title: { vi: 'Giữ nhịp phiên luyện', en: 'Keep the practice rhythm' },
        body: {
          vi: 'Câu hỏi, gợi ý, cue card, recording và phân tích câu giữ phiên luyện không biến thành một kho bài vô định.',
          en: 'Questions, hints, cue cards, recordings and sentence analysis keep practice from dissolving into an aimless exercise library.',
        },
        input: { vi: 'Phiên luyện', en: 'Practice session' },
        output: { vi: 'Câu trả lời/bài làm', en: 'Completed attempt' },
      },
      {
        id: 'review',
        title: { vi: 'Để lại vốn cho lần sau', en: 'Leave capital for next time' },
        body: {
          vi: 'Từ vựng, lỗi và phản hồi không tan đi; chúng quay lại trong recall và review như vốn tích lũy của người học.',
          en: 'Vocabulary, mistakes and feedback do not evaporate; they return in recall and review like accumulated learning capital.',
        },
        input: { vi: 'Bài làm', en: 'Attempt' },
        output: { vi: 'Từ vựng + review', en: 'Vocabulary + review' },
      },
    ],
    visualizationNote: visualization,
    visualAsset: {
      src: 'assets/project-captures/tern.webp',
      width: 1440,
      height: 900,
      alt: { vi: 'Giao diện Tern thật với nội dung học tập công khai', en: 'Real Tern interface with public learning content' },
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
      vi: 'Xây app desktop nơi đọc, ghi và nhớ từ cùng một chỗ',
      en: 'Built a desktop room where reading, notes and word memory share one place',
    },
    hook: {
      vi: 'Ghi chú Markdown trên máy mình, bắt từ đúng lúc đang đọc và ôn lại theo nhịp trí nhớ.',
      en: 'Markdown notes on your own machine, words captured while reading, and review timed to memory.',
    },
    summary: {
      vi: 'LexiNote là một phòng đọc trên desktop: Markdown là file thật trên máy, một từ có thể được bắt ngay trong câu đang đọc, làm giàu nghĩa rồi quay lại đúng lúc trí nhớ cần.',
      en: 'LexiNote is a reading room on the desktop: Markdown files stay real files on the machine, a word can be captured inside the sentence being read, enriched, and recalled when memory needs it.',
    },
    detail: {
      vi: 'Cảm giác “cá nhân” là trọng tâm. Dữ liệu không bị nhốt vào cloud, người đọc không phải rời khỏi trang để học từ, và một ghi chú vẫn là file Markdown mở được nhiều năm sau.',
      en: 'Its personal feeling is the point. Data is not trapped in a cloud, the reader does not leave the page to learn a word, and a note remains a Markdown file that can still be opened years later.',
    },
    technologies: ['Electron', 'React', 'TypeScript', 'Markdown/JSON', 'TTS'],
    material: 'amber',
    room: { x: -3.6, z: 2.8, rotationY: 0.7, scale: 0.9 },
    machine: [
      {
        id: 'capture',
        title: { vi: 'Bắt từ ngay trong câu', en: 'Catch the word inside its sentence' },
        body: {
          vi: 'Một popup hoặc phím tắt giữ từ cùng câu nó xuất hiện, trước khi ngữ cảnh quý giá ấy trôi mất.',
          en: 'A popup or shortcut keeps the word together with the sentence it lived in, before that valuable context drifts away.',
        },
        input: { vi: 'Từ trong ngữ cảnh', en: 'Word in context' },
        output: { vi: 'Thẻ từ mới', en: 'New vocabulary card' },
      },
      {
        id: 'enrich',
        title: { vi: 'Cho từ đủ bối cảnh', en: 'Give the word its context' },
        body: {
          vi: 'Từ điển, IPA, collocation, ví dụ và âm thanh biến thẻ từ thành một mảnh ngôn ngữ sống, không phải nghĩa một dòng.',
          en: 'Dictionary data, IPA, collocations, examples and audio turn the card into a living piece of language, not a one-line translation.',
        },
        input: { vi: 'Thẻ từ', en: 'Vocabulary card' },
        output: { vi: 'Thẻ đủ ngữ cảnh', en: 'Context-rich card' },
      },
      {
        id: 'srs',
        title: { vi: 'Quay lại trước khi quên', en: 'Return before forgetting' },
        body: {
          vi: 'SRS chọn lúc trí nhớ sắp mờ để gọi thẻ quay lại, còn ghi chú vẫn nằm trong file Markdown người dùng sở hữu.',
          en: 'SRS calls the card back just as memory begins to fade, while notes remain Markdown files owned by the user.',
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
    id: 'paintcode-finder',
    order: 6,
    name: 'PaintCode Finder',
    shortName: 'PaintCode',
    role: {
      vi: 'Xây SaaS tra mã sơn xe UK cùng Phong',
      en: 'Built a UK car paint-code lookup SaaS together with Phong',
    },
    hook: {
      vi: 'Nhập biển số hoặc VIN, hệ thống kiểm tra tín dụng và trả về đúng mã sơn OEM để pha màu.',
      en: 'Enter a registration or VIN; the system checks credit and returns the exact OEM paint code ready for mixing.',
    },
    summary: {
      vi: 'PaintCode Finder là SaaS public xây cùng Phong cho bodyshop, garage và paint mixer UK: người dùng nhập biển số/VIN, hệ thống xác minh xe và credit rồi trả về mã sơn OEM, tên màu và finish.',
      en: 'PaintCode Finder is a public SaaS built together with Phong for UK bodyshops, garages and paint mixers: users enter a registration/VIN, the system verifies the vehicle and credit, then returns the OEM paint code, colour name and finish.',
    },
    detail: {
      vi: 'Điều làm nó thành sản phẩm thật là vòng tiền rõ ràng: lookup thành công dùng credit, lookup không tìm được mã thì không bị tính phí, còn Stripe xử lý thanh toán và gói credit. Trên màn hình công khai, một bản ghi mẫu cho thấy đúng dạng kết quả workshop cần.',
      en: 'What makes it a real product is the explicit payment loop: successful lookups use credits, lookups without a paint code are not charged, and Stripe handles payment and credit plans. On the public screen, a sample record shows the exact result shape a workshop needs.',
    },
    technologies: ['Next.js', 'React', 'TypeScript', 'Stripe', 'Vercel'],
    material: 'graphite',
    room: { x: 0, z: 4.7, rotationY: Math.PI, scale: 0.92 },
    machine: [
      {
        id: 'identify',
        title: { vi: 'Nhận biển số hoặc VIN', en: 'Accept registration or VIN' },
        body: {
          vi: 'Ô nhập dạng biển số UK giữ thao tác nhanh trên sàn workshop; người dùng cũng có thể đưa VIN khi cần.',
          en: 'A UK-plate-shaped input keeps the action quick on the workshop floor; users can provide a VIN when needed.',
        },
        input: { vi: 'VRM hoặc VIN', en: 'VRM or VIN' },
        output: { vi: 'Yêu cầu tra mã', en: 'Paint-code request' },
      },
      {
        id: 'verify',
        title: { vi: 'Xác minh xe và credit', en: 'Verify vehicle and credit' },
        body: {
          vi: 'Hệ thống kiểm tra xe bằng nguồn dữ liệu OEM-grade, đồng thời xác nhận tài khoản còn credit trước khi chốt lookup.',
          en: 'The system checks the vehicle against OEM-grade data sources while confirming the account has credit before committing the lookup.',
        },
        input: { vi: 'Yêu cầu tra mã', en: 'Lookup request' },
        output: { vi: 'Lookup hợp lệ', en: 'Validated lookup' },
      },
      {
        id: 'result',
        title: { vi: 'Kết xuất mã sơn OEM', en: 'Resolve the OEM paint code' },
        body: {
          vi: 'Kết quả trả về mã sơn OEM, tên màu và finish; Stripe đứng sau việc mua credit, còn lookup không tìm được mã thì không tính phí.',
          en: 'The result returns the OEM paint code, colour name and finish; Stripe powers credit purchases, while a lookup without a code is not charged.',
        },
        input: { vi: 'Lookup hợp lệ', en: 'Validated lookup' },
        output: { vi: 'Mã sơn OEM', en: 'OEM paint code' },
      },
    ],
    visualizationNote: visualization,
    visualAsset: {
      src: 'assets/project-captures/paintcode-finder.webp',
      width: 1440,
      height: 900,
      alt: { vi: 'Giao diện PaintCode Finder thật với mẫu tra mã sơn công khai', en: 'Real PaintCode Finder interface with the public sample paint-code lookup' },
      caption: { vi: 'Giao diện thật · trang công khai', en: 'Real interface · public page' },
    },
    links: [
      {
        label: { vi: 'Mở PaintCode Finder', en: 'Open PaintCode Finder' },
        href: 'https://paint-code-lookup-saas.vercel.app',
        kind: 'demo',
      },
    ],
  },
];

export const projectsById = Object.fromEntries(projects.map((project) => [project.id, project])) as Record<
  ProjectContent['id'],
  ProjectContent
>;
